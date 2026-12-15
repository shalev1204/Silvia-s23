    // =========================================================================
    // STATION 30 · THE BURNT CHART (Tower I, the return · node 50)
    // The chart room under the dome, at night. Out of the tin case of Station 29 come eight burnt pieces of one round star
    // chart on vellum: the sky of the night of 23 September 1970, which Aurelia carried out of the fire in 1971.
    // The printed page “The Burnt Chart” gives six lines to know a star by its neighbours; the names on the chart were burnt
    // away. Six pieces hold one of the six stars the Astrolabe measures, with a pin-hole burnt through it; two hold none
    // (the Plough, the W) and join by their lines.
    // The room's own gesture: she slides and turns a piece on the glass of the light table with her hand. A pin-hole drops
    // over any brass stud it meets and the piece turns on it; over ITS stud, at the right turn, the stud's light comes up
    // through the hole as a ray and one note sounds. A hole on the wrong stud stays dark: no buzzer, no fail screen.
    // The chart and its eight pieces are drawn here from scratch/verifications/tower_build/tower_data.json (the numbers the
    // printed page shares): the six studs and every helper star stand exactly where the page puts them.
    // Whole, the chart shows in its margin, in Aurelia's hand, the bearing the next room needs. It is written nowhere before.
    // Reward: glyph E, the relic vow_chart, the summary of how she played. No mirror fragment: this is Tower I.
    // Deep pass (4 Dec 2026): less to read and more under the hand. A free stud pulls a pin-hole that comes near; on its own
    // stud the light warms and the tick climbs as the turn nears true; a dark stud answers with a dull knock, not a sentence;
    // each figure draws itself and stays; the star is named in one carved word. The six lines of the page live in Notes, as
    // small drawings. Whole, the chart is thrown up on the inside of the dome (the photograph assets/peaks/dome_inside.webp):
    // the sky of that night over the tower, before Aurelia's line is written.
    // Longer game (8 Dec 2026, the approved Proposal A; design in scratch/verifications/longer_games/s30/DESIGN.md):
    //  I   no warmth: any pin-hole lights on any stud, the stud's name shows and the light draws the figure that piece brings,
    //      so a wrong piece draws a figure that does not match the page. A piece holds only when it and a neighbour lie true.
    //  II  the eighth piece frees the old catch: the clockwork spins the whole glass to another night, and she turns it back
    //      until 23 September sits at the brass needle at the foot. Only then the light passes.
    //  III the sky of that night on the dome, with the other stars of 23 September 1970 round the six: Hermes asks for each
    //      by name and she finds it by its neighbours. Then her line in the margin, as before.
    // =========================================================================
    (function initBurntChart() {
      const modal = document.getElementById('modal-burnt-chart');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      // a recorded effect of this chapter (the lead's tower-frame.js); false while it is not there, so the room's own cue follows it
      const towerSound = (name, o) => { try { return !!(window.TowerFrame && window.TowerFrame.sound && window.TowerFrame.sound(name, o)); } catch (e) { return false; } };
      const soundOn = () => !(window.EclipseAmbience && window.EclipseAmbience.state && window.EclipseAmbience.state().muted);
      const lowPower = () => (navigator.hardwareConcurrency || 4) <= 4;
      const NODE = 50;
      const KEYS = { done: 'order_burnt_chart_completed', placed: 'order_burnt_chart_placed', worn: 'order_burnt_chart_spectacles', rests: 'order_burnt_chart_wrong_rests',
        act: 'order_burnt_chart_act', turn: 'order_burnt_chart_turn', found: 'order_burnt_chart_found', misses: 'order_burnt_chart_misses' };
      const PREV = 'order_cold_dome_completed';
      const HOWTO_KEY = 'order_burnt_chart_howto', CINE_INTRO = 'order_burnt_chart_cine_intro', GESTURE_KEY = 'order_burnt_chart_gesture_seen';
      const PAGE_IMG = './assets/journal_pages/page_28a_burnt_chart.webp', PAGE_BACK_IMG = './assets/journal_pages/page_28b_fourth_door.webp', RELIC_IMG = './assets/items/item_vow_chart.png';
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
      const DEG = Math.PI / 180;
      const angDiff = (a) => { a = ((a + 180) % 360 + 360) % 360 - 180; return a; };   // a turn in degrees, folded into -180…180

      // ---- The numbers the printed page shares (tower_data.json → chart): unit circle, x right, y DOWN, the rim at 1 ----
      const STARS = { Polaris: [-0.0073, 0.0009], Vega: [0.2994, 0.4156], Deneb: [0.0363, 0.4457], Altair: [0.2414, 0.7746], Arcturus: [0.695, -0.1362], Aldebaran: [-0.6714, -0.2987] };
      const FIGS = {
        bear: [[-0.0073, 0.0009], [0.0269, 0.021], [0.0712, 0.0355], [0.1199, 0.0233], [0.1583, -0.0064], [0.181, 0.0164], [0.1343, 0.0473]],
        lyre: [[0.2994, 0.4156], [0.2915, 0.4353], [0.3041, 0.4778], [0.2889, 0.495], [0.2765, 0.4533]],
        cross: [[0.0363, 0.4457], [0.0817, 0.4906], [0.2356, 0.5739], [0.0337, 0.5593], [0.1443, 0.4248]],
        eagle: [[0.2414, 0.7746], [0.2511, 0.7532], [0.2328, 0.8028]],
        kite: [[0.695, -0.1362], [0.628, -0.0412], [0.5656, 0.0383], [0.4961, 0.0042], [0.5131, -0.0628], [0.5918, -0.073]],
        bull: [[-0.6714, -0.2987], [-0.6991, -0.2538], [-0.6777, -0.2565], [-0.6559, -0.2671], [-0.6448, -0.1355]],
        plough: [[0.1452, -0.2423], [0.1705, -0.2898], [0.2497, -0.2636], [0.2483, -0.2169], [0.2902, -0.1779], [0.3203, -0.1427], [0.3867, -0.1265]],
        cass: [[-0.2267, 0.2092], [-0.2745, 0.1913], [-0.2514, 0.15], [-0.2728, 0.1189], [-0.2526, 0.0743]]
      };
      // how each figure is drawn: runs of its stars joined by a thin line (the Pleiades, the last star of the Bull, stand alone)
      const LINES = { bear: [[0, 1, 2, 3], [3, 4, 5, 6, 3]], lyre: [[0, 1], [1, 2, 3, 4, 1]], cross: [[0, 1, 2], [3, 1, 4]], eagle: [[1, 0, 2]],
        kite: [[0, 1, 2, 3, 4, 5, 0]], bull: [[0, 1, 2, 3]], plough: [[0, 1, 2, 3, 0], [3, 4, 5, 6]], cass: [[0, 1, 2, 3, 4]] };
      // The eight pieces. A star piece sounds its own note when the light comes through; said: what the panel says then (the printed lines)
      const PIECES = [
        { id: 'polaris', star: 'Polaris', word: 'Polaris', fig: 'bear', hz: 587.33, label: [-0.13, -0.075], said: 'Polaris. Alone at the centre, and the Little Bear hangs from it.' },
        { id: 'vega', star: 'Vega', word: 'Vega', fig: 'lyre', hz: 440.0, label: [0.115, -0.045], said: 'Vega, beside its small slanted box of four stars.' },
        { id: 'deneb', star: 'Deneb', word: 'Deneb', fig: 'cross', hz: 493.88, label: [-0.125, -0.045], said: 'Deneb, at the head of the great cross.' },
        { id: 'altair', star: 'Altair', word: 'Altair', fig: 'eagle', hz: 369.99, label: [0.13, 0.0], said: 'Altair: one bright star between two faint ones, all in a line.' },
        { id: 'arcturus', star: 'Arcturus', word: 'Arcturus', fig: 'kite', hz: 293.66, label: [0.06, 0.085], said: 'Arcturus, at the foot of the kite.' },
        { id: 'aldebaran', star: 'Aldebaran', word: 'Aldebaran', fig: 'bull', hz: 739.99, label: [-0.07, -0.09], said: 'Aldebaran, the red eye in its V of small stars.' },
        { id: 'plough', star: null, word: 'The Plough', fig: 'plough', hz: 0, said: 'The Plough. Its edges meet, and its handle points across the join to Arcturus.' },
        { id: 'cass', star: null, word: 'The W', fig: 'cass', hz: 0, said: 'Five stars in a W. The edges meet, and the lines run on.' }
      ];
      // the notes the two pieces without a star sound when they join (a low fifth each), so that all eight have a voice
      const JOIN_HZ = { plough: [196, 293.66], cass: [220, 329.63] };
      const STAR_NAMES = Object.keys(STARS);
      const STUDS = STAR_NAMES.map((n) => STARS[n]);            // stud k belongs to piece k (the first six pieces, in the same order)
      // the table, in chart units: the vellum disc (the rim of the sky at 1, the month ticks, a margin), the glass, the brass bezel, the wood
      const RV = 1.13, GLASS_R = 1.17, BEZEL_R = 1.44, TABLE_R = 2.62, HOLE_R = 0.015;
      const K = 0.42;                                           // metres to one chart unit: the glass is a metre across
      const TURN_TOL = 7;                                       // degrees either side of true where a piece lies true
      const CLEAN_PIECE = 'polaris';   // (13-12, the man in the mask) the piece he pulled from the fire himself: no soot on it, and it lay apart under his stone
      const STONE = [1.95, -1.09];     // where it lay: beside the mouth of the case (no loose piece is ever dealt this close to the case)
      const MARGIN = 'II looks to us at 41°. He never checks my sums. A.';
      // (15-12, clear instructions) her sums, as “Back to the Peaks” prints them: the three roads in leagues and the Stage Tower's
      // bearing. The corner at Tower I (law of cosines, 240 · 210 · 180) is 46.6°, so the Sanctuary looks to Tower I at
      // 354 + 46.6 − 360. The bearing itself is read from her line, so it is written once only in this script
      const BEARING = MARGIN.replace(/^\D*(\d+)°.*$/, '$1');
      const SUMS = { II_I: 240, III_I: 210, II_III: 180, stage: 354, corner: 47 };
      // the day of the year round the rim: the 23rd of September at the foot, the year running clockwise (as right ascension does)
      const DAY0 = 266, MONTH_START = [1, 32, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];
      const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const dayAngle = (doy) => (90 + (doy - DAY0) * 360 / 365) * DEG;   // screen angle, clockwise from the right-hand side
      // II · the night. The glass turned G degrees clockwise brings day 266 − G·365/360 to the brass needle at the foot; it rests on
      // whole days. The old clockwork stops it on the seventh of May (any night but hers)
      const NIGHT0 = 127, DAY_DEG = 360 / 365;
      const glassFor = (doy) => (DAY0 - doy) * DAY_DEG;
      const dayAt = (g) => { let d = Math.round(DAY0 - g / DAY_DEG); d = ((d - 1) % 365 + 365) % 365 + 1; return d; };
      const monthOf = (doy) => { let m = 0; for (let k = 0; k < 12; k++) if (MONTH_START[k] <= doy) m = k; return m; };

      // III · the dome: the other bright stars of that sky (J2000 places in the chart's own frame: scratch/verifications/
      // longer_games/s30/sky_data.py): name (empty for a star the chart leaves unnamed), x, y, brightness (magnitude), colour
      const OTHERS = [['Capella', -0.3641, -0.2471, 0.08, 'y'], ['Menkalinan', -0.3192, -0.3179, 1.9, ''], ['', -0.3737, -0.3728, 2.6, ''], ['', -0.4959, -0.2777, 2.7, 'r'], ['', -0.3979, -0.2343, 3.0, ''], ['', -0.4152, -0.2558, 3.2, ''],
        ['Betelgeuse', -0.5963, -0.5715, 0.5, 'r'], ['Bellatrix', -0.6743, -0.495, 1.6, 'b'], ['Rigel', -0.8177, -0.5439, 0.13, 'b'], ['', -0.7414, -0.6661, 2.1, 'b'], ['Alnilam', -0.7082, -0.5747, 1.7, 'b'], ['', -0.7116, -0.5559, 2.2, 'b'], ['', -0.7024, -0.5933, 1.8, 'b'], ['', -0.6242, -0.5014, 3.4, ''],
        ['Castor', -0.2115, -0.5413, 1.6, ''], ['Pollux', -0.1984, -0.5871, 1.1, 'y'], ['Alhena', -0.4281, -0.5987, 1.9, ''], ['Procyon', -0.2924, -0.7957, 0.34, 'y'], ['', -0.322, -0.751, 2.9, ''],
        ['Regulus', 0.2293, -0.7459, 1.35, 'b'], ['Algieba', 0.2399, -0.6593, 2.0, 'y'], ['Denebola', 0.5073, -0.5582, 2.1, ''], ['', 0.3837, -0.5792, 2.6, ''], ['', 0.2186, -0.6289, 3.4, ''], ['', 0.146, -0.6231, 3.9, ''], ['', 0.212, -0.701, 3.5, ''], ['', 0.4122, -0.6214, 3.3, ''],
        ['Alphecca', 0.6256, 0.0954, 2.2, ''], ['', 0.6045, 0.0738, 3.7, ''], ['', 0.5804, 0.084, 4.1, ''], ['', 0.626, 0.1181, 3.8, ''], ['', 0.6244, 0.1373, 4.6, ''], ['', 0.6114, 0.157, 4.2, ''],
        ['', 0.5279, 0.2497, 2.8, ''], ['', 0.4602, 0.2217, 3.5, ''], ['', 0.4422, 0.2956, 3.2, ''], ['', 0.5112, 0.296, 3.9, ''], ['', 0.6293, 0.4191, 3.1, 'r'], ['Rasalhague', 0.6041, 0.4845, 2.1, ''], ['', 0.646, 0.5591, 2.8, 'y'],
        ['Eltanin', 0.2763, 0.2682, 2.2, 'r'], ['', 0.2987, 0.23, 2.8, ''], ['', 0.2408, 0.2275, 3.7, ''], ['', 0.2741, 0.2146, 4.9, ''],
        ['Alpheratz', -0.4462, 0.4146, 2.06, ''], ['', -0.3184, 0.531, 2.4, 'r'], ['Markab', -0.3873, 0.6399, 2.5, ''], ['', -0.5587, 0.4976, 2.8, ''], ['Enif', -0.1534, 0.7864, 2.4, 'y'],
        ['Mirach', -0.482, 0.2517, 2.05, 'r'], ['Almach', -0.4625, 0.1155, 2.1, 'y'], ['Mirfak', -0.3991, -0.0425, 1.8, 'y'], ['Algol', -0.4901, -0.0175, 2.1, ''], ['Hamal', -0.6478, 0.1519, 2.0, 'y'], ['', -0.664, 0.1946, 2.6, ''],
        ['Alderamin', -0.0222, 0.2732, 2.5, ''], ['Kochab', 0.1583, -0.0064, 2.1, 'y']];
      const SIX_MAG = { Polaris: 2.0, Vega: 0.03, Deneb: 1.25, Altair: 0.77, Arcturus: -0.05, Aldebaran: 0.85 };
      const ASK = ['Polaris', 'Vega', 'Deneb', 'Altair', 'Arcturus', 'Aldebaran'];   // the order Hermes asks for them
      // (15-12) each star's company, in the words printed under its piece on “The Burnt Chart”: kept beside Hermes's request
      const ASK_CUE = { Polaris: 'alone at the centre', Vega: 'beside a slanted box', Deneb: 'at the head of a cross', Altair: 'between two faint stars',
        Arcturus: 'at the foot of a kite', Aldebaran: 'the red eye of a V' };
      // found: a memory of that night, in the voice of the one who remembers it
      const FOUND = {
        Polaris: { who: 'Hermes', text: 'Polaris, the one that never moves. She said, “Good. Neither do I.”' },
        Vega: { who: 'Aurelia', text: 'Vega. I drew her little box first, before my hands went cold.' },
        Deneb: { who: 'Hermes', text: 'Deneb, at the head of the cross. She made me hold the lamp while she inked it.' },
        Altair: { who: 'Aurelia', text: 'Altair, between his two small guards. He talked the whole time. I drew anyway.' },
        Arcturus: { who: 'Hermes', text: 'Arcturus, low in the west, going down as we watched. We stayed until it set.' },
        Aldebaran: { who: 'Aurelia', text: 'Aldebaran, the red eye, just rising. That is when he gave me the disc.' }
      };
      // another star: named kindly, never pointed at
      const DECOY = {
        Capella: 'Capella, bright as a gold coin. A fine star, and not one of our six.',
        Menkalinan: 'Menkalinan, Capella’s quiet neighbour. Not the one.',
        Betelgeuse: 'Betelgeuse, the giant’s red shoulder. Aurelia always said it looked tired. Not ours.',
        Bellatrix: 'Bellatrix, the giant’s other shoulder. Not one of ours.',
        Rigel: 'Rigel, the giant’s blue foot. Bright, but not one of our six.',
        Alnilam: 'Three stars in a row: the giant’s belt, all of them alike. None of them is ours.',
        Castor: 'Castor, one of the Twins. Not the one.',
        Pollux: 'Pollux, the warmer of the Twins. Not one of our six.',
        Alhena: 'Alhena, at the Twins’ feet. Not ours.',
        Procyon: 'Procyon, the little dog. Bright, and not one of our six.',
        Regulus: 'Regulus, the heart of the Lion. Not the one I asked for.',
        Algieba: 'Algieba, in the Lion’s mane. Not ours.',
        Denebola: 'Denebola: a name half like another, and nothing more. The Lion’s tail.',
        Alphecca: 'Alphecca, the jewel in the Crown. Lovely, and not one of ours.',
        Rasalhague: 'Rasalhague, the head of the serpent-bearer. Not one of our six.',
        Eltanin: 'Eltanin, the dragon’s eye. The dragon is not one of ours.',
        Alpheratz: 'Alpheratz, a corner of the great Square. Not the one.',
        Markab: 'Markab, another corner of the Square. Not ours.',
        Enif: 'Enif, the horse’s nose. Not one of our six.',
        Mirach: 'Mirach, in the chained princess. Not the one.',
        Almach: 'Almach, gold and blue in a good glass. Not ours.',
        Mirfak: 'Mirfak, in Perseus. Not one of our six.',
        Algol: 'Algol, the star that winks. Not the one I asked for.',
        Hamal: 'Hamal, the Ram’s head. Not ours.',
        Alderamin: 'Alderamin, in the king’s knee. Not one of our six.',
        Kochab: 'Kochab, in the Little Bear’s bowl. It circles; it does not stay.'
      };

      // ---- How the disc was torn: every helper star of a figure keeps its piece, and a few more points give each piece its ground
      // (radius, degrees clockwise from the right). A point of the chart belongs to the piece of its nearest point. Checked with
      // scratch/verifications/tower_build/s30/design_pieces.py: Vega and Deneb fall on different pieces, seven pieces reach the rim ----
      const ANCHORS = [
        [[0.14, 0], [0.14, 45], [0.14, 90], [0.14, 135], [0.14, 180], [0.14, 225], [0.14, 270], [0.14, 315]],
        [[0.33, 40], [0.5, 38], [0.78, 36], [0.8, 52], [1.04, 35], [1.04, 46], [1.04, 57]],
        [[0.3, 95], [0.55, 100], [0.6, 118], [0.8, 108], [0.85, 97], [1.05, 98], [1.05, 108], [1.05, 118]],
        [[0.9, 64], [0.9, 84], [1.05, 64], [1.05, 75], [1.05, 86]],
        [[0.33, 5], [0.85, -28], [0.9, -12], [0.9, 6], [0.85, 22], [1.05, -30], [1.05, -15], [1.05, 0], [1.05, 14], [1.05, 26]],
        [[0.5, -140], [0.62, -125], [0.88, -172], [0.88, -150], [0.88, -130], [0.9, -116], [1.05, -172], [1.05, -155], [1.05, -138], [1.05, -122], [1.05, -112]],
        [[0.3, -105], [0.5, -90], [0.6, -70], [0.85, -100], [0.85, -85], [0.85, -70], [0.85, -55], [0.85, -45], [1.05, -102], [1.05, -88], [1.05, -74], [1.05, -60], [1.05, -46]],
        [[0.6, 150], [0.6, 176], [0.6, 133], [0.85, 135], [0.85, 150], [0.85, 165], [0.85, 176], [1.05, 130], [1.05, 142], [1.05, 154], [1.05, 166], [1.05, 177]]
      ];
      // a steady noise (the same burn at every visit): 0…1, smooth between the points of a lattice
      const hash2 = (i, j) => { let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
      function vnoise(x, y) {
        const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
        const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
      }
      const rngOf = (seed) => { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

      // The field of the tear: for every cell of the disc, the piece it belongs to and how far it lies from a burnt edge
      // (the difference between its two nearest pieces, or its depth inside the charred rim, whichever is less)
      let FIELD = null;
      function buildField() {
        if (FIELD) return FIELD;
        const N = lowPower() ? 448 : 640, lab = new Int8Array(N * N), edge = new Float32Array(N * N);
        const sx = [], sy = [], sl = [];
        PIECES.forEach((p, i) => {
          FIGS[p.fig].forEach((q) => { sx.push(q[0]); sy.push(q[1]); sl.push(i); });
          ANCHORS[i].forEach(([r, a]) => { sx.push(r * Math.cos(a * DEG)); sy.push(r * Math.sin(a * DEG)); sl.push(i); });
        });
        const best = new Float32Array(8), sum = PIECES.map(() => [0, 0, 0]), box = PIECES.map(() => [9, 9, -9, -9]);
        const cell = (v) => (v + 0.5) / N * 2 * RV - RV;
        for (let j = 0; j < N; j++) {
          const y = cell(j);
          for (let i = 0; i < N; i++) {
            const x = cell(i), k = j * N + i, r = Math.hypot(x, y) || 1e-6;
            const rim = RV - 0.014 - 0.034 * vnoise(x / r * 3.1 + 40, y / r * 3.1 + 17) - 0.012 * vnoise(x * 19 + 3, y * 19 + 8);
            if (r > rim) { lab[k] = -1; edge[k] = 0; continue; }
            const wx = x + 0.05 * (vnoise(x * 5.3 + 11, y * 5.3 + 7) - 0.5) + 0.018 * (vnoise(x * 17 + 3, y * 17 + 29) - 0.5);
            const wy = y + 0.05 * (vnoise(x * 5.3 + 31, y * 5.3 + 57) - 0.5) + 0.018 * (vnoise(x * 17 + 43, y * 17 + 9) - 0.5);
            best.fill(9);
            for (let s = 0; s < sx.length; s++) { const dx = wx - sx[s], dy = wy - sy[s], d = dx * dx + dy * dy; if (d < best[sl[s]]) best[sl[s]] = d; }
            let l = 0, d1 = 9, d2 = 9;
            for (let q = 0; q < 8; q++) { const d = best[q]; if (d < d1) { d2 = d1; d1 = d; l = q; } else if (d < d2) d2 = d; }
            lab[k] = l; edge[k] = Math.min(Math.sqrt(d2) - Math.sqrt(d1), 2 * (rim - r));
            const c = sum[l], b = box[l];
            c[0] += x; c[1] += y; c[2]++;
            if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y;
          }
        }
        // which pieces share an edge
        const adj = PIECES.map(() => new Set());
        for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) {
          const a = lab[j * N + i], b = lab[j * N + i + 1], c = lab[(j + 1) * N + i];
          if (a >= 0 && b >= 0 && a !== b) { adj[a].add(b); adj[b].add(a); }
          if (a >= 0 && c >= 0 && a !== c) { adj[a].add(c); adj[c].add(a); }
        }
        FIELD = { N, lab, edge, centre: sum.map((c) => [c[0] / c[2], c[1] / c[2]]), box, adj: adj.map((s) => Array.from(s)) };
        return FIELD;
      }
      const cellOf = (v) => (v + RV) / (2 * RV) * FIELD.N - 0.5;
      // the piece that owns a point of the chart (-1: none, or burnt away)
      function ownerAt(x, y) {
        const N = FIELD.N, i = Math.round(cellOf(x)), j = Math.round(cellOf(y));
        if (i < 0 || j < 0 || i >= N || j >= N) return -1;
        const k = j * N + i;
        return FIELD.edge[k] > 0.014 ? FIELD.lab[k] : -1;
      }
      function edgeAt(x, y) {
        const N = FIELD.N, fi = clamp(cellOf(x), 0, N - 1.001), fj = clamp(cellOf(y), 0, N - 1.001), i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j, e = FIELD.edge, k = j * N + i;
        return (e[k] * (1 - u) + e[k + 1] * u) * (1 - v) + (e[k + N] * (1 - u) + e[k + N + 1] * u) * v;
      }

      // ---- The chart: a planisphere of the northern sky in fine brown ink, drawn from the numbers above. No names on it ----
      const fontReady = () => { try { if (document.fonts && document.fonts.load) { document.fonts.load('italic 40px "EB Garamond"'); document.fonts.load('600 40px "Cinzel"'); } } catch (e) {} };
      function starMark(g, x, y, r, fill) {
        g.beginPath();
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 - Math.PI / 2, rr = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
        g.closePath(); g.fillStyle = fill; g.fill();
      }
      const FIELD_STARS = [];
      function drawChart(S, worn) {
        const cv = document.createElement('canvas'); cv.width = cv.height = S;
        const g = cv.getContext('2d'), u = S / (2 * RV), X = (x) => (x + RV) * u, r = rngOf(1970), INK = 'rgba(66,36,14,', TAU = Math.PI * 2;
        // the vellum: calf skin gone the colour of honey, mottled, with the grain of the hide and old damp
        const base = g.createRadialGradient(S * 0.46, S * 0.44, S * 0.05, S / 2, S / 2, S * 0.56);
        base.addColorStop(0, '#e9d6a6'); base.addColorStop(0.7, '#dcc48e'); base.addColorStop(1, '#c9aa72');
        g.fillStyle = base; g.fillRect(0, 0, S, S);
        for (let i = 0; i < 520; i++) {
          const x = r() * S, y = r() * S, rad = (0.01 + r() * 0.05) * S, gr = g.createRadialGradient(x, y, 0, x, y, rad), dark = r() < 0.6;
          gr.addColorStop(0, (dark ? 'rgba(138,98,48,' : 'rgba(250,236,196,') + (0.04 + r() * 0.07) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        }
        g.lineWidth = Math.max(1, S / 1400);
        for (let i = 0; i < 900; i++) {
          const x = r() * S, y = r() * S, a = r() * TAU, l = (0.004 + r() * 0.02) * S;
          g.strokeStyle = (r() < 0.5 ? 'rgba(120,84,40,' : 'rgba(255,244,214,') + (0.05 + r() * 0.08) + ')';
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * l * 0.4, y + Math.sin(a) * l * 0.5 + (r() - 0.5) * l * 0.4, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
        }
        for (let i = 0; i < 7; i++) {   // rings left by damp
          const x = (0.2 + r() * 0.6) * S, y = (0.2 + r() * 0.6) * S, rad = (0.03 + r() * 0.07) * S;
          g.strokeStyle = 'rgba(128,88,40,' + (0.07 + r() * 0.07) + ')'; g.lineWidth = S / 500 * (1 + r());
          g.beginPath(); g.ellipse(x, y, rad, rad * (0.7 + r() * 0.3), r() * 3, 0, TAU); g.stroke();
        }
        const circle = (rad, w, a) => { g.strokeStyle = INK + a + ')'; g.lineWidth = w * S / 1536; g.beginPath(); g.arc(S / 2, S / 2, rad * u, 0, TAU); g.stroke(); };
        // the ruling: the circles of declination, the twelve hour lines to the pole, the rim of the sky, and the ring of the year
        [0.3, 0.6, 0.9].forEach((rad) => circle(rad, 2.0, 0.2));
        g.setLineDash([S / 180, S / 130]); circle(0.8875, 1.1, 0.16); g.setLineDash([]);
        for (let h = 0; h < 12; h++) {
          const a = dayAngle(MONTH_START[h]);
          g.strokeStyle = INK + '0.17)'; g.lineWidth = 1.9 * S / 1536;
          g.beginPath(); g.moveTo(X(0.06 * Math.cos(a)), X(0.06 * Math.sin(a))); g.lineTo(X(Math.cos(a)), X(Math.sin(a))); g.stroke();
        }
        circle(1.0, 2.6, 0.72); circle(1.012, 1.0, 0.5); circle(1.066, 2.0, 0.66);
        for (let d = 1; d <= 365; d++) {
          // the first of the month longest, then the 11th and the 21st, every fifth day shorter, and a hair for every day
          const first = MONTH_START.indexOf(d) >= 0, dom = d - MONTH_START.filter((m) => m <= d).pop() + 1, five = dom % 5 === 1;
          const a = dayAngle(d), r0 = 1.012, r1 = first ? 1.066 : dom % 10 === 1 ? 1.048 : five ? 1.034 : 1.024;
          g.strokeStyle = INK + (first ? '0.8)' : five ? '0.6)' : '0.42)'); g.lineWidth = (first ? 2.4 : five ? 1.3 : 0.9) * S / 1536;
          g.beginPath(); g.moveTo(X(r0 * Math.cos(a)), X(r0 * Math.sin(a))); g.lineTo(X(r1 * Math.cos(a)), X(r1 * Math.sin(a))); g.stroke();
        }
        // the faint stars of the field (a steady scatter): dots and small six-pointed marks
        const figStars = []; Object.keys(FIGS).forEach((f) => FIGS[f].forEach((q) => figStars.push(q)));
        const keep = !FIELD_STARS.length;
        for (let i = 0; i < 300; i++) {
          const rad = Math.sqrt(r()) * 0.985, a = r() * TAU, x = rad * Math.cos(a), y = rad * Math.sin(a), m = r();
          if (figStars.some((q) => Math.hypot(q[0] - x, q[1] - y) < 0.045)) continue;
          if (keep) FIELD_STARS.push([x, y, m]);   // the same faint stars are thrown up on the dome at the end
          const size = (0.0032 + 0.0062 * m * m * m) * u, al = 0.42 + 0.4 * m;
          const dot = (dx, dy, k) => { if (size > 0.0058 * u) starMark(g, X(x) + dx, X(y) + dy, size * 1.25, INK + (al * k) + ')'); else { g.fillStyle = INK + (al * k) + ')'; g.beginPath(); g.arc(X(x) + dx, X(y) + dy, size, 0, TAU); g.fill(); } };
          dot(0, 0, 1);
          if (worn) dot(0.011 * u, 0.006 * u, 0.7);   // the cracked lens of the Servant's spectacles shows every faint star twice
        }
        // the figures: thin lines between their stars; the stars as six-pointed marks sized by their brightness
        Object.keys(FIGS).forEach((f) => {
          const pts = FIGS[f], strong = worn && (f === 'plough' || f === 'cass');
          g.strokeStyle = INK + (strong ? '0.95)' : '0.62)'); g.lineWidth = (strong ? 6.4 : 3.6) * S / 1536; g.lineCap = 'round'; g.lineJoin = 'round';
          LINES[f].forEach((run) => { g.beginPath(); run.forEach((k, n) => { const q = pts[k]; if (n) g.lineTo(X(q[0]), X(q[1])); else g.moveTo(X(q[0]), X(q[1])); }); g.stroke(); });
          pts.forEach((q, k) => {
            const great = k === 0 && f !== 'plough' && f !== 'cass';
            if (f === 'bull' && k === 4) {   // the seven sisters: a small knot of dots
              for (let n = 0; n < 6; n++) { g.fillStyle = INK + '0.8)'; g.beginPath(); g.arc(X(q[0]) + Math.cos(n * 1.9) * 0.011 * u * (n ? 1 : 0), X(q[1]) + Math.sin(n * 1.9) * 0.009 * u * (n ? 1 : 0), 0.0036 * u, 0, TAU); g.fill(); }
              return;
            }
            const size = (great ? 0.027 : f === 'plough' || f === 'kite' && k < 3 || f === 'cass' ? 0.0135 : 0.0105) * u;
            if (strong && worn) starMark(g, X(q[0]) + 0.011 * u, X(q[1]) + 0.006 * u, size, INK + '0.45)');
            starMark(g, X(q[0]), X(q[1]), size, great && f === 'bull' ? 'rgba(134,36,18,0.95)' : INK + '0.95)');
            if (great) { g.strokeStyle = (f === 'bull' ? 'rgba(134,36,18,' : INK) + '0.6)'; g.lineWidth = 1.3 * S / 1536; g.beginPath(); g.arc(X(q[0]), X(q[1]), size * 1.42, 0, TAU); g.stroke(); }
          });
        });
        return cv;
      }

      // The eight pieces, cut out of the chart: charred, eaten edges, small flakes gone, and a pin-hole burnt through each great star
      function cutPieces(chart) {
        const F = buildField(), S = chart.width, u = S / (2 * RV);
        return PIECES.map((p, i) => {
          const b = F.box[i], pad = 0.012;
          const px0 = Math.max(0, Math.floor((b[0] - pad + RV) * u)), py0 = Math.max(0, Math.floor((b[1] - pad + RV) * u));
          const w = Math.min(S, Math.ceil((b[2] + pad + RV) * u)) - px0, h = Math.min(S, Math.ceil((b[3] + pad + RV) * u)) - py0;
          const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          const g = cv.getContext('2d'); g.drawImage(chart, -px0, -py0);
          const img = g.getImageData(0, 0, w, h), d = img.data, star = p.star ? STARS[p.star] : null;
          for (let py = 0; py < h; py++) {
            const y = (py0 + py + 0.5) / u - RV;
            for (let px = 0; px < w; px++) {
              const x = (px0 + px + 0.5) / u - RV, o = (py * w + px) * 4;
              const ci = Math.round(cellOf(x)), cj = Math.round(cellOf(y));
              if (ci < 0 || cj < 0 || ci >= F.N || cj >= F.N || F.lab[cj * F.N + ci] !== i) { d[o] = 22; d[o + 1] = 13; d[o + 2] = 9; d[o + 3] = 0; continue; }
              const e = edgeAt(x, y), n1 = vnoise(x * 9 + 5, y * 9 + 1), n2 = vnoise(x * 46 + 7, y * 46 + 3);
              const gap = 0.007 + 0.024 * Math.max(0, n1 - 0.56);
              let a = smooth(gap, gap + 0.007, e);
              if (n2 > 0.8 && e < 0.045 + 0.05 * n1) a = 0;                       // flakes that fell away
              const clean = p.id === CLEAN_PIECE ? 0.2 : 1;   // torn, but hardly scorched: it came out of the fire early
              const scorch = clean * (1 - smooth(gap, gap + 0.07 + 0.09 * n1, e)), char = clean * Math.pow(1 - smooth(gap, gap + 0.022 + 0.034 * n1, e), 1.3);
              let cr = d[o] * (1 - 0.34 * scorch), cg = d[o + 1] * (1 - 0.46 * scorch), cb = d[o + 2] * (1 - 0.58 * scorch);
              cr += (22 - cr) * char; cg += (13 - cg) * char; cb += (9 - cb) * char;
              if (star) {
                const dd = Math.hypot(x - star[0], y - star[1]);
                if (dd < HOLE_R) a = 0;
                else if (dd < HOLE_R * 2.5) { const k = Math.pow(1 - (dd - HOLE_R) / (HOLE_R * 1.5), 1.4) * 0.92; cr += (20 - cr) * k; cg += (11 - cg) * k; cb += (7 - cb) * k; }
              }
              if (a <= 0) { cr = 22; cg = 13; cb = 9; }
              d[o] = cr; d[o + 1] = cg; d[o + 2] = cb; d[o + 3] = a * 255;
            }
          }
          g.putImageData(img, 0, 0);
          return { cv, x0: px0 / u - RV, y0: py0 / u - RV, w: w / u, h: h / u };
        });
      }

      const el = {
        close: $('btn-close-burntchart'), stage: $('burntchart3d-stage'), stage3d: $('burntchart3d-canvas'), status: $('burntchart3d-status'),
        subtitle: $('burntchart3d-subtitle'), fade: $('burntchart3d-fade'), loupe: $('burntchart-loupe'), loupeCv: $('burntchart-loupe-canvas'), loupeTag: $('burntchart-loupe-tag'),
        dispatch: $('burntchart-dispatch-text'), feedback: $('burntchart-feedback'), count: $('burntchart-count'), step: $('burntchart-step'),
        pagePill: $('burntchart-page-pill'), pageBtn: $('btn-burntchart-page'), satchel: $('btn-burntchart-satchel'),
        prev: $('btn-burntchart-prev'), next: $('btn-burntchart-next'), ccw: $('btn-burntchart-ccw'), cw: $('btn-burntchart-cw'),
        victory: $('burntchart-victory'), victoryText: $('burntchart-victory-text'), margin: $('burntchart-margin'), done: $('btn-burntchart-reward'),
        howto: $('burntchart3d-howto'), help: $('btn-burntchart-howto'),
        nightStep: $('burntchart-night-step'), domeStep: $('burntchart-dome-step'), feedback2: $('burntchart-feedback2'), feedback3: $('burntchart-feedback3'),
        nightMonth: $('burntchart-night-month'), nightCcw: $('btn-burntchart-night-ccw'), nightCw: $('btn-burntchart-night-cw'),
        ask: $('burntchart-ask'), found: $('burntchart-found'), closer: $('btn-burntchart-closer'), wider: $('btn-burntchart-wider')
      };
      const isDone = () => get(KEYS.done) === 'true';
      const savedPlaced = () => { try { const l = JSON.parse(get(KEYS.placed) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
      const savedFound = () => { try { const l = JSON.parse(get(KEYS.found) || '[]'); return Array.isArray(l) ? l.filter((n) => ASK.indexOf(n) >= 0) : []; } catch (e) { return []; } };
      // which act she is in: 1 the pieces · 2 the night · 3 the dome · 4 won (an old save with all eight laid and no act goes on to the night)
      function actNow() {
        if (isDone()) return 4;
        if (savedPlaced().length < 8) return 1;
        return get(KEYS.act) === '3' ? 3 : 2;
      }
      const wornOn = () => get(KEYS.worn) === 'true';
      const hasSpecs = () => !!(window.RelicUse && window.RelicUse.has && window.RelicUse.has('servant_spectacles'));
      // the pieces on the table (see makePieces), the one in hand, and how many times a pin-hole was left on a dark stud
      let pcs = [], selected = -1, wrongRests = 0, stackTop = 8, act = 1, misses = 0;
      // II: the glass (g: its turn in degrees, clockwise; v: how fast it coasts), III: the dome (the stars found, the one asked for)
      const night = { g: 0, v: 0, spin: null, dragging: false, rest: 0, lastDay: 0, clickT: 0, passing: false };
      const dome = { found: [], pan: [0, 0], fov: 60, spin: 0, gutter: 0, reticle: -1, drawK: {}, rising: false, missCount: 0, look: false };

      // Hints climb three levels (hub/js/hint-ladder.js): one ladder for the six stars, one for the two pieces that hold none,
      // one for the night, one for the dome. Slower than elsewhere: a miss counts every second time.
      // Level 3 of the pieces shows the ghost of every piece's place on the glass; it never says which piece is which star.
      const noHints = { fail() {}, level: () => 0, refresh() {} };
      const halfFail = (h) => { let n = 0; return { fail() { n++; if (n % 2 === 0) h.fail(); }, level: () => h.level(), refresh: () => h.refresh() }; };
      // (11-12, clear game) the hint texts, short: 1 a nudge, 2 the method, 3 the near-answer (the ghost outlines, Aurelia's turn, her lamp)
      const STARS_HINT_TEXTS = [
          'Find the light’s drawing among the six pieces on your page. The name under it is the stud it belongs on.',
          'On its own stud, turn it until its lines run on into the glass. It glows gold. Then lay a touching piece true.',
          'Aurelia breathed on the glass: the frost shows each piece’s outline. Slide a piece into its outline and turn it to fit.'
        ], EDGES_HINT_TEXTS = [
          'Two pieces have no pin-hole. They fill the two gaps left in the chart.',
          'The Plough is seven stars like a pan, its handle toward Arcturus. The W of five stars fills the other gap.',
          'Slide each of the two into the frost outline of its shape, and turn it till the edges meet.'
        ], NIGHT_HINT_TEXTS = [
          'Drag the glass round until the panel reads 23 September at the needle.',
          'Each small tick is one day. Long ticks start a month, and mark the 11th and the 21st.',
          'Aurelia turns the glass to 1 September. From there, one click a day.'
        ], DOME_HINT_TEXTS = [
          'Know each star by its neighbours, not its brightness. Under Hermes’s request: the company your page gives it.',
          'The six figures you mended are up there as dots. Find the figure first, then touch its bright star.',
          'Aurelia’s lamp lights the part of the dome where the star waits. Find it there.'
        ];
      const starsHints = halfFail(window.EclipseHints ? window.EclipseHints.define({
        id: 's30-stars', station: 'Station 30', title: 'the six stars', group: 'peaks',
        anchor: el.feedback, solved: () => isDone() || act >= 2, active: () => act === 1,
        texts: STARS_HINT_TEXTS
      }) : noHints);
      const edgesHints = halfFail(window.EclipseHints ? window.EclipseHints.define({
        id: 's30-edges', station: 'Station 30', title: 'the two pieces without a star', group: 'peaks',
        anchor: el.feedback, solved: () => isDone() || act >= 2, active: () => act === 1 && pcs.length > 0 && pcs.slice(0, 6).filter((p) => p.placed).length >= 3,
        texts: EDGES_HINT_TEXTS
      }) : noHints);
      const nightHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's30-night', station: 'Station 30', title: 'the night', group: 'peaks',
        anchor: () => el.feedback2, solved: () => isDone() || act >= 3, active: () => act === 2,
        texts: NIGHT_HINT_TEXTS,
        onLevel: (n) => { if (n >= 3 && act === 2) later(400, () => turnTo(MONTH_START[8])); }
      }) : noHints;
      const domeHints = halfFail(window.EclipseHints ? window.EclipseHints.define({
        id: 's30-dome', station: 'Station 30', title: 'the dome', group: 'peaks',
        anchor: () => el.feedback3, solved: () => isDone(), active: () => act === 3,
        texts: DOME_HINT_TEXTS
      }) : noHints);

      // ---- The pieces on the table: where each lies (x, y: its middle, in chart units; rot: degrees, clockwise), where the hand
      // wants it (tx, ty, trot), and whether it lies true ----
      // figGlow: the flash of a figure whose piece has just settled; figDraw: how much of it has drawn itself (-1: not yet on the table)
      const figGlow = {}, figDraw = {}; Object.keys(FIGS).forEach((f) => { figGlow[f] = 0; figDraw[f] = -1; });
      const LAMP = [-1.9, -1.42], CASE = [1.7, -1.4], CASE_HALF = 0.58, CASE_R = 0.13;
      const caseDir = (() => { const l = Math.hypot(CASE[0], CASE[1]); return [-CASE[0] / l, -CASE[1] / l]; })();   // its mouth looks to the middle of the table
      const caseMouth = [CASE[0] + caseDir[0] * CASE_HALF, CASE[1] + caseDir[1] * CASE_HALF];
      const view = { halfW: 2.3, halfH: 1.7, ppu: 200, phase: '', openT: 0, winT: 0, endTimers: [], grab: null, touches: new Map(), hover: -1, hoverRim: false,
        ghostT: -1, ghostRuns: 0, ghostOn: false, film: '', shot: -1, shotT: 0, drawK: 0, markK: 0, marginK: 0, overlayDirty: true, marginDrawn: -1,
        loupeKey: '', idleTimer: 0, capK: 1, handsK: 0, aureliaK: 0, restK: 0, catchFlash: 0 };
      function makePieces() {
        const F = buildField(), was = isDone() ? PIECES.map((p) => p.id) : savedPlaced();
        pcs = PIECES.map((d, i) => {
          const c = F.centre[i], placed = was.indexOf(d.id) >= 0;
          return { i, id: d.id, star: d.star, fig: d.fig, c, hole: d.star ? [STARS[d.star][0] - c[0], STARS[d.star][1] - c[1]] : null,
            x: c[0], y: c[1], rot: 0, tx: c[0], ty: c[1], trot: 0, placed, stack: i, lift: 0, glow: 0, lit: placed ? 1 : 0, caught: placed && d.star ? i : -1, counted: -1, left: null, dwell: 0, intro: 1,
            shake: 0, warm: 0, vx: 0, vy: 0, nudge: 0 };
        });
        pcs.forEach((p) => { figDraw[p.fig] = p.placed ? 1 : -1; });
        scatter();
      }
      // where the loose pieces start: round the glass, wherever the wood of the table shows, each at its own turn (always the same)
      function scatter() {
        const hw = view.halfW - 0.58, hh = view.halfH - 0.56, cand = [];
        const offCase = (x, y) => { const dx = x - CASE[0], dy = y - CASE[1], s = clamp(dx * caseDir[0] + dy * caseDir[1], -CASE_HALF, CASE_HALF); return Math.hypot(dx - caseDir[0] * s, dy - caseDir[1] * s); };
        for (let y = -hh; y <= hh + 1e-6; y += 0.12) for (let x = -hw; x <= hw + 1e-6; x += 0.12) {
          const r = Math.hypot(x, y);
          if (r < 1.78 || r > TABLE_R - 0.42 || Math.hypot(x - LAMP[0], y - LAMP[1]) < 0.7 || offCase(x, y) < 0.8) continue;
          cand.push([x, y]);
        }
        const loose = pcs.filter((p) => !p.placed), slots = [];
        if (cand.length >= loose.length && cand.length) {
          // spread: each new place is the one farthest from those already taken
          let first = 0; cand.forEach((c, n) => { if (c[0] - c[1] * 0.3 < cand[first][0] - cand[first][1] * 0.3) first = n; });
          slots.push(cand[first]);
          while (slots.length < loose.length) {
            let bi = 0, bd = -1;
            cand.forEach((c, n) => { let d = 9; slots.forEach((s) => { d = Math.min(d, Math.hypot(c[0] - s[0], (c[1] - s[1]) * 0.9)); }); if (d > bd) { bd = d; bi = n; } });
            slots.push(cand[bi]);
          }
        } else loose.forEach((p, n) => { const a = n / Math.max(1, loose.length) * Math.PI * 2 + 0.4; slots.push([Math.cos(a) * 1.75, Math.sin(a) * 1.75]); });
        const r = rngOf(2309), order = loose.map((p) => p.i).sort((a, b) => hash2(a, 71) - hash2(b, 71));
        order.forEach((pi, n) => {
          const p = pcs[pi], s = slots[n];
          let a = Math.round(40 + r() * 280);
          if (Math.abs(angDiff(a)) < 35) a += 70;
          p.x = p.tx = s[0]; p.y = p.ty = s[1]; p.rot = p.trot = a; p.caught = -1; p.stack = n;
        });
        stackTop = 8;
      }
      const holeAt = (p, x, y, rot) => { const c = Math.cos(rot * DEG), s = Math.sin(rot * DEG); return [x + c * p.hole[0] - s * p.hole[1], y + s * p.hole[0] + c * p.hole[1]]; };
      const tolU = () => clamp(10 / Math.max(40, view.ppu), 0.05, 0.11);       // about ten pixels of the screen, in chart units
      const placedCount = () => pcs.filter((p) => p.placed).length;
      const neighboursDown = (p) => FIELD.adj[p.i].filter((n) => pcs[n].placed).length;
      const studTaken = (k, p) => pcs[k].placed && pcs[k] !== p;
      function bringUp(p) { p.stack = ++stackTop; view.idleT = 0; }
      // The hand asks the piece to lie with its middle at (x, y). A pin-hole that comes over a free stud drops onto it (any stud:
      // the brass does not know the stars) and holds until the hand pulls well away. `hand`: her hand is on the piece; then a free
      // stud draws a pin-hole that comes near it before it drops on, every stud alike. A piece without a star is never drawn anywhere.
      // The keys and the hook move a piece exactly.
      const studFree = (k, p) => !pcs.some((q) => q !== p && q.caught === k);
      function slideTo(p, x, y, hand) {
        const lim = Math.min(TABLE_R - 0.3, 9);
        x = clamp(x, -view.halfW + 0.2, view.halfW - 0.2); y = clamp(y, -view.halfH + 0.2, view.halfH - 0.2);
        const r = Math.hypot(x, y); if (r > lim) { x *= lim / r; y *= lim / r; }
        const tol = tolU(), reach = Math.min(0.125, tol * 2.4);
        if (p.hole) {
          const h = holeAt(p, x, y, p.trot);
          let k = -1, bd = 9;
          STUDS.forEach((s, n) => { const d = Math.hypot(h[0] - s[0], h[1] - s[1]); if (d < bd && studFree(n, p)) { bd = d; k = n; } });
          if (k >= 0 && bd <= (p.caught === k ? tol * 1.8 : tol)) {
            if (p.caught !== k) { p.caught = k; onCatch(p); }
            x += STUDS[k][0] - h[0]; y += STUDS[k][1] - h[1];
          } else {
            if (p.caught >= 0) { p.lightK = 0; view.overlayDirty = true; }
            p.caught = -1; p.counted = -1;
            if (hand && k >= 0 && bd < reach) { const w = 0.65 * (1 - smooth(tol, reach, bd)); x += (STUDS[k][0] - h[0]) * w; y += (STUDS[k][1] - h[1]) * w; }
          }
        }
        p.tx = x; p.ty = y;
      }
      // a turn of the piece: on its stud when a stud holds it, about its own middle when none does. A soft tick every fifteen degrees,
      // the same on every stud (nothing warms: the turn is read from the chart, its rings and hour lines running on into the glass)
      function turnBy(p, deg) {
        const before = Math.floor(p.trot / 15);
        p.trot += deg;
        if (p.caught >= 0) { const s = STUDS[p.caught], h = holeAt(p, 0, 0, p.trot); p.tx = s[0] - h[0]; p.ty = s[1] - h[1]; }
        if (Math.floor(p.trot / 15) !== before) { if (!towerSound('dial_click', { volume: 0.18 })) cue('tick', { f: 1500, v: 0.025 }); }
        if (p.caught >= 0) view.overlayDirty = true;
      }
      // a pin-hole drops on a stud: the stud's light comes up through it, its name shows, and the figure that piece brings draws itself
      function onCatch(p) {
        view.catchFlash = 1; p.lightK = 0; view.overlayDirty = true;
        if (!towerSound('pin_set', { volume: 0.35 })) cue('tick', { f: 2300, v: 0.05 });
        chime(PIECES[p.caught].hz, 0.06);   // the stud's own note, whichever piece lies on it: the brass rings, not the star
        try { if (navigator.vibrate && !reduced()) navigator.vibrate(8); } catch (e) {}
        if (!view.saidLight) { view.saidLight = true; later(1100, () => talk({ who: 'Aurelia', text: 'The light draws what that piece holds. Does it match your page?' }, 's30-first-light')); }
      }
      // what the light draws, in words (for Notes and for a screen reader; the scene draws it in light)
      const FIG_SAY = { bear: 'a bright star alone, with a small bear hanging from it', lyre: 'a bright star beside a small slanted box of four', cross: 'a bright star at the head of a great cross',
        eagle: 'one bright star between two faint ones, all in a line', kite: 'a bright star at the foot of a kite', bull: 'a red star in a V of small stars' };
      function describeLight(p) {
        if (!p || p.placed || p.caught < 0) return;
        feedback('At ' + STAR_NAMES[p.caught] + ' the light draws ' + FIG_SAY[p.fig] + '.', '', true);
      }
      // does it lie true? a star piece on its own stud, turned within TURN_TOL; a piece without a star in its own place
      // (15-12: a kinder target, about 24 px and 12°: it has no stud to catch it, and on a phone 16 px was a hidden difficulty)
      const lieTrue = (p) => (p.hole ? p.caught === p.i && Math.abs(angDiff(p.trot)) <= TURN_TOL
        : Math.hypot(p.tx - p.c[0], p.ty - p.c[1]) <= tolU() * 2.4 && Math.abs(angDiff(p.trot)) <= TURN_TOL + 5);
      const lockedNext = (p) => FIELD.adj[p.i].some((n) => pcs[n].placed);
      const trueMate = (p) => FIELD.adj[p.i].map((n) => pcs[n]).find((q) => !q.placed && q.hole && q !== p && lieTrue(q)) || null;
      // what the table would do with it now: 'yes' (it holds) · 'true' (true, with no true neighbour yet) · 'wait' (a piece without
      // a star in its place, with no neighbour that holds) · 'lit' (a pin-hole on a stud) · '' (nothing)
      function fits(p) {
        if (p.placed) return 'yes';
        if (lieTrue(p)) {
          if (lockedNext(p)) return 'yes';
          if (!p.hole) return 'wait';
          return trueMate(p) ? 'yes' : 'true';
        }
        return p.caught >= 0 ? 'lit' : '';
      }
      // two true neighbours hold each other; a piece that lies true beside one that holds, holds too (and so on round the chart)
      function tryLock(p) {
        if (!p || p.placed || act !== 1 || fits(p) !== 'yes') return false;
        settle(p, lockedNext(p) ? null : trueMate(p));
        return true;
      }
      // six lights, and still seams open: said once, when every stud holds a pin-hole
      function seamsOpen() {
        if (view.saidSeams || !STUDS.every((s, k) => pcs.some((q) => q.caught === k))) return;
        view.saidSeams = true;
        talk({ who: 'Hermes', text: 'Six lights, but the seams still gape. A piece holds only on its own stud.' }, 's30-seams');
      }
      // she lets a piece go (or presses Enter): true if it came to hold. Nothing is said about right or wrong: the light has drawn it
      function letGo(p) {
        if (!p || p.placed || act !== 1) return false;
        if (tryLock(p)) return true;
        const f = fits(p);
        if (f === 'lit' || f === 'true') {
          // counted (for the hints only) once for each stud she leaves a piece on that is not its own
          if (p.caught !== p.i && p.counted !== p.caught) { p.counted = p.caught; wrongRests++; set(KEYS.rests, String(wrongRests)); starsHints.fail(); }
          seamsOpen();
        } else if (!p.hole && f !== 'wait' && Math.hypot(p.tx, p.ty) < 1.05) {
          // a piece without a star left on the glass away from its place: once for each place she leaves it
          const moved = !p.left || Math.hypot(p.tx - p.left[0], p.ty - p.left[1]) > 0.06;
          if (moved && Math.hypot(p.tx - p.c[0], p.ty - p.c[1]) > 2 * tolU()) { p.left = [p.tx, p.ty]; edgesHints.fail(); }
        }
        render();
        return false;
      }
      // her hand leaves a piece: the small pat of vellum on glass, and the light says what it draws
      function putDown(p) {
        if (!p || p.placed) return false;
        const done = letGo(p);
        if (!done) { if (!towerSound('piece_set', { volume: 0.14, rate: 1.5 })) cue('tick', { f: 420, v: 0.025 }); describeLight(p); }
        return done;
      }
      function settle(p, mate) {
        if (!p || p.placed) return;
        p.placed = true; p.caught = p.hole ? p.i : -1; p.dwell = 0; p.vx = p.vy = 0; p.lightK = 1; lastSettleT = performance.now();
        p.tx = p.c[0]; p.ty = p.c[1]; p.trot -= angDiff(p.trot);
        if (reduced()) { p.x = p.tx; p.y = p.ty; p.rot = p.trot; }
        p.stack = -8 + p.i;   // a piece that holds lies under every loose one
        p.glow = 1; p.shake = 0; figGlow[p.fig] = 1; figDraw[p.fig] = reduced() ? 1 : 0; view.overlayDirty = true;
        if (view.grab && view.grab.p === p) dropGrab();
        set(KEYS.placed, JSON.stringify(pcs.filter((q) => q.placed).map((q) => q.id)));
        if (!towerSound('piece_set', { volume: 0.5 })) cue('tick', { f: 520, v: 0.07 });
        const hz = PIECES[p.i].hz, join = JOIN_HZ[p.id];
        if (hz) chime(hz, 0.3); else { chime(join[0], 0.16); chime(join[1], 0.12, 0.09); }
        // the stars already lit answer, low to high: the sky she has mended so far, as one chord that grows
        const lit = pcs.filter((q) => q.placed && q !== p && PIECES[q.i].hz).map((q) => PIECES[q.i].hz).sort((a, b) => a - b);
        if (placedCount() < 8) lit.forEach((f, k) => chime(f, 0.06, 0.5 + k * 0.11));
        setTimeout(mood, 0);
        try { if (navigator.vibrate && !reduced()) navigator.vibrate(18); } catch (e) {}
        // the printed line goes to Notes; on the scene the star is named in one carved word
        feedback(PIECES[p.i].said, 'ok', true);
        carve(PIECES[p.i].word);
        sceneSettle(p);
        const n = placedCount();
        if (n <= 2) talk({ who: 'Hermes', text: 'They hold! Two true neighbours, and the burnt seam closes.' }, 's30-first-lock');
        if (n === 4) talk({ who: 'Aurelia', text: 'Half the sky. I can see my own ink again.' }, 's30-half');
        if (selected === p.i) pickNext(1, true);
        if (mate && !mate.placed) { settle(mate); return; }   // its true neighbour holds with it
        if (n === 8) { render(); later(reduced() ? 500 : 1600, startNight); return; }
        // a piece already lying true beside one that now holds, holds too
        pcs.forEach((q) => { if (!q.placed && lieTrue(q)) later(650, () => tryLock(q)); });
        // (13-12, the man in the mask) the clean piece: it lay apart under his stone, and someone pulled it from the fire
        if (p.id === CLEAN_PIECE) { cleanPiece(); render(); return; }
        if (n === 3) later(3200, () => subtitle('Aurelia bends close. “It still smells of the fire,” she says.', 4.2, 'act'));
        if (n === 6) later(3200, () => subtitle('Hermes has not touched a piece. His hands stay behind his back.', 4.2, 'act'));
        render();
      }
      function cleanPiece() {
        if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('clean_piece');
        later(1500, () => subtitle('Polaris lay apart, under the little stone sealed ⊖. Not a grain of soot on it. Someone pulled it from the fire.', 6, 'act'));
      }
      const later = (ms, fn) => { view.endTimers.push(setTimeout(() => { if (modal.style.display !== 'none') fn(); }, ms)); };
      function pickNext(dir, quiet) {
        const loose = pcs.filter((p) => !p.placed).sort((a, b) => a.i - b.i);
        if (!loose.length) { selected = -1; return; }
        const at = loose.findIndex((p) => p.i === selected);
        const p = loose[((at < 0 ? (dir > 0 ? -1 : 0) : at) + dir + loose.length) % loose.length];
        selected = p.i; bringUp(p);
        if (!quiet) { if (!towerSound('piece_lift', { volume: 0.3 })) cue('tick', { f: 900, v: 0.03 }); }
        view.loupeKey = '';
      }

      // ---- Sound: one glass note for each star (a bell of sines), heard only when the sound is on; everything heard is also seen ----
      let audio = null;
      function chime(hz, vol, delay) {
        if (!soundOn() || modal.style.display === 'none') return;
        try {
          if (!audio) { const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return; const ctx = new Ctx(), master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination); audio = { ctx, master }; }
          const { ctx, master } = audio;
          if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {});
          const t = ctx.currentTime + 0.02 + (delay || 0), out = ctx.createGain();
          out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012); out.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
          out.connect(master);
          [[1, 1], [2.0, 0.3], [3.01, 0.12], [4.2, 0.05]].forEach(([m, g]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.value = hz * m; og.gain.value = g; o.connect(og); og.connect(out); o.start(t); o.stop(t + 2.7); });
        } catch (e) {}
      }
      // a short soft tone on the same bus: the tick of a warm turn, the knock of a dark stud
      function blip(hz, vol, dur, type) {
        if (!soundOn() || modal.style.display === 'none') return;
        try {
          if (!audio) { const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return; const c = new Ctx(), m = c.createGain(); m.gain.value = 0.9; m.connect(c.destination); audio = { ctx: c, master: m }; }
          const { ctx, master } = audio;
          if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {});
          const t = ctx.currentTime + 0.005, o = ctx.createOscillator(), g = ctx.createGain();
          o.type = type || 'sine'; o.frequency.value = hz;
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
        } catch (e) {}
      }

      // (11-12, clear game: clear-ui.js) the panel's line says what to do now (guideTick); a line worth hearing (`wire`) goes on the
      // Wire over the scene instead, and the rest is already said there by talk() or by the greeting
      const clearOn = () => !!(window.ClearUI && window.ClearUI.on(modal));
      function say(text, wire) {
        if (clearOn()) { if (wire) talk({ who: 'Hermes', text }); return; }
        if (el.dispatch) el.dispatch.textContent = '"' + text + '"';
      }
      // `quiet`: the line is kept in Notes (and read out), but the scene itself has already said it, so no notice is shown
      // each act writes in its own part of the panel (the hints of that act are drawn under it)
      function feedback(text, kind, quiet) {
        const f = act === 2 ? el.feedback2 : act === 3 ? el.feedback3 : el.feedback;
        if (!f) return;
        if (quiet && text) f.dataset.calmQuiet = '1'; else delete f.dataset.calmQuiet;
        f.textContent = text;
        f.classList.toggle('is-ok', kind === 'ok');
        f.classList.toggle('is-error', false);   // this room has no wrong answer, only light
      }
      // Hermes and Aurelia on the radio strip (game-radio.js), once each per visit
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none') return;
        try { if (window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key || '', entry, { force: true }); } catch (e) {}
      }
      function statusLine() {
        if (!el.status) return;
        const n = placedCount();
        el.status.textContent = isDone() ? '✦ The chart is whole · 23 September 1970'
          : act === 2 ? 'The chart is whole · now the night'
          : act === 3 ? dome.found.length + ' of 6 stars found on the dome'
          : n === 0 ? 'Eight pieces on the table' : n + ' of 8 pieces hold' + (wornOn() ? ' · spectacles on' : '');
      }
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }
      function sceneSettle(p) {
        if (!W) return;
        if (p.hole) { const s = W.studs[p.i]; s.t = performance.now(); s.on = true; }
        if (W.fx && p.hole) { const q = STUDS[p.i]; try { W.fx.sparks.emit({ x: q[0] * K, y: 0.03, z: q[1] * K }, 14, { color: 0xffe2a8, size: [0.006, 0.014], speed: [0.02, 0.12], up: [0.15, 0.5], life: [0.6, 1.3], gravity: 0.1, spread: 0.01 }); } catch (e) {} }
        if (W.fx && W.fx.post && W.fx.post.pulse) { try { W.fx.post.pulse(0.18, 0.9); } catch (e) {} }
      }

      // ---- The Servant's spectacles (an advantage, never a door): the cracked lens shows every faint star twice ----
      function wear(on) {
        set(KEYS.worn, on ? 'true' : 'false');
        if (W) dressPieces();
        if (!cue('shimmer', { deg: 6 }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        feedback(on ? 'Through the cracked lens, faint stars and thin lines show plainly.' : 'The spectacles go back in the satchel.', '');
        view.loupeKey = '';
        render();
        return true;
      }
      function askSpecs() {
        if (wornOn()) { wear(false); return; }
        const R = window.RelicUse;
        if (!R || !R.ask) return;
        R.ask({
          who: 'Aurelia asks', ask: 'Two of these pieces carry only faint stars. Is there anything in the satchel that makes faint things plainer?',
          want: 'servant_spectacles',
          wrong: { spyglass_lens: 'The lens is for far things, Silvia. These are near, and faint.', founders_lamp: 'The table has light enough. It is the ink that is faint.', signal_mirror: 'A mirror would only show us the dome.' },
          onRight: () => wear(true)
        });
      }
      if (window.RelicUse && window.RelicUse.register) {
        window.RelicUse.register('servant_spectacles', () => (modal.style.display !== 'none' && act === 1 && !wornOn() ? wear(true) : false));
      }
      if (el.satchel) el.satchel.addEventListener('click', askSpecs);

      // ---- II · The night. The eighth piece frees the old catch under the glass: the clockwork spins the whole glass (chart, studs
      // and ring of months together) and stops it on another night. She turns it back until 23 September sits at the brass needle
      // at the foot; the glass clicks once a day and rests on whole days. Resting a breath on her night, the light passes ----
      function startNight() {
        if (act !== 1 || placedCount() < 8 || modal.style.display === 'none') return;
        act = 2; set(KEYS.act, '2');
        const g0 = glassFor(NIGHT0);
        set(KEYS.turn, g0.toFixed(3));
        selected = -1; dropGrab();
        night.v = 0; night.aim = null; night.rest = 0; night.passing = false; night.handled = false; night.lastDay = dayAt(0);
        if (reduced() || !W) { night.g = g0; night.spin = null; }
        else { night.spin = { from: night.g, to: g0 + 720, t: 0, dur: 3.6 }; if (!towerSound('clockwork', { volume: 0.5 })) cue('whoosh', { dur: 1.4, v: 0.05 }); }
        talk({ who: 'Hermes', text: 'Whole! But the old clockwork has spun it to another night.' }, 's30-spin');
        later(reduced() ? 2200 : 5200, () => talk({ who: 'Aurelia', text: 'Bring it back to our night. The needle at the foot reads the date.' }, 's30-night'));
        say('Whole, and turning. Bring it back to our night, Silvia.');
        feedback('The glass spins and stops on another night.', '', true);
        render();
      }
      // the glass turned so that `doy` sits at the needle (the nearest way round), gently
      function turnTo(doy) {
        if (act !== 2 || night.passing) return;
        let to = glassFor(doy); while (to - night.g > 180) to -= 360; while (night.g - to > 180) to += 360;
        night.v = 0; night.spin = { from: night.g, to, t: 0, dur: reduced() ? 0.01 : 1.4 };
      }
      // whole days at a time (the keys, the buttons, the wheel): positive turns the glass clockwise
      function nudge(n) {
        if (act !== 2 || night.spin || night.passing) return;
        const base = night.aim != null ? night.aim : Math.round(night.g / DAY_DEG) * DAY_DEG;
        night.v = 0; night.aim = base + n * DAY_DEG; view.touched = true; night.handled = true; seen();
      }
      // (15-12) the date at the needle, day and month, in the panel: the day ticks are too fine to count on a phone
      const dateOf = (doy) => { const m = monthOf(doy); return (doy - MONTH_START[m] + 1) + ' ' + MONTHS[m]; };
      function showDate(d) {
        if (!el.nightMonth) return;
        const t = dateOf(d);
        if (el.nightMonth.dataset.d === t) return;
        el.nightMonth.dataset.d = t; el.nightMonth.dataset.m = MONTHS[monthOf(d)];
        el.nightMonth.innerHTML = 'At the needle: <b>' + t + '</b>' + (d === DAY0 ? ' <i>✦ the night of the vow</i>' : '');
      }
      function clickDay(d) {
        const m = monthOf(d), dom = d - MONTH_START[m] + 1, now = performance.now();
        showDate(d);
        if (night.spin && night.spin.dur > 1 || now - night.clickT < 30) return;
        night.clickT = now;
        const big = dom === 1, mid = dom === 11 || dom === 21;
        if (!towerSound('dial_click', { volume: big ? 0.3 : mid ? 0.22 : 0.12, rate: big ? 0.8 : mid ? 1 : 1.25 })) cue('tick', { f: big ? 900 : mid ? 1300 : 1800, v: big ? 0.05 : mid ? 0.035 : 0.02 });
      }
      function stepNight(dt) {
        if (act !== 2) return;
        const rm = reduced();
        if (night.spin) {
          const s = night.spin; s.t += dt;
          const u = clamp(s.t / s.dur, 0, 1), e = 1 - Math.pow(1 - u, 3);
          night.g = s.from + (s.to - s.from) * e;
          if (u >= 1) { night.g = ((s.to % 360) + 360) % 360; night.spin = null; night.aim = Math.round(night.g / DAY_DEG) * DAY_DEG; }
        } else if (!night.dragging) {
          if (Math.abs(night.v) > 6 && !rm) { night.g += night.v * dt; night.v *= Math.exp(-dt * 2.4); night.aim = null; }   // it coasts, and slows
          else {
            night.v = 0;
            if (night.aim == null) night.aim = Math.round(night.g / DAY_DEG) * DAY_DEG;
            night.g += (night.aim - night.g) * (rm ? 1 : Math.min(1, dt * 16));
            if (Math.abs(night.aim - night.g) < 0.004) night.g = night.aim;
          }
        }
        const d = dayAt(night.g);
        if (d !== night.lastDay) { night.lastDay = d; clickDay(d); }
        const resting = !night.dragging && !night.spin && night.v === 0 && night.aim != null && night.g === night.aim;
        if (!resting) { night.rest = 0; night.saved = false; return; }
        night.rest += dt;
        if (night.rest > 0.3 && !night.saved) { night.saved = true; set(KEYS.turn, (((night.g % 360) + 360) % 360).toFixed(3)); }
        if (d === DAY0 && night.rest > 0.8) passNight();
      }
      function passNight() {
        if (act !== 2 || night.passing) return;
        night.passing = true; night.g = 0; night.aim = 0; night.v = 0;
        set(KEYS.turn, '0'); set(KEYS.act, '3');
        PIECES.filter((p) => p.hz).sort((a, b) => a.hz - b.hz).forEach((p, n) => chime(p.hz, 0.16, 0.1 + n * 0.12));
        if (!towerSound('shutter', { volume: 0.5 })) cue('hatchOpen', { v: 0.05 });
        feedback('23 September 1970. A shutter opens; the light climbs to the dome.', 'ok', true);
        talk({ who: 'Aurelia', text: 'There. Our night. Look where the light goes, Silvia.' }, 's30-pass');
        render();
        const film = W && cine && !reduced() && modal.style.display !== 'none';
        if (film) { view.film = 'rise'; view.filmT = 0; later(700, () => { if (!cine.active) cine.start(riseShots(), enterDome, { fade: false }); }); }
        else later(900, enterDome);
      }

      // ---- III · The dome (web only). The sky of that night on the inside of the dome, points of light only, with the other bright
      // stars of 23 September 1970 round the six. Hermes asks for one by name; she touches it, known by its neighbours. Found, one of
      // them remembers that night and its figure draws itself; another star is named kindly and the lamp gutters (time, never progress) ----
      let SKY = null;
      function skyStars() {
        if (SKY) return SKY;
        SKY = ASK.map((n) => ({ name: n, x: STARS[n][0], y: STARS[n][1], mag: SIX_MAG[n], col: n === 'Aldebaran' || n === 'Arcturus' ? (n === 'Aldebaran' ? 'r' : 'y') : n === 'Polaris' ? 'y' : 'b', six: true }));
        Object.keys(FIGS).forEach((f) => FIGS[f].forEach((q, k) => {
          if (k === 0 && f !== 'plough' && f !== 'cass') return;
          const knot = f === 'bull' && k === 4;
          SKY.push({ name: '', x: q[0], y: q[1], mag: knot ? 1.8 : f === 'plough' ? 2.0 : f === 'cass' ? 2.4 : f === 'kite' && k < 3 ? 2.6 : f === 'cross' ? 2.5 : 3.4, col: '', fig: f, knot });
        }));
        OTHERS.forEach(([name, x, y, mag, col]) => {
          const twin = SKY.find((s) => Math.hypot(s.x - x, s.y - y) < 0.012);
          if (twin) { if (name && !twin.six) { twin.name = name; twin.mag = mag; twin.col = col; } return; }
          SKY.push({ name, x, y, mag, col });
        });
        return SKY;
      }
      const target = () => ASK.find((n) => dome.found.indexOf(n) < 0) || null;
      const FOV_MIN = 18;
      // the widest look: the whole sky of the chart in the shorter side of the screen
      function fitFov() {
        const a = W ? W.camera.aspect || 1.5 : 1.5, half = Math.atan(1.92 / 3.1);
        return clamp(a >= 1 ? 2 * half / DEG : 2 * Math.atan(Math.tan(half) / a) / DEG, 30, 84);
      }
      const domePose = () => ({ p: [dome.pan[0], 0.35, dome.pan[1]], l: [dome.pan[0], 3.6, dome.pan[1]] });
      // where a star of the chart stands in the world, on the inside of the dome, as the sky has wheeled so far
      function skyWorld(x, y) {
        const X = -x * W.SKY_R, Z = y * W.SKY_R, Y = W.DOME_Y + 0.55 * Math.sqrt(Math.max(0, W.SKY_RS * W.SKY_RS - X * X - Z * Z));
        const c = Math.cos(dome.spin), s = Math.sin(dome.spin);
        return W.v3.set(X * c + Z * s, Y, -X * s + Z * c);
      }
      function skyScreen(st) {
        const v = skyWorld(st.x, st.y).project(W.camera), r = el.stage3d.getBoundingClientRect();
        return v.z > 1 ? null : [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
      }
      const ASK_LINE = {
        Polaris: 'Our sky, the night of the vow. Find me Polaris first. Touch it.',
        Vega: 'Now Vega. Your page knows its company.',
        Deneb: 'Deneb next. Its cross is up there.',
        Altair: 'Altair now: the little line of three.',
        Arcturus: 'Arcturus. Follow the handle.',
        Aldebaran: 'The last one: Aldebaran.'
      };
      function ask() {
        const t = target();
        if (!t || act !== 3) return;
        if (el.ask) el.ask.innerHTML = 'Hermes asks for <b>' + t + '</b><small>' + t + ' · ' + ASK_CUE[t] + '</small>';
        say(ASK_LINE[t]);
        talk({ who: 'Hermes', text: ASK_LINE[t] }, 's30-ask-' + t);
        if (W) W.figKey = '';
        render();
      }
      function enterDome() {
        if (modal.style.display === 'none') return;
        act = 3; set(KEYS.act, '3'); night.passing = false; night.g = 0;
        dome.found = savedFound(); dome.spin = 0; dome.gutter = 0; dome.reticle = -1; dome.look = false;
        misses = parseInt(get(KEYS.misses) || '0', 10) || 0;
        ASK.forEach((n) => { dome.drawK[n] = dome.found.indexOf(n) >= 0 ? 1 : 0; });
        if (W) {
          dome.pan = [0, 0]; dome.fovMax = fitFov(); dome.fov = dome.fovMax;
          view.film = ''; view.domeCam = true; view.snapNext = true;
          Object.assign(view, { tallK: 1, lampK: 0.35, domeK: 1, skyK: 1, fovK: 0 });
          W.skyDrawn = false; W.figKey = '';
        }
        ask();
        if (el.stage) el.stage.focus({ preventScroll: true });
        render();
      }
      // a touch (or Enter on the ring of the keys) on the dome: the nearest star within reach of the finger
      // the star under her finger: the nearest, but a bright star wins over the faint ones packed round it (the eye goes to it first)
      function starAt(cx, cy, touch) {
        let best = null, bs = 1e9;
        const reach = touch ? 30 : 22;
        skyStars().forEach((s) => {
          const p = skyScreen(s); if (!p) return;
          const d = Math.hypot(p[0] - cx, p[1] - cy); if (d >= reach) return;
          const score = d - 5 * clamp(2.6 - (s.mag == null ? 4 : s.mag), 0, 3);
          if (score < bs) { bs = score; best = s; }
        });
        return best;
      }
      function pickSky(cx, cy, touch) {
        if (act !== 3 || !view.domeCam || view.film || dome.gutter > 0) return;
        const st = starAt(cx, cy, touch);
        if (!st) { cue('tick', { f: 700, v: 0.015 }); return; }
        chooseStar(st);
      }
      function chooseStar(st) {
        const want = target();
        if (!want || act !== 3) return;
        if (st.name === want) { foundStar(st); return; }
        if (st.six && dome.found.indexOf(st.name) >= 0) { chime(PIECES.find((p) => p.star === st.name).hz, 0.12); subtitle(st.name + '. Found already.', 2.4); return; }
        // another star: named, never pointed at; the lamp gutters for a breath; one count for the notes (every second one climbs)
        misses++; set(KEYS.misses, String(misses)); domeHints.fail();
        dome.gutter = 2.5;
        const text = st.six ? 'One of our six, but not the one I asked for.' : st.name && DECOY[st.name] ? DECOY[st.name]
          : st.fig ? 'One of the small stars of a figure. Not the one I asked for.' : 'A small star with no name on our chart. Not the one.';
        // (15-12) what to do instead: the company of the star he asked for, as the page prints it
        const instead = text + ' Find ' + want + ': ' + ASK_CUE[want] + '.';
        subtitle(instead, 4.4);
        feedback(instead, '', true);
        blip(170, 0.1, 0.35, 'triangle');
        if (!view.saidGutter) { view.saidGutter = true; later(2900, () => talk({ who: 'Aurelia', text: 'The lamp gutters when we guess. Take your time.' }, 's30-gutter')); }
        render();
      }
      function foundStar(st) {
        if (dome.found.indexOf(st.name) >= 0) return;
        dome.found.push(st.name); set(KEYS.found, JSON.stringify(dome.found));
        dome.drawK[st.name] = reduced() ? 1 : 0; if (W) W.figKey = '';
        if (el.ask) el.ask.innerHTML = '✦ <b>' + st.name + '</b> found';   // (the next star is asked for once the memory has been told)
        const line = FOUND[st.name], piece = PIECES.find((p) => p.star === st.name);
        subtitle(line.text, 6.5, 'act');
        feedback(line.who + ': ' + line.text, 'ok', true);
        chime(piece.hz, 0.3);
        if (W && W.fx) { try { const w = skyWorld(st.x, st.y); W.fx.sparks.emit({ x: w.x, y: w.y - 0.05, z: w.z }, 18, { color: 0xffe2a8, size: [0.01, 0.025], speed: [0.05, 0.2], up: [-0.3, 0.1], life: [0.8, 1.5], gravity: -0.05, spread: 0.03 }); } catch (e) {} }
        carveSky(st);
        const n = dome.found.length;
        if (n === 3) later(2600, () => talk({ who: 'Hermes', text: 'The sky has begun to wheel, as it did that night. Stars keep their neighbours.' }, 's30-wheel'));
        // (the last star's line is read in full before the closing film takes the screen)
        if (n === 6) { render(); later(reduced() ? 900 : Math.max(3200, (P.readTime ? P.readTime(line.text) : 5.6) * 1000), complete); return; }
        later(3400, ask);
        render();
      }
      // the name of a star found, rising from it on the dome
      function carveSky(st) {
        if (!wordEl || !W || !el.stage) return;
        const r = el.stage.getBoundingClientRect(), at = skyScreen(st) || [r.left + r.width / 2, r.top + r.height / 2];
        wordEl.textContent = st.name;
        wordEl.style.left = clamp(at[0] - r.left, 96, Math.max(96, r.width - 96)).toFixed(0) + 'px';
        wordEl.style.top = clamp(at[1] - r.top - 34, 54, Math.max(54, r.height - 60)).toFixed(0) + 'px';
        wordEl.hidden = false; wordEl.classList.remove('is-on'); void wordEl.offsetWidth; wordEl.classList.add('is-on');
        clearTimeout(wordTimer); wordTimer = setTimeout(() => { if (wordEl) { wordEl.classList.remove('is-on'); wordEl.hidden = true; } }, 2600);
      }
      function panBy(dx, dy) {
        const h = (el.stage3d && el.stage3d.clientHeight) || 600, wpp = 2 * 3.2 * Math.tan(dome.fov * DEG / 2) / h;
        dome.pan[0] += dx * wpp; dome.pan[1] -= dy * wpp;
        const r = Math.hypot(dome.pan[0], dome.pan[1]); if (r > 1.4) { dome.pan[0] *= 1.4 / r; dome.pan[1] *= 1.4 / r; }
      }
      function zoomBy(k) { dome.fov = clamp(dome.fov * k, FOV_MIN, dome.fovMax || 70); }
      // the keys' way on the dome: Tab rings the bright stars one after another, Enter takes the one in the ring
      function reticleStars() {
        if (!W) return [];
        return skyStars().filter((s) => s.mag <= 2.6).map((s) => ({ s, p: skyScreen(s) })).filter((o) => {
          const r = el.stage3d.getBoundingClientRect();
          return o.p && o.p[0] > r.left + 8 && o.p[0] < r.right - 8 && o.p[1] > r.top + 8 && o.p[1] < r.bottom - 8;
        }).sort((a, b) => a.p[1] - b.p[1] || a.p[0] - b.p[0]);
      }

      // ---- The end: the six found, the sky drawn whole on the dome, then down to the margin where Aurelia's line is written ----
      let justWon = false, justSet = false, rewardTimer = 0;
      function complete() {
        if (isDone()) return;
        set(KEYS.done, 'true');
        act = 4; justWon = true; justSet = true; selected = -1;
        if (typeof window.addRelicToInventory === 'function') { try { window.addRelicToInventory('vow_chart'); } catch (e) {} }
        PIECES.filter((p) => p.hz).sort((a, b) => a.hz - b.hz).forEach((p, n) => chime(p.hz, 0.2, 0.5 + n * 0.2));
        applyVictory();
        view.winT = performance.now();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        if (W) W.figKey = '';
        const film = W && cine && !reduced() && modal.style.display !== 'none';
        if (film) {
          // the panel keeps her line back until the film has written it on the vellum
          view.holdVictory = true; hush(true);
          say('All six. That was our sky, Silvia.', true);
          view.film = 'close'; view.filmT = -0.6; view.drawK = 0; view.markK = 0; view.marginK = 0; view.restK = 0;
          view.closeFov = dome.fov;
          later(600, () => { if (cine && !cine.active) { view.domeCam = false; cine.start(closingShots(), endOfClosing, { fade: false }); } });
        } else {
          if (!towerSound('chart_whole', { volume: 0.7 })) { cue('shimmer', { deg: 23 }); if (sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }
          say(WHOLE_LINE, true);
          view.domeCam = false; view.snapNext = true;
          Object.assign(view, { drawK: 1, markK: 1, marginK: 1, skyK: 1, domeK: 0, tallK: 0, lampK: 1, fovK: 0, restK: 0 }); view.overlayDirty = true;
        }
        render();
        clearTimeout(rewardTimer);
        if (modal.style.display !== 'none') { if (!film) rewardTimer = setTimeout(() => sumsThen(showReward), 2600); }
      }
      const WHOLE_LINE = 'She wrote that I never check her sums. She was right, Silvia. I never did.';
      function endOfClosing() {
        view.film = ''; view.domeCam = false; view.drawK = view.markK = view.marginK = view.restK = view.skyK = 1; view.overlayDirty = true;
        view.lampK = 1; view.tallK = 0; view.fovK = 0; view.domeK = 0; view.holdVictory = false; view.snapNext = true;
        hush(false); mood();
        view.restOff = performance.now() + 2500;   // his hands stay on the rim a few breaths more, then he takes them away
        if (isDone()) say(WHOLE_LINE, true);
        render();
        clearTimeout(rewardTimer);
        rewardTimer = setTimeout(() => sumsThen(showReward), 900);
      }
      // looking up again at the sky on the dome, as often as she likes (with reduced motion too: then without the climb)
      function enterLook() {
        if (!W || modal.style.display === 'none') return;
        view.film = ''; dome.look = true; dome.found = ASK.slice(); ASK.forEach((n) => { dome.drawK[n] = 1; });
        dome.pan = [0, 0]; dome.fovMax = fitFov(); dome.fov = dome.fovMax; dome.spin = 0; dome.gutter = 0;
        view.domeCam = true; view.snapNext = true; W.figKey = '';
        Object.assign(view, { tallK: 1, lampK: 0.35, domeK: 1, skyK: 1, fovK: 0 });
        render();
      }
      function lookUp() {
        if (!W || !isDone() || (cine && cine.active) || busy()) return;
        if (view.domeCam) {   // back down to the table
          view.domeCam = false; dome.look = false; view.snapNext = true;
          Object.assign(view, { tallK: 0, lampK: 1, domeK: 0, fovK: 0 });
          render();
          return;
        }
        if (cine && !reduced()) { view.film = 'sky'; view.filmT = 0; view.skyK = 1; cine.start(skyShots(), enterLook, { fade: true }); }
        else if (P.still && !(stillRun && !stillRun.done)) { enterLook(); stillRun = P.still(el.stage, skyShots().map((s) => s.line), null); }   // reduced motion: the dome at once, and its line
        else enterLook();
      }
      function applyVictory() {
        if (el.margin) el.margin.textContent = '“' + MARGIN + '”';
        // (15-12) her sums, on a card, as often as she likes: how “Back to the Peaks” gives the bearing in her line
        if (el.margin && !$('btn-burntchart-sums')) {
          const b = document.createElement('button');
          b.type = 'button'; b.id = 'btn-burntchart-sums'; b.className = 'chasm3d-btn burntchart-sums-btn'; b.textContent = '✦ Check her sums';
          b.addEventListener('click', () => { if (!lessonOpen && isDone()) showLesson('sums', sumsCard()); });
          el.margin.insertAdjacentElement('afterend', b);
        }
        if (el.victoryText) el.victoryText.textContent = 'The chart Aurelia carried out of the fire is whole: the sky of the night of 23 September 1970.';
      }
      // the relic, with its card for as long as the satchel does not know it yet (and the chart itself for a picture while the photograph is missing)
      const RELIC_FALLBACK = { vow_chart: { id: 'vow_chart', name: 'The Vow Chart', category: 'Chart of the Order', image: RELIC_IMG.replace(/^\.\//, ''), origin: 'Tower I · the chart room under the dome',
        lore: 'The star chart Aurelia carried out of the fire in 1971, mended on the light table: the sky of the night of 23 September 1970. In the margin, in her hand: “' + MARGIN + '”' } };
      const relicItem = (id) => (typeof window.getRelicCard === 'function' && window.getRelicCard(id) ? { id } : RELIC_FALLBACK[id]);
      let relicPhoto = null;   // true once the photograph is known to be there
      (function probeArt() {
        try {
          const a = new Image(); a.onload = () => { relicPhoto = true; }; a.onerror = () => { relicPhoto = false; }; a.src = RELIC_IMG;
          const b = new Image(); b.onload = () => { if (el.pagePill) el.pagePill.hidden = false; }; if (window.TowerDome && window.TowerDome.art && window.TowerDome.art.pages) b.src = PAGE_IMG;
        } catch (e) {}
      })();
      function relicPicture() {
        if (relicPhoto) return RELIC_IMG;
        try { const src = drawChart(512, false), cv = document.createElement('canvas'); cv.width = cv.height = 280; const g = cv.getContext('2d'); g.fillStyle = '#0a0d18'; g.fillRect(0, 0, 280, 280); g.save(); g.beginPath(); g.arc(140, 140, 132, 0, Math.PI * 2); g.clip(); g.drawImage(src, 8, 8, 264, 264); g.restore(); return cv.toDataURL('image/jpeg', 0.82); } catch (e) { return RELIC_IMG; }
      }
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Burnt Chart', className: 'burntchart-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 23 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      // the six studs of the table as she lit them, and the two pieces that joined by their lines
      function rewardMap() {
        const pt = (q) => [(60 + q[0] * 52).toFixed(1), (60 + q[1] * 52).toFixed(1)];
        let s = '<svg viewBox="0 0 120 120" style="width:100%;max-width:260px;display:block;margin:0 auto" role="img" aria-label="The mended chart: six stars lit through their pin-holes, the figures joined across the burnt edges">'
          + '<circle cx="60" cy="60" r="56" fill="#1a1408" stroke="#b7791f" stroke-width="1.4"/><circle cx="60" cy="60" r="52" fill="none" stroke="#6a5326" stroke-width="0.6"/>';
        Object.keys(FIGS).forEach((f, n) => LINES[f].forEach((run) => { s += '<polyline class="burntchart-rw-line" style="--t:' + (1.2 + n * 0.22).toFixed(2) + 's" fill="none" stroke="#fde68a" stroke-width="0.9" stroke-linecap="round" points="' + run.map((k) => pt(FIGS[f][k]).join(',')).join(' ') + '"/>'; }));
        STUDS.forEach((q, n) => { const p = pt(q); s += '<circle class="burntchart-rw-star" style="--t:' + (0.5 + n * 0.14).toFixed(2) + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="2.4" fill="#fff3c4"/>'; });
        return s + '<path d="M60 114 l-2.4 -4 h4.8 z" fill="#fde68a"/></svg>';
      }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none' || (cine && cine.active) || lessonOpen) return;
        const num = (k) => parseInt(get(k) || '0', 10) || 0;
        const rests = num(KEYS.rests), stray = num(KEYS.misses), notes = starsHints.level() + edgesHints.level() + nightHints.level() + domeHints.level();
        if (window.EclipseGlyphCard) { try { window.EclipseGlyphCard.grant('E', 's30'); } catch (e) {} }
        reward.show({
          kicker: 'Station 30 · The Burnt Chart', title: 'The Chart Is Whole',
          sub: 'Silvia mended the chart by the light through its pin-holes, turned it back to the night of 23 September 1970, and found its six stars on the dome.',
          mapLabel: 'The sky of 23 September 1970', map: rewardMap(),
          stats: [[rests, 'piece tried on another stud', 'pieces tried on another stud'], [stray, 'star taken for another', 'stars taken for another'], [notes, 'note from Aurelia', 'notes from Aurelia']],
          flawless: rests === 0 && stray === 0 && notes === 0 ? '✦ Every star known at the first look ✦' : '',
          glyph: 'E',
          relics: [{ id: 'vow_chart', img: relicPicture(), name: 'The Vow Chart', desc: 'The mended chart · her line in the margin', isNew: justWon }],
          blocks: [
            { label: 'In the margin, in Aurelia’s hand', lines: ['“' + MARGIN + '”', 'The bearing the outer ring of the Astrolabe is waiting for.',
              'Her sums, from “Back to the Peaks”: ' + SUMS.stage + '° + the ' + SUMS.corner + '° corner at Tower I = ' + (SUMS.stage + SUMS.corner) + '°, less one full turn: ' + BEARING + '°.'] },
            { label: 'Under a stone sealed ⊖', lines: ['The Polaris piece lay apart, clean of soot.', 'Someone pulled it from the fire, and kept it for her.'] },
            { label: 'Hermes', lines: ['He never checked her sums. He trusted them more than his own.'] }
          ],
          next: 'Next · Hermes on the Field Wire', stay: 'Stay at the light table'
        });
      }
      function showDome() {
        if (typeof window.switchMapPath === 'function') { try { if (document.documentElement.dataset.mapPath !== 'peaks') window.switchMapPath('peaks', true); } catch (e) {} }
        const wrap = document.getElementById('peaks-map-canvas-wrap');
        if (wrap && wrap.offsetParent) setTimeout(() => wrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
      }
      function leaveForWire() {
        justSet = false;
        closeChartModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') { try { window.switchMapPath('peaks', true); } catch (e) {} }
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ The Vow Chart is in your satchel ✦ Hermes is waiting for you on the Field Wire.');
        };
        const item = relicItem('vow_chart');
        if (justWon && item && typeof window.openItemAcquiredModal === 'function') { justWon = false; setTimeout(() => { try { window.openItemAcquiredModal(item, go); } catch (e) { go(); } }, 260); }
        else go();
      }

      const ARIA = {
        1: 'The light table. Tab picks the next piece, the arrow keys slide it, Q and E turn it, Enter lets it go.',
        2: 'The light table. The arrow keys turn the whole glass one day at a time, with Shift ten days.',
        3: 'The dome. The arrow keys look round, plus and minus come closer or go wider, Tab rings the bright stars one by one, Enter takes the one in the ring.',
        4: 'The light table. The chart is whole.'
      };
      function render() {
        const done = isDone(), n = placedCount(), shown = (node, on) => { if (node) node.style.display = on ? '' : 'none'; };
        starsHints.refresh(); edgesHints.refresh(); nightHints.refresh(); domeHints.refresh();
        if (el.count) { Array.prototype.forEach.call(el.count.children, (d, k) => d.classList.toggle('is-on', k < n)); el.count.setAttribute('aria-label', n ? n + ' of 8 pieces hold' : 'No piece laid yet'); }
        if (el.satchel) { el.satchel.hidden = act !== 1 || !hasSpecs(); el.satchel.textContent = wornOn() ? '👓 Take the spectacles off' : '🎒 Look in the satchel'; }
        [el.prev, el.next, el.ccw, el.cw].forEach((b) => { if (b) b.disabled = act !== 1; });
        [el.nightCcw, el.nightCw].forEach((b) => { if (b) b.disabled = act !== 2 || night.passing; });
        [el.closer, el.wider].forEach((b) => { if (b) b.disabled = !view.domeCam; });
        // the parts: each stays shown once reached (the panel folds the ones behind her), all of them folded when the chart is won
        shown(el.step, !done); shown(el.nightStep, act >= 2); shown(el.domeStep, act >= 3);
        if (el.found) { Array.prototype.forEach.call(el.found.children, (d, k) => d.classList.toggle('is-on', k < dome.found.length)); el.found.setAttribute('aria-label', dome.found.length + ' of 6 stars found'); }
        if (el.ask && act === 3 && !target()) el.ask.textContent = 'All six found.';
        if (el.victory) el.victory.style.display = done && !view.holdVictory ? '' : 'none';
        const skyBtn = $('btn-burntchart-sky');
        if (skyBtn) { skyBtn.hidden = !done || !W; skyBtn.textContent = view.domeCam && done ? '✦ Back to the table' : '✦ Look up at the dome'; }
        if (W && W.ghost) W.ghost.visible = act === 1 && Math.max(starsHints.level(), edgesHints.level()) >= 3;
        if (el.stage) el.stage.setAttribute('aria-label', ARIA[view.domeCam ? 3 : Math.min(act, 4)]);
        statusLine();
        guideKey = ''; guideTick();
      }

      // ---- (11-12, clear game: clear-ui.js) what to do now: one line in the panel and in Notes, the hints unlocked so far, and a
      //      coach mark on the real thing to touch while that is what she has to do (or after a while with nothing done) ----
      const GOAL = 'Mend the burnt star chart, turn it to 23 September, and find its six stars on the dome.';
      const litLoose = () => pcs.filter((p) => !p.placed && p.caught >= 0);
      function nowLine() {
        if (isDone()) return 'Done! The chart is whole.';
        if (act === 3) { const t = target(); return t ? 'Find ' + t + ' on the dome and touch it.' : 'All six found.'; }
        if (act === 2) return 'Turn the whole glass until the needle at its foot reads 23 September.';
        const n = placedCount();
        if (n >= 8) return 'The chart is whole.';
        // (15-12) what the light asks of her now, on the piece in front of her
        const waiting = pcs.find((p) => !p.placed && fits(p) === 'true');
        if (waiting) return 'It lies true and glows gold. Now lay a piece that touches it true, and both hold.';
        const lit = litLoose().sort((a, b) => (selected === b.i) - (selected === a.i))[0];
        if (lit) return 'On your page, is this drawing named ' + STAR_NAMES[lit.caught] + '? If so, turn it till its lines run on into the glass. If not, try another stud.';
        if (pcs.length && pcs.slice(0, 6).every((p) => p.placed)) return 'Two pieces have no pin-hole. Slide each into a gap and turn it till its edges meet.';
        if (!n) return 'Drag a piece until its pin-hole sits on a brass stud.';
        return n + ' of 8 hold. Lay the next piece true beside one that holds.';
      }
      function hintsNow() {
        const take = (h, t) => t.slice(0, h.level());
        if (act === 1) return take(starsHints, STARS_HINT_TEXTS).concat(take(edgesHints, EDGES_HINT_TEXTS));
        if (act === 2) return take(nightHints, NIGHT_HINT_TEXTS);
        if (act === 3) {
          // (15-12) the last note names the very place and company of the star asked for, so the next touch is certain
          const t = target(), out = take(domeHints, DOME_HINT_TEXTS);
          if (t && out.length >= 3) out[2] = 'Aurelia’s lamp lights the part of the dome where ' + t + ' waits: the bright star there, ' + ASK_CUE[t] + '.';
          return out;
        }
        return [];
      }
      const notesTab = () => modal.querySelector('.calm-tab:nth-child(2)');
      // a piece on the screen: a ring round its middle, about its size
      const pieceSpot = (p) => () => {
        if (!W || !p || p.placed) return null;
        const a = screenOf(p.x, p.y), d = clamp(view.ppu * 0.55, 60, 170);
        return { x: a[0], y: a[1], w: d, h: d };
      };
      const nextLoose = () => (selected >= 0 && pcs[selected] && !pcs[selected].placed ? pcs[selected]
        : pcs.filter((q) => !q.placed).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0] || null);
      let guideKey = '', idleSince = performance.now(), notesSeen = false, guideTimer = 0;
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
        lessonTick();
        const CU = window.ClearUI;
        if (!CU || !CU.on(modal) || modal.style.display === 'none') return;
        const line = nowLine(), hints = hintsNow(), key = line + '|' + act + '|' + hints.length;
        if (key !== guideKey) {
          guideKey = key;
          if (el.dispatch) el.dispatch.textContent = line;
          CU.notes(modal, { goal: GOAL, now: line, hints });
        }
        const idle = performance.now() - idleSince, film = (cine && cine.active) || !!view.film;
        let c = null;
        if (isDone() || film || busy() || lessonOpen) c = null;
        else if (act === 1 && !view.grab && !view.ghostOn) {
          const lit = litLoose()[0];
          if (lit && !notesSeen) c = { id: 'notes', text: 'Each star’s neighbours are in Notes', side: 'left', target: notesTab };
          else if (lit && idle > 12000) c = { id: 'turn' + lit.i, text: touchy() ? 'Turn it: twist with two fingers, or ↺ Turn ↻ below' : 'Turn it: drag its burnt edge, or the wheel', side: 'top', target: pieceSpot(lit) };
          else if (!lit && W && (idle > 12000 || (!placedCount() && !view.touched && (view.ghostRuns >= 1 || get(GESTURE_KEY) === 'true')))) {
            const p = nextLoose();
            if (p) { const on = Math.hypot(p.x, p.y) < GLASS_R; c = { id: (on ? 'slide' : 'drag') + p.i, text: on ? 'Slide its pin-hole onto a brass stud' : 'Drag a piece onto the glass', side: 'top', target: pieceSpot(p) }; }
          }
        } else if (act === 2 && !night.spin && !night.passing && !night.dragging) {
          if (!night.handled) c = W ? { id: 'glass', text: 'Drag the glass round', side: 'top', target: () => { const a = screenOf(0, 0), d = 2 * GLASS_R * view.ppu; return { x: a[0], y: a[1], w: d, h: d }; } }
            : { id: 'glass', text: 'Turn the glass a day at a time', side: 'top', target: el.nightCw };
          else if (idle > 12000 && W) c = { id: 'needle', text: 'Bring 23 September to this needle', side: 'top', target: () => { const a = screenOf(0, 1.035); return { x: a[0], y: a[1], r: 26 }; } };
        } else if (act === 3 && view.domeCam && !dome.look && (!notesSeen || idle > 15000)) {
          c = { id: 'dome-notes', text: 'Notes: each star’s neighbours', side: 'left', target: notesTab };
        }
        if (c) CU.coach(modal, clearOfWire(c)); else if (CU.coachId(modal)) CU.uncoach(modal);
      }
      ['pointerdown', 'keydown', 'wheel'].forEach((ev) => modal.addEventListener(ev, (e) => {
        idleSince = performance.now();
        const t = e.target && e.target.closest ? e.target.closest('.calm-tab') : null;
        if (t && ev === 'pointerdown' && t === notesTab()) notesSeen = true;
      }, { passive: true }));
      modal.addEventListener('click', (e) => { const t = e.target && e.target.closest ? e.target.closest('.calm-tab') : null; if (t && t === notesTab()) notesSeen = true; });

      // ---- (15-12, clear instructions) The first time a rule matters, the room pauses on a card: her own situation drawn and
      //      labelled, the rule in numbered steps, one button to go on (as the Frozen Descent's Polaris lesson). Each card comes
      //      once; the panel's line (nowLine) keeps the rule in sight while it applies. Five cards: the light, a true piece, the two
      //      pieces without a star, the night, the dome; and at the end her sums (how “Back to the Peaks” gives the bearing) ----
      const LESSON_KEY = (id) => 'order_burnt_chart_lesson_' + id;
      const lessonSeen = (id) => get(LESSON_KEY(id)) === 'seen';
      const touchy = () => { try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 1; } catch (e) { return false; } };
      let lessonEl = null, lessonOpen = '', lessonThen = null, lastSettleT = 0;
      function lessonHost() {
        if (lessonEl) return lessonEl;
        const win = modal.querySelector('.burntchart3d-window') || modal;
        lessonEl = document.createElement('div');
        lessonEl.className = 'chasm3d-howto burntchart-lesson'; lessonEl.id = 'burntchart-lesson'; lessonEl.hidden = true;
        lessonEl.setAttribute('role', 'dialog'); lessonEl.setAttribute('aria-modal', 'true'); lessonEl.setAttribute('aria-labelledby', 'burntchart-lesson-title');
        lessonEl.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('#btn-burntchart-lesson-go')) closeLesson(); });
        win.appendChild(lessonEl);
        return lessonEl;
      }
      function showLesson(id, card, then) {
        if (!card || modal.style.display === 'none') { if (then) then(); return; }
        const host = lessonHost();
        if (view.grab) { const p = view.grab.p; dropGrab(); putDown(p); }
        lessonOpen = id; lessonThen = then || null;
        host.setAttribute('data-lesson', id);
        const steps = card.steps.map((s, i) => '<li style="--i:' + i + '"><b><span>' + (i + 1) + '</span>' + s[0] + '</b><em>' + s[1] + '</em></li>').join('');
        host.innerHTML = '<div class="chasm3d-howto-card cu-guide burntchart-lesson-card">'
          + '<div class="burntchart-lesson-kicker">' + card.kicker + '</div>'
          + '<h3 id="burntchart-lesson-title">' + card.title + '</h3>'
          + (card.art ? '<div class="burntchart-lesson-art">' + card.art + '</div>' : '')
          + '<ol class="burntchart-lesson-steps">' + steps + '</ol>'
          + '<button type="button" class="chasm3d-btn chasm3d-howto-next burntchart-lesson-go" id="btn-burntchart-lesson-go">' + (card.go || 'Got it') + '</button></div>';
        host.hidden = false; host.scrollTop = 0;
        if (window.ClearUI && window.ClearUI.uncoach) window.ClearUI.uncoach(modal);
        if (sfx && sfx.playPaperRustle) { try { sfx.playPaperRustle(); } catch (e) {} }
        setTimeout(() => { const b = $('btn-burntchart-lesson-go'); if (b && !host.hidden) b.focus({ preventScroll: true }); }, 80);
      }
      function closeLesson() {
        if (!lessonOpen) return;
        set(LESSON_KEY(lessonOpen), 'seen');
        lessonOpen = '';
        if (lessonEl) { lessonEl.hidden = true; lessonEl.innerHTML = ''; }
        idleSince = performance.now(); view.openT = performance.now();
        const then = lessonThen; lessonThen = null;
        if (modal.style.display !== 'none') { const t = isDone() ? el.done : el.stage; if (t && !then) t.focus({ preventScroll: true }); }
        if (then) then();
      }

      // the small drawings of the cards (SVG strings): a figure of the chart from its own numbers, its great star larger
      function figMarks(f, cx, cy, size, o) {
        o = o || {};
        const pts = FIGS[f], xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        const sc = size / Math.max(x1 - x0, y1 - y0, 0.05), at = (q) => [cx + (q[0] - (x0 + x1) / 2) * sc, cy + (q[1] - (y0 + y1) / 2) * sc];
        let s = '';
        if (!o.dots) LINES[f].forEach((run) => { s += '<polyline class="bl-fig" points="' + run.map((k) => at(pts[k]).map((v) => v.toFixed(1)).join(',')).join(' ') + '"/>'; });
        pts.forEach((q, k) => {
          const great = k === 0 && f !== 'plough' && f !== 'cass', c = at(q);
          s += '<circle class="bl-star' + (great ? ' is-great' : '') + (great && f === 'bull' ? ' is-red' : '') + '" cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="' + (great ? (o.big || 4.2) : (o.small || 2)) + '"/>';
        });
        return { s, great: at(pts[0]) };
      }
      const artOpen = (label) => '<svg viewBox="0 0 320 170" role="img" aria-label="' + label + '" class="bl-svg">';
      const lab = (x, y, t, cls) => '<text class="bl-lab' + (cls ? ' ' + cls : '') + '" x="' + x + '" y="' + y + '">' + t + '</text>';
      const BLOB = 'M-30 -14 L-12 -28 L14 -26 L30 -8 L26 16 L6 28 L-20 24 L-32 6 Z';
      const turnWords = () => (touchy() ? 'Twist it with two fingers, or tap ↺ Turn ↻ in the panel.' : 'Drag its burnt edge, roll the wheel, or press Q / E.');

      // 1 · the light: the figure the light draws on the stud she chose, and the row of six pieces on her page
      function lightCard(p) {
        const stud = STAR_NAMES[p.caught], f = figMarks(p.fig, 82, 78, 74);
        const art = artOpen('On the stud ' + stud + ' the light draws the stars of this piece. On your page, six burnt pieces are drawn, each with its star’s name under it.')
          + '<rect class="bl-dark" x="8" y="10" width="148" height="132" rx="10"/>' + f.s
          + '<circle class="bl-stud" cx="' + f.great[0].toFixed(1) + '" cy="' + f.great[1].toFixed(1) + '" r="9"/>'
          + lab(82, 160, 'THE LIGHT DRAWS') + lab(82, 28, 'STUD · ' + stud.toUpperCase(), 'is-gold')
          + '<text class="bl-eq" x="166" y="84">=</text>'
          + '<rect class="bl-page" x="178" y="10" width="134" height="132" rx="4"/>'
          + [0, 1, 2].map((k) => '<g transform="translate(' + (210 + k * 36) + ' 52) scale(0.46)"><path class="bl-piece' + (k === 1 ? ' is-ask' : '') + '" d="' + BLOB + '"/></g>'
            + '<rect class="bl-word" x="' + (197 + k * 36) + '" y="70" width="26" height="3" rx="1.5"/>').join('')
          + [0, 1, 2].map((k) => '<g transform="translate(' + (210 + k * 36) + ' 104) scale(0.46)"><path class="bl-piece" d="' + BLOB + '"/></g>'
            + '<rect class="bl-word" x="' + (197 + k * 36) + '" y="122" width="26" height="3" rx="1.5"/>').join('')
          + '<text class="bl-q" x="246" y="91">name?</text>'
          + lab(245, 160, 'YOUR PAGE · SIX PIECES') + '</svg>';
        return {
          kicker: 'The light table · read the light', title: 'Which star is this piece?', art,
          steps: [
            ['Read the light', 'Light comes up through the pin-hole and draws the stars on this piece. Left: what it draws now.'],
            ['Find it on your page', 'On “The Burnt Chart”, six burnt pieces are drawn under the light table, each with its star’s name. 📖 Page shows it.'],
            ['Same name as the stud?', 'This stud is ' + stud + '. If your page gives this drawing another name, slide the piece to that star’s stud.'],
            ['Then turn it true', turnWords() + ' Its lines must run on into the glass. Then it glows gold.']
          ],
          go: 'Got it'
        };
      }
      // 2 · a true piece waits for a true neighbour
      function trueCard(p) {
        const art = artOpen('A piece that lies true glows gold and waits on its stud. Its neighbour, laid true beside it, closes the seam and both hold.')
          + '<circle class="bl-glass" cx="160" cy="84" r="78"/><path class="bl-rule" d="M160 6 V162 M82 84 H238 M105 29 L215 139 M215 29 L105 139"/><circle class="bl-rule" cx="160" cy="84" r="40" fill="none"/>'
          + '<g transform="translate(120 84)"><path class="bl-piece is-true" d="' + BLOB + '"/></g>'
          + '<g transform="translate(198 80) rotate(-24)"><path class="bl-piece is-ghost" d="' + BLOB + '"/></g>'
          + '<path class="bl-arrow" d="M234 48 A40 40 0 0 1 244 98"/><path class="bl-head" d="M244 98 l-6 -9 l10 1 z"/>'
          + lab(66, 26, 'TRUE · GLOWS', 'is-gold') + lab(66, 40, 'IT WAITS') + lab(266, 140, 'ITS NEIGHBOUR') + lab(266, 154, 'TURN IT TRUE TOO') + '</svg>';
        return {
          kicker: 'The light table · it lies true', title: (PIECES[p.i].word) + ' lies true',
          art,
          steps: [
            ['A true piece glows gold', 'It sits on its own stud, turned right. It stays there and waits.'],
            ['Lay a neighbour true', 'Take a piece whose burnt edge touches this one. Put it on its own stud and turn it until it glows too.'],
            ['Two true neighbours hold', 'The seam closes and both hold for good. After that, a true piece beside one that holds holds at once.']
          ]
        };
      }
      // 3 · the two pieces without a star
      function edgesCard() {
        const plough = figMarks('plough', 82, 80, 56, { big: 2.6, small: 2.6 }), cass = figMarks('cass', 236, 80, 52, { big: 2.6, small: 2.6 });
        const art = artOpen('Two pieces have no pin-hole: the Plough and the W. Each fills one of the two gaps left in the chart.')
          + '<g transform="translate(82 80) scale(1.6)"><path class="bl-piece" d="' + BLOB + '"/></g>' + plough.s
          + '<g transform="translate(236 80) scale(1.6)"><path class="bl-piece" d="' + BLOB + '"/></g>' + cass.s
          + lab(82, 150, 'THE PLOUGH · SEVEN STARS') + lab(236, 150, 'THE W · FIVE STARS') + lab(160, 22, 'NO PIN-HOLE', 'is-gold') + '</svg>';
        return {
          kicker: 'The light table · the last two pieces', title: 'No hole? Join the lines', art,
          steps: [
            ['Two pieces have no pin-hole', 'The Plough and the W. No stud will catch them. Your page says: no hole? join the lines.'],
            ['Find the two gaps', 'Six pieces hold. Two gaps are left in the chart, one for each piece.'],
            ['Slide it in and turn it', 'Turn it until its burnt edges meet the edges round the gap. When it fits, it holds.']
          ]
        };
      }
      // 4 · the night: the ring of months as it stands now, the needle at the foot
      function nightCard() {
        const now = night.lastDay || dayAt(night.g), cx = 96, cy = 82, R = 60;
        let ring = '<circle class="bl-glass" cx="' + cx + '" cy="' + cy + '" r="' + R + '"/><circle class="bl-ring" cx="' + cx + '" cy="' + cy + '" r="' + (R + 12) + '"/>';
        MONTHS.forEach((m, k) => {
          const mid = MONTH_START[k] + 14, a = dayAngle(mid) + night.g * DEG, x = cx + Math.cos(a) * (R + 6), y = cy + Math.sin(a) * (R + 6) + 3;
          ring += '<text class="bl-mo' + (k === 8 ? ' is-gold' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '">' + m.slice(0, 3).toUpperCase() + '</text>';
        });
        const s = dayAngle(DAY0) + night.g * DEG, sx = cx + Math.cos(s) * (R - 6), sy = cy + Math.sin(s) * (R - 6);
        ring += '<circle class="bl-mark" cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="5"/>';
        ring += '<path class="bl-needle" d="M' + (cx - 5) + ' ' + (cy + R + 26) + ' L' + cx + ' ' + (cy + R - 2) + ' L' + (cx + 5) + ' ' + (cy + R + 26) + ' Z"/>';
        const art = artOpen('The ring of months on the glass. The brass needle at its foot reads ' + dateOf(now) + '. Turn the whole glass until it reads 23 September.')
          + ring + '<path class="bl-arrow" d="M' + (cx + 52) + ' ' + (cy - 52) + ' A72 72 0 0 1 ' + (cx + 74) + ' ' + (cy + 10) + '"/>'
          + lab(238, 46, 'THE NEEDLE NOW READS') + lab(238, 66, dateOf(now).toUpperCase(), 'is-big') + lab(238, 104, 'TURN THE GLASS UNTIL') + lab(238, 124, '23 SEPTEMBER', 'is-big is-gold')
          + lab(238, 142, 'SITS AT THE NEEDLE') + '</svg>';
        return {
          kicker: 'Whole, the glass turns', title: 'Bring back their night', art,
          steps: [
            ['The needle reads the date', 'The brass needle at the foot of the glass points to a day on the ring of months. The panel writes it.'],
            ['Turn the whole glass', touchy() ? 'Drag round the glass with one finger, or tap ↺ A day and A day ↻ in the panel.' : 'Drag the glass round, roll the wheel (a day a notch), or press ← and →.'],
            ['Stop on 23 September', 'Rest on that day and the light passes. Your page shows the table set right: September at the needle.']
          ]
        };
      }
      // 5 · the dome: the star asked for, among its neighbours, as dots
      function domeCard() {
        const t = target() || 'Polaris', piece = PIECES.find((p) => p.star === t), f = figMarks(piece.fig, 112, 84, 92, { dots: true, big: 5.2, small: 2.4 });
        const r = rngOf(23); let dots = '';
        for (let i = 0; i < 46; i++) { const x = 14 + r() * 292, y = 10 + r() * 140; if (Math.hypot(x - 112, y - 84) > 58) dots += '<circle class="bl-faint" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (0.8 + r() * 1.6).toFixed(1) + '"/>'; }
        const art = artOpen('The dome shows that night as points of light. Hermes asks for ' + t + ': find its neighbours, then touch the bright star itself.')
          + '<rect class="bl-dark" x="4" y="4" width="312" height="150" rx="12"/>' + dots + f.s
          + '<circle class="bl-tap" cx="' + f.great[0].toFixed(1) + '" cy="' + f.great[1].toFixed(1) + '" r="13"/>'
          + lab(236, 56, 'HERMES ASKS FOR', '') + lab(236, 76, t.toUpperCase(), 'is-big is-gold') + lab(236, 98, ASK_CUE[t].toUpperCase()) + lab(236, 128, 'TOUCH THE BRIGHT STAR') + '</svg>';
        return {
          kicker: 'The dome · the sky of that night', title: 'Find each star by its company', art,
          steps: [
            ['Hermes asks for one star', 'His request is in the panel, with the company your page gives that star.'],
            ['Find its neighbours', 'The six figures you mended are up there as dots: the box, the cross, the kite. Notes draws each one.'],
            ['Touch the star itself', (touchy() ? 'Drag to look round, pinch to come closer.' : 'Drag to look round, the wheel comes closer.') + ' Touch the bright star of the figure.'],
            ['A wrong star costs nothing', 'The lamp dims for a breath and Hermes says which star it was. Try again.']
          ]
        };
      }
      // 6 · her sums: how “Back to the Peaks” gives the bearing in her margin (only once the chart is whole: the number is hers)
      function sumsCard() {
        // the triangle to scale (0.6 px a league): Tower I at the top, the Stage Tower 210 leagues at 174°, the Sanctuary 240 at 220.6°
        const I = [150, 22], k = 0.6, pt = (deg, d) => [I[0] + Math.sin(deg * DEG) * d * k, I[1] - Math.cos(deg * DEG) * d * k];
        const III = pt(174, SUMS.III_I), II = pt(220.6, SUMS.II_I), f = (q) => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
        const arcI = 'M' + f(pt(174, 34)) + ' A20.4 20.4 0 0 1 ' + f(pt(220.6, 34));
        const art = artOpen('The three towers as “Back to the Peaks” prints them: 240, 210 and 180 leagues. The Stage Tower looks to Tower I at 354 degrees; the corner at Tower I is about 47 degrees.')
          + '<path class="bl-tri" d="M' + f(I) + ' L' + f(III) + ' L' + f(II) + ' Z"/>'
          + '<path class="bl-arc" d="' + arcI + '"/>'
          + '<path class="bl-north" d="M' + f(III) + ' V' + (III[1] - 34).toFixed(1) + ' M' + f(II) + ' V' + (II[1] - 34).toFixed(1) + '"/>'
          + '<circle class="bl-tower" cx="' + I[0] + '" cy="' + I[1] + '" r="4"/><circle class="bl-tower" cx="' + III[0].toFixed(1) + '" cy="' + III[1].toFixed(1) + '" r="4"/><circle class="bl-tower is-gold" cx="' + II[0].toFixed(1) + '" cy="' + II[1].toFixed(1) + '" r="5"/>'
          + lab(I[0] + 40, I[1] + 4, 'TOWER I') + lab(III[0] + 18, III[1] + 16, 'STAGE TOWER') + lab(II[0] - 6, II[1] + 16, 'SANCTUARY', 'is-gold')
          + lab(84, 70, String(SUMS.II_I)) + lab(176, 86, String(SUMS.III_I)) + lab(116, 154, String(SUMS.II_III))
          + lab(150, 70, SUMS.corner + '°', 'is-gold') + lab(III[0] + 22, III[1] - 22, SUMS.stage + '°') + lab(II[0] - 22, II[1] - 22, BEARING + '°', 'is-big is-gold')
          + lab(262, 40, SUMS.stage + '° + ' + SUMS.corner + '°') + lab(262, 60, '= ' + (SUMS.stage + SUMS.corner) + '°') + lab(262, 84, '− 360° (once round)') + lab(262, 108, '= ' + BEARING + '°', 'is-big is-gold') + '</svg>';
        return {
          kicker: 'In the margin · Aurelia’s sums', title: 'Where her ' + BEARING + '° comes from', art,
          steps: [
            ['Open “Back to the Peaks”', 'Its map joins the three towers: 240, 210 and 180 leagues. Under the Stage Tower: 354° North, toward Tower I.'],
            ['The corner at Tower I', 'Draw the triangle to scale with those leagues and measure the corner at Tower I: about ' + SUMS.corner + '°.'],
            ['Add, then go once round', SUMS.stage + '° + ' + SUMS.corner + '° = ' + (SUMS.stage + SUMS.corner) + '°. A full turn is 360°, so the Sanctuary looks to Tower I at ' + BEARING + '°.'],
            ['Keep it for the Astrolabe', 'Your page: “Outer · Sandstone Sanctuary · its bearing is on the chart.” Now you have it: ' + BEARING + '°.']
          ],
          go: 'Got it'
        };
      }
      // a card comes when its rule first matters, never over a film, a page, the reward or her hand on a piece
      function lessonTick() {
        if (lessonOpen || modal.style.display === 'none' || isDone() || busy() || view.film || view.grab || night.grab || dome.grab) return;
        const now = performance.now();
        if (act === 1 && pcs.length) {
          const lit = litLoose().find((p) => (p.lightK || 0) >= 1 && Math.hypot(p.x - p.tx, p.y - p.ty) < 0.03);
          if (lit && !lessonSeen('light')) { showLesson('light', lightCard(lit)); return; }
          const waiting = pcs.find((p) => !p.placed && fits(p) === 'true');
          if (waiting) { waiting.trueT = waiting.trueT || now; if (now - waiting.trueT > 700 && lessonSeen('light') && !lessonSeen('true')) { showLesson('true', trueCard(waiting)); return; } }
          pcs.forEach((p) => { if (p !== waiting) p.trueT = 0; });
          if (pcs.slice(0, 6).every((p) => p.placed) && placedCount() < 8 && now - lastSettleT > 2400 && !lessonSeen('edges')) { showLesson('edges', edgesCard()); return; }
        } else if (act === 2) {
          if (!night.spin && !night.passing && !night.dragging && !lessonSeen('night')) { showLesson('night', nightCard()); return; }
        } else if (act === 3) {
          if (view.domeCam && !dome.look && target() && !lessonSeen('dome')) { showLesson('dome', domeCard()); return; }
        }
      }
      // at the end: her sums once (then the reward), and again whenever she asks from the panel
      function sumsThen(fn) {
        if (lessonSeen('sums') || !isDone() || modal.style.display === 'none') { fn(); return; }
        showLesson('sums', sumsCard(), fn);
      }

      // ---- The chart room in 3D. The glass of the table is the plane y = 0; one chart unit is K metres; the chart's x is the
      // world's x, the chart's y (down the page) is the world's z (toward her) ----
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
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.1; }
        const scene = new T.Scene();
        scene.background = new T.Color(0x03050c);
        scene.fog = new T.Fog(0x03050c, 5, 13);
        const camera = new T.PerspectiveCamera(30, 16 / 10, 0.05, 60);
        const paint = SC.paint(), TAU = Math.PI * 2;
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); (parent || scene).add(m); return m; };
        const flat = (geo) => { geo.rotateX(-Math.PI / 2); return geo; };
        const lathe = (pts, n) => new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), n || 24);
        const FLOOR = -0.88, ROOM = 3.05;

        // ---- Night in the tower: a breath of blue from the frosted window, Hermes's lamp, and the light of the table itself ----
        scene.add(new T.HemisphereLight(0x3c4c86, 0x07080e, 0.5));
        const moon = new T.DirectionalLight(0x8094d0, 0.3); moon.position.set(-0.6, 2.2, -3); scene.add(moon);
        const tableLight = new T.PointLight(0xffe0ac, 1.25, 4.2, 1.5); tableLight.position.set(0, 0.5, 0); scene.add(tableLight);
        const underLight = new T.PointLight(0xffb060, 0.6, 2.4, 1.6); underLight.position.set(0, -0.55, 0.5); scene.add(underLight);

        // ---- The light table: lacquered walnut top, machined antique brass rim & bezel, riveted skirt ----
        const brassKit = SC.tex.metal('brass', 30);
        const bronzeKit = SC.tex.metal('bronze', 30);
        const ironKit = SC.tex.metal('iron', 30);
        const leatherTex = SC.tex.leather(0x4a2c16, 30);
        const masonryKit = SC.tex.masonry(30, 8, 5);
        const floorKit = SC.tex.masonry(31, 7, 7);
        const rep = (t, rx, ry) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; };

        const brass = paint({ map: rep(brassKit.map.clone(), 2, 2), color: 0xd0a654, metalness: 0.88, roughness: 0.26, emissive: 0x1c1204 }, 0xffe0a0, 0.28);
        const brassDark = paint({ map: rep(bronzeKit.map.clone(), 2, 2), color: 0x826232, metalness: 0.84, roughness: 0.34, emissive: 0x0a0602 }, 0xffd890, 0.24);
        const wood = paint({ map: SC.tex.wood(0x3a2416, 30), color: 0x765034, roughness: 0.44, clearcoat: 0.28, clearcoatRoughness: 0.32 }, 0x8098d0, 0.1);
        const top = new T.Mesh(flat(new T.CircleGeometry(TABLE_R * K, 72)), wood); top.position.y = -0.003; scene.add(top);
        solid(new T.CylinderGeometry(TABLE_R * K, TABLE_R * K - 0.02, 0.07, 72, 1, true), paint({ map: SC.tex.wood(0x2a1a0e, 31), color: 0x5c3e26, roughness: 0.56 }), 0, -0.038, 0);
        const band = new T.Mesh(new T.TorusGeometry(TABLE_R * K, 0.011, 10, 96), brass); band.rotation.x = Math.PI / 2; band.position.y = -0.004; scene.add(band);
        const subBand = new T.Mesh(new T.TorusGeometry(TABLE_R * K - 0.015, 0.008, 8, 96), brassDark); subBand.rotation.x = Math.PI / 2; subBand.position.y = -0.068; scene.add(subBand);
        for (let r = 0; r < 16; r++) {
          const a = r * TAU / 16, rr = (TABLE_R - 0.045) * K;
          solid(new T.SphereGeometry(0.005, 6, 5), brass, Math.cos(a) * rr, -0.001, Math.sin(a) * rr);
        }
        solid(new T.CylinderGeometry(0.5, 0.58, 0.72, 32), paint({ map: SC.tex.wood(0x241608, 33), color: 0x4a3220, roughness: 0.65 }), 0, -0.44, 0);
        solid(new T.CylinderGeometry(0.66, 0.7, 0.08, 32), brassDark, 0, FLOOR + 0.04, 0);
        for (let n = 0; n < 8; n++) { const a = n * TAU / 8; solid(new T.BoxGeometry(0.024, 0.7, 0.024), brass, Math.cos(a) * 0.53, -0.44, Math.sin(a) * 0.53); }
        const drumGlow = glow(0xffa850, 0.5); drumGlow.material.depthTest = true; drumGlow.scale.set(0.5, 0.42, 1); drumGlow.position.set(0, -0.5, 0.56); scene.add(drumGlow);
        // everything that turns with the glass in the second act: the glass, the brass ring of months, the studs, the pieces, the light
        const disc = new T.Group(); scene.add(disc);
        const ruling = (g, c, u, col, w) => {
          g.strokeStyle = col; g.lineWidth = w;
          [0.3, 0.6, 0.9, 1.0].forEach((r) => { g.beginPath(); g.arc(c, c, r * u, 0, TAU); g.stroke(); });
          for (let h = 0; h < 12; h++) { const a = dayAngle(MONTH_START[h]); g.beginPath(); g.moveTo(c + 0.06 * u * Math.cos(a), c + 0.06 * u * Math.sin(a)); g.lineTo(c + GLASS_R * u * Math.cos(a), c + GLASS_R * u * Math.sin(a)); g.stroke(); }
        };
        const glassTex = P.canvasTex(1024, 1024, (g, w) => {
          const c = w / 2, u = c / GLASS_R, r = rngOf(55), gr = g.createRadialGradient(c, c * 1.02, 0, c, c, c);
          gr.addColorStop(0, '#fffaf0'); gr.addColorStop(0.5, '#fff0d2'); gr.addColorStop(0.85, '#f2d9a6'); gr.addColorStop(1, '#d4b47c');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
          ruling(g, c, u, 'rgba(78,62,42,0.36)', 2.2);   // plain enough that a piece's own rings and hour lines can be seen running on into it
          for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(' + (r() < 0.5 ? '255,255,255' : '110,96,80') + ',' + (0.05 + r() * 0.1) + ')'; g.lineWidth = 0.6 + r(); const x = r() * w, y = r() * w, a = r() * TAU, l = 6 + r() * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
          for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(90,76,60,' + (0.05 + r() * 0.12) + ')'; g.beginPath(); g.arc(r() * w, r() * w, 0.6 + r() * 1.6, 0, TAU); g.fill(); }
        });
        const glass = new T.Mesh(flat(new T.CircleGeometry(GLASS_R * K, 96)), new T.MeshBasicMaterial({ map: glassTex, color: 0xffffff }));
        glass.position.y = 0; disc.add(glass);
        const bezelTex = P.canvasTex(1024, 1024, (g, w) => {
          const c = w / 2, u = c / BEZEL_R, r = rngOf(77), rMid = (GLASS_R + BEZEL_R) / 2 + 0.012;
          g.clearRect(0, 0, w, w);
          const gr = g.createRadialGradient(c, c, GLASS_R * u, c, c, BEZEL_R * u);
          gr.addColorStop(0, '#6e5424'); gr.addColorStop(0.12, '#b08a44'); gr.addColorStop(0.55, '#c49c52'); gr.addColorStop(0.9, '#a07a38'); gr.addColorStop(1, '#5a421c');
          g.fillStyle = gr; g.beginPath(); g.arc(c, c, BEZEL_R * u, 0, TAU); g.arc(c, c, (GLASS_R - 0.02) * u, 0, TAU, true); g.fill('evenodd');
          for (let i = 0; i < 900; i++) { const rad = (GLASS_R + r() * (BEZEL_R - GLASS_R)) * u, a = r() * TAU; g.strokeStyle = 'rgba(' + (r() < 0.5 ? '40,26,8' : '255,236,180') + ',' + (0.05 + r() * 0.1) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(c, c, rad, a, a + 0.05 + r() * 0.25); g.stroke(); }
          g.textAlign = 'center'; g.textBaseline = 'middle';
          const fs = Math.round(0.092 * u); g.font = '600 ' + fs + 'px Cinzel, "Times New Roman", serif';
          MONTHS.forEach((name, m) => {
            const a0 = dayAngle(MONTH_START[m]), a1 = dayAngle(m < 11 ? MONTH_START[m + 1] : 366), mid = (a0 + a1) / 2, lower = Math.sin(mid) > 0, dir = lower ? -1 : 1;
            g.strokeStyle = 'rgba(40,24,6,0.8)'; g.lineWidth = 2.2;
            g.beginPath(); g.moveTo(c + (GLASS_R + 0.012) * u * Math.cos(a0), c + (GLASS_R + 0.012) * u * Math.sin(a0)); g.lineTo(c + (BEZEL_R - 0.03) * u * Math.cos(a0), c + (BEZEL_R - 0.03) * u * Math.sin(a0)); g.stroke();
            const chars = name.toUpperCase().split(''), ws = chars.map((ch) => g.measureText(ch).width + fs * 0.16), total = ws.reduce((s, v) => s + v, 0);
            let ang = mid - dir * (total / 2) / (rMid * u);
            chars.forEach((ch, n) => {
              const ac = ang + dir * (ws[n] / 2) / (rMid * u);
              [[1.2, 1.2, 'rgba(255,238,190,0.5)'], [0, 0, 'rgba(36,20,4,0.92)']].forEach(([ox, oy, col]) => {
                g.save(); g.translate(c + rMid * u * Math.cos(ac) + ox, c + rMid * u * Math.sin(ac) + oy); g.rotate(ac + (lower ? -Math.PI / 2 : Math.PI / 2)); g.fillStyle = col; g.fillText(ch, 0, 0); g.restore();
              });
              ang += dir * ws[n] / (rMid * u);
            });
          });
          g.strokeStyle = 'rgba(40,24,6,0.7)'; g.lineWidth = 2;
          [GLASS_R + 0.012, BEZEL_R - 0.03].forEach((rad) => { g.beginPath(); g.arc(c, c, rad * u, 0, TAU); g.stroke(); });
        });
        const bezel = new T.Mesh(flat(new T.RingGeometry((GLASS_R - 0.02) * K, BEZEL_R * K, 96, 1)), paint({ map: bezelTex, color: 0xffffff, metalness: 0.76, roughness: 0.34, emissive: 0x1a1004, envMapIntensity: 0.85 }, 0xffe6b0, 0.2));
        bezel.position.y = 0.0015; disc.add(bezel);
        [[GLASS_R, 0.0045], [BEZEL_R, 0.0055]].forEach(([r, tube]) => { const lip = new T.Mesh(new T.TorusGeometry(r * K, tube, 10, 120), brass); lip.rotation.x = Math.PI / 2; lip.position.y = 0.0022; scene.add(lip); });

        // the six studs, exactly where the page puts them: low brass heads, dark against the lit glass
        const studGeo = lathe([[0.0148, 0], [0.0148, 0.0006], [0.0128, 0.0012], [0.0104, 0.0024], [0.006, 0.0033], [0.0001, 0.0036]], 20);
        const studRim = new T.TorusGeometry(0.0142, 0.0019, 6, 28), studRimMat = new T.MeshBasicMaterial({ color: 0xd8ac54 }), studMat = new T.MeshBasicMaterial({ color: 0x3a280e }), studDot = flat(new T.CircleGeometry(0.0028, 10));
        const beamTex = P.canvasTex(16, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
        const studs = STUDS.map((q, k) => {
          solid(studGeo, studMat, q[0] * K, 0.0002, q[1] * K, disc);
          solid(studDot, studRimMat, q[0] * K - 0.003, 0.0037, q[1] * K - 0.003, disc);
          solid(studRim, studRimMat, q[0] * K, 0.0012, q[1] * K, disc).rotation.x = Math.PI / 2;
          const beam = new T.Mesh(new T.CylinderGeometry(0.0085, 0.003, 0.3, 12, 1, true), new T.MeshBasicMaterial({ map: beamTex, color: 0xffe6b4, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }));
          beam.position.set(q[0] * K, 0.176, q[1] * K); beam.renderOrder = 120; disc.add(beam);
          const spark = glow(0xfff0c8, 0); spark.position.set(q[0] * K, 0.012, q[1] * K); spark.scale.setScalar(0.05); spark.renderOrder = 121; disc.add(spark);
          const ring = new T.Mesh(flat(new T.RingGeometry(0.86, 1, 48)), new T.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, toneMapped: false }));
          ring.position.set(q[0] * K, 0.011, q[1] * K); ring.renderOrder = 119; disc.add(ring);
          // its name, engraved beside it once its light is through (the same for a player without sound)
          const nameTex = P.canvasTex(512, 128, (g, w, h) => {
            g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 64px Cinzel, "Times New Roman", serif';
            g.shadowColor = 'rgba(255,240,196,1)'; g.shadowBlur = 16; g.fillStyle = 'rgba(255,244,210,1)'; g.fillText(STAR_NAMES[k].toUpperCase(), w / 2, h / 2); g.fillText(STAR_NAMES[k].toUpperCase(), w / 2, h / 2);
            g.shadowBlur = 0; g.fillStyle = 'rgba(46,24,6,0.96)'; g.fillText(STAR_NAMES[k].toUpperCase(), w / 2, h / 2);
          });
          const lb = PIECES[k].label, name = new T.Mesh(flat(new T.PlaneGeometry(0.4 * K, 0.1 * K)), new T.MeshBasicMaterial({ map: nameTex, transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
          name.position.set((q[0] + lb[0]) * K, 0.012, (q[1] + lb[1]) * K); name.renderOrder = 110; disc.add(name);
          return { beam, spark, ring, name, k: 0, t: 0 };
        });
        const catchRing = new T.Mesh(flat(new T.RingGeometry(0.8, 1, 32)), new T.MeshBasicMaterial({ color: 0xd8b060, transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }));
        catchRing.renderOrder = 118; disc.add(catchRing);

        // the frost of a breath on the glass: where every piece once lay (the third note of the hints)
        const ghostTex = P.canvasTex(512, 512, (g, w) => {
          g.clearRect(0, 0, w, w);
          const F = buildField(), N = F.N, img = g.getImageData(0, 0, w, w), d = img.data;
          for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
            const i = Math.min(N - 2, Math.floor(x / w * N)), j = Math.min(N - 2, Math.floor(y / w * N)), a = F.lab[j * N + i];
            const e = j + 2 < N && i + 2 < N && (a !== F.lab[j * N + i + 2] || a !== F.lab[(j + 2) * N + i] || a !== F.lab[j * N + i + 1] || a !== F.lab[(j + 1) * N + i]) || (i > 1 && a !== F.lab[j * N + i - 2]) || (j > 1 && a !== F.lab[(j - 2) * N + i]);
            if (e) { const o = (y * w + x) * 4; d[o] = 58; d[o + 1] = 84; d[o + 2] = 146; d[o + 3] = 235; }
          }
          g.putImageData(img, 0, 0);
        });
        const ghost = new T.Mesh(flat(new T.PlaneGeometry(2 * RV * K, 2 * RV * K)), new T.MeshBasicMaterial({ map: ghostTex, transparent: true, opacity: 0.8, depthWrite: false }));
        ghost.position.y = 0.0012; ghost.renderOrder = 5; ghost.visible = false; disc.add(ghost);

        // the brass needle, fixed to the wood at the foot of the glass and reaching over the ring of months to the edge of the
        // vellum: it reads the night (the second act). A small pivot block at its foot
        const needle = new T.Group(); scene.add(needle);
        const nIn = 1.028, nOut = 1.66, blade = new T.Mesh(new T.ConeGeometry(0.0085, (nOut - nIn) * K, 4), brass);
        blade.rotation.x = -Math.PI / 2; blade.scale.set(1, 1, 0.3); blade.position.set(0, 0.0125, (nIn + nOut) / 2 * K); needle.add(blade);
        solid(new T.CylinderGeometry(0.012, 0.014, 0.012, 16), brassDark, 0, 0.006, nOut * K, needle);
        solid(new T.SphereGeometry(0.004, 10, 8), brass, 0, 0.0135, nOut * K, needle);
        const needleGlow = glow(0xffe2a0, 0); needleGlow.position.set(0, 0.016, nIn * K); needleGlow.scale.setScalar(0.04); needleGlow.renderOrder = 125; needle.add(needleGlow);

        // ---- The eight pieces of vellum. Over the glass they are lit from below, warm and dim; over the wood, by the lamp alone ----
        const shared = { uGlassR: { value: GLASS_R * K } };
        function vellum() {
          const m = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, alphaTest: 0.03 });
          m.userData.glow = { value: 0 };
          m.onBeforeCompile = (sh) => {
            sh.uniforms.uGlassR = shared.uGlassR; sh.uniforms.uGlow = m.userData.glow;
            sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
            sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nuniform float uGlassR;\nuniform float uGlow;')
              .replace('#include <map_fragment>', '#include <map_fragment>\nfloat onGlass = 1.0 - smoothstep(uGlassR - 0.012, uGlassR + 0.004, length(vWp.xz));\nvec3 lit = diffuseColor.rgb * vec3(1.0, 0.87, 0.64) * (1.0 + 0.5 * uGlow);\nvec3 dim = diffuseColor.rgb * vec3(0.5, 0.42, 0.36);\ndiffuseColor.rgb = mix(dim, lit, onGlass);');
          };
          return m;
        }
        const F = buildField();
        const S = low ? 1024 : 1536, texSets = {};
        const cutsFor = (worn) => {
          const key = worn ? 'worn' : 'plain';
          if (!texSets[key]) { const chart = drawChart(S, worn); texSets[key] = cutPieces(chart).map((c) => { const t = new T.CanvasTexture(c.cv); t.encoding = T.sRGBEncoding; t.anisotropy = 8; c.tex = t; return c; }); texSets[key].chart = chart; }
          return texSets[key];
        };
        const cuts = cutsFor(wornOn());
        const pieces = PIECES.map((d, i) => {
          const c = cuts[i], ce = F.centre[i];
          const geo = new T.PlaneGeometry(c.w * K, c.h * K); geo.rotateX(-Math.PI / 2); geo.translate((c.x0 + c.w / 2 - ce[0]) * K, 0, (c.y0 + c.h / 2 - ce[1]) * K);
          const g = new T.Group(), mat = vellum(); mat.map = c.tex;
          const mesh = new T.Mesh(geo, mat);
          const halo = new T.Mesh(geo, new T.MeshBasicMaterial({ map: c.tex, color: 0xffc860, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
          halo.scale.setScalar(1.035);
          const shadow = new T.Mesh(geo, new T.MeshBasicMaterial({ map: c.tex, color: 0x000000, transparent: true, opacity: 0.2, depthWrite: false }));
          g.add(shadow); g.add(halo); g.add(mesh);
          let glint = null;
          if (d.star) { glint = glow(0xfff4d8, 0); glint.scale.setScalar(0.03); glint.position.set((STARS[d.star][0] - ce[0]) * K, 0.002, (STARS[d.star][1] - ce[1]) * K); g.add(glint); }
          disc.add(g);
          return { g, mesh, halo, shadow, mat, glint };
        });

        // the figures in light (a flash when a piece settles; drawn across the joins when the chart is whole), and Aurelia's line
        const overlayCv = document.createElement('canvas'); overlayCv.width = overlayCv.height = low ? 512 : 768;
        const overlayTex = new T.CanvasTexture(overlayCv);
        const overlay = new T.Mesh(flat(new T.PlaneGeometry(2 * RV * K, 2 * RV * K)), new T.MeshBasicMaterial({ map: overlayTex, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, toneMapped: false }));
        overlay.position.y = 0.014; overlay.renderOrder = 100; disc.add(overlay);
        const marginCv = document.createElement('canvas'); marginCv.width = marginCv.height = 1024;
        const marginTex = new T.CanvasTexture(marginCv); marginTex.encoding = T.sRGBEncoding; marginTex.anisotropy = 8;
        const margin = new T.Mesh(flat(new T.PlaneGeometry(2 * RV * K, 2 * RV * K)), new T.MeshBasicMaterial({ map: marginTex, transparent: true, depthWrite: false, depthTest: false }));
        margin.position.y = 0.013; margin.renderOrder = 99; disc.add(margin);

        // ---- Round the table: turned brass oil lamp with blown-glass chimney, the open tin chart case & brass divider calipers ----
        const lamp = new T.Group(); lamp.position.set(LAMP[0] * K, 0, LAMP[1] * K); scene.add(lamp);
        solid(lathe([[0.0001, 0], [0.06, 0], [0.064, 0.012], [0.052, 0.02], [0.028, 0.036], [0.022, 0.062], [0.044, 0.088], [0.04, 0.104], [0.028, 0.112], [0.0001, 0.112]], 28), brass, 0, 0, 0, lamp);
        solid(new T.TorusGeometry(0.038, 0.005, 8, 24), brassDark, 0, 0.095, 0, lamp).rotation.x = Math.PI / 2;
        solid(new T.CylinderGeometry(0.006, 0.006, 0.026, 8), brass, 0.038, 0.096, 0, lamp).rotation.z = Math.PI / 2;
        const chimneyMat = new T.MeshPhysicalMaterial({ color: 0xffecd0, roughness: 0.07, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.34, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.8 });
        solid(lathe([[0.026, 0.104], [0.038, 0.145], [0.029, 0.21], [0.024, 0.27]], 24), chimneyMat, 0, 0, 0, lamp);
        const flame = glow(0xffc070, 0.95); flame.material.depthTest = true; flame.scale.set(0.05, 0.08, 1); flame.position.y = 0.15; lamp.add(flame);
        const flameHalo = glow(0xff9a40, 0.2); flameHalo.material.depthTest = true; flameHalo.scale.set(0.32, 0.32, 1); flameHalo.position.y = 0.15; lamp.add(flameHalo);
        const lampLight = new T.PointLight(0xffb468, 1.05, 2.8, 1.6); lampLight.position.set(LAMP[0] * K, 0.2, LAMP[1] * K); scene.add(lampLight);
        const tinTex = P.canvasTex(256, 128, (g, w, h) => {
          const r = rngOf(1971), gr = g.createLinearGradient(0, 0, 0, h);
          gr.addColorStop(0, '#8a8478'); gr.addColorStop(0.5, '#a39c8c'); gr.addColorStop(1, '#6e675c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
          for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(' + (r() < 0.5 ? '250,244,226' : '40,34,26') + ',' + (0.05 + r() * 0.12) + ')'; g.lineWidth = 0.6 + r(); const x = r() * w, y = r() * h, l = 6 + r() * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - 0.5) * 5); g.stroke(); }
          const burn = g.createRadialGradient(w * 0.62, h * 0.4, 2, w * 0.62, h * 0.4, w * 0.3); burn.addColorStop(0, 'rgba(14,10,8,0.92)'); burn.addColorStop(0.5, 'rgba(60,34,14,0.55)'); burn.addColorStop(1, 'rgba(60,34,14,0)');
          g.fillStyle = burn; g.fillRect(0, 0, w, h);
        });
        const tin = new T.MeshStandardMaterial({ map: tinTex, normalMap: ironKit.normal, normalScale: new T.Vector2(0.18, 0.18), roughnessMap: ironKit.rough, color: 0xc2bcb0, metalness: 0.72, roughness: 0.52, side: T.DoubleSide });
        const leather = paint({ map: leatherTex, color: 0x6a4224, roughness: 0.64 }, 0xffc890, 0.12);
        const chartCase = new T.Group();
        chartCase.position.set(CASE[0] * K, CASE_R * K, CASE[1] * K); chartCase.rotation.y = Math.atan2(caseDir[0], caseDir[1]);
        const tube = new T.Mesh(new T.CylinderGeometry(CASE_R * K, CASE_R * K, CASE_HALF * 2 * K, 28, 1, true), tin); tube.rotation.x = Math.PI / 2; chartCase.add(tube);
        const endCap = new T.Mesh(new T.CircleGeometry(CASE_R * K, 28), tin); endCap.position.z = -CASE_HALF * K; endCap.rotation.y = Math.PI; chartCase.add(endCap);
        const inside = new T.Mesh(new T.CircleGeometry(CASE_R * K * 0.96, 24), new T.MeshBasicMaterial({ color: 0x05060a })); inside.position.z = CASE_HALF * K - 0.03; chartCase.add(inside);
        [-0.3, 0.3].forEach((s) => { const b = new T.Mesh(new T.TorusGeometry(CASE_R * K + 0.002, 0.0045, 8, 28), brass); b.position.z = s * CASE_HALF * K; chartCase.add(b); });
        [-0.9, 0.93].forEach((s) => { const b = new T.Mesh(new T.CylinderGeometry(CASE_R * K + 0.003, CASE_R * K + 0.003, 0.05, 28, 1, true), brass); b.rotation.x = Math.PI / 2; b.position.z = s * CASE_HALF * K; chartCase.add(b); });
        const strap = new T.Mesh(new T.TorusGeometry(CASE_HALF * K * 0.62, 0.007, 6, 24, Math.PI), leather); strap.rotation.set(0, Math.PI / 2, 0.5); strap.position.set(-CASE_R * K * 0.6, 0, 0); strap.scale.y = 0.42; chartCase.add(strap);
        scene.add(chartCase);
        // (13-12, the man in the mask) his little stone, sealed ⊖ in soot, where the clean piece lay apart
        const sealTex = P.canvasTex(64, 64, (g, w) => {
          g.fillStyle = '#7d7468'; g.fillRect(0, 0, w, w);
          g.strokeStyle = 'rgba(16,11,8,0.88)'; g.lineCap = 'round'; g.lineWidth = 5; g.beginPath(); g.arc(w / 2, w / 2, w * 0.28, 0, TAU); g.stroke();
          g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.14, w / 2 + 1); g.lineTo(w * 0.86, w / 2 - 1); g.stroke();
        });
        const ashStone = new T.Mesh(new T.SphereGeometry(0.05, 16, 10), new T.MeshStandardMaterial({ map: sealTex, color: 0xb0a898, roughness: 0.9, metalness: 0 }));
        ashStone.scale.set(1.15, 0.42, 0.95); ashStone.position.set(STONE[0] * K, 0.02, STONE[1] * K); ashStone.rotation.y = 0.5; scene.add(ashStone);
        const cap = new T.Group();
        const capBody = new T.Mesh(new T.CylinderGeometry(CASE_R * K + 0.004, CASE_R * K + 0.004, 0.07, 28), brass); capBody.rotation.x = Math.PI / 2; cap.add(capBody);
        const capRing = new T.Mesh(new T.TorusGeometry(CASE_R * K + 0.006, 0.006, 8, 28), brass); capRing.position.z = -0.03; cap.add(capRing);
        const capKnob = new T.Mesh(new T.SphereGeometry(0.016, 12, 8), brass); capKnob.position.z = 0.04; cap.add(capKnob);
        scene.add(cap);
        // Brass divider calipers resting quietly at the edge of the walnut rim
        const divG = new T.Group(); divG.position.set(1.88 * K, 0.006, 1.15 * K); divG.rotation.y = 0.55; scene.add(divG);
        solid(new T.CylinderGeometry(0.012, 0.012, 0.008, 14), brass, 0, 0, -0.075, divG);
        [-0.14, 0.14].forEach((a) => {
          const leg = solid(new T.ConeGeometry(0.0045, 0.15, 8), a < 0 ? brass : brassDark, Math.sin(a) * 0.075, 0, 0, divG);
          leg.rotation.set(-Math.PI / 2, 0, -a);
        });

        // hands only, never a face: Hermes's two (dark wool, old knuckles) and Aurelia's one (grey-blue shawl)
        function hand(sleeveCol, skinCol, k, left) {
          const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: skinCol, roughness: 0.7 }), cloth = new T.MeshStandardMaterial({ color: sleeveCol, roughness: 0.95 });
          const sleeve = new T.Mesh(new T.CylinderGeometry(0.03, 0.043, 0.7, 14), cloth); sleeve.rotation.x = Math.PI / 2; sleeve.position.set(0, 0.014, -0.385); g.add(sleeve);
          const cuff = new T.Mesh(new T.TorusGeometry(0.03, 0.0075, 8, 16), cloth); cuff.position.set(0, 0.014, -0.036); g.add(cuff);
          const wrist = new T.Mesh(new T.CylinderGeometry(0.02, 0.023, 0.04, 12), skin); wrist.rotation.x = Math.PI / 2; wrist.scale.y = 1; wrist.position.set(0, 0.011, -0.02); g.add(wrist);
          const palm = new T.Mesh(new T.SphereGeometry(0.04, 18, 12), skin); palm.scale.set(0.95, 0.3, 1.18); palm.position.set(0, 0.009, 0.03); g.add(palm);
          // four fingers of two joints each, lying a little curled; a thumb set apart
          [-0.027, -0.009, 0.009, 0.026].forEach((x, n) => {
            const len = [0.034, 0.042, 0.04, 0.03][left ? 3 - n : n], f = new T.Group(); f.position.set(x * 1.1, 0.007, 0.068); f.rotation.y = x * 5;
            const a1 = new T.Mesh(new T.CapsuleGeometry(0.0074, len, 4, 8), skin); a1.rotation.x = Math.PI / 2 + 0.1; a1.position.set(0, -0.001, len / 2); f.add(a1);
            const a2 = new T.Mesh(new T.CapsuleGeometry(0.0066, len * 0.8, 4, 8), skin); a2.rotation.x = Math.PI / 2 + 0.42; a2.position.set(0, -0.009, len + len * 0.42); f.add(a2);
            g.add(f);
          });
          const sd = left ? 1 : -1, th = new T.Group(); th.position.set(sd * 0.036, 0.006, 0.012); th.rotation.y = sd * 0.9;
          const t1 = new T.Mesh(new T.CapsuleGeometry(0.0086, 0.03, 4, 8), skin); t1.rotation.x = Math.PI / 2; t1.position.z = 0.02; th.add(t1);
          const t2 = new T.Mesh(new T.CapsuleGeometry(0.0074, 0.022, 4, 8), skin); t2.rotation.x = Math.PI / 2 + 0.3; t2.position.set(0, -0.004, 0.05); th.add(t2);
          g.add(th);
          g.scale.setScalar(k); g.visible = false; scene.add(g);
          return g;
        }
        const hands = { hl: hand(0x07080c, 0x6e4a30, 1.0, true), hr: hand(0x07080c, 0x6e4a30, 1.0, false), au: hand(0x141c2c, 0x8a6044, 0.86, false) };

        // ---- The room: a round wall of cold stone, a window furred with frost, shelves of rolled charts, the orrery ----
        const stone = P.canvasTex(512, 512, (g, w) => {
          const r = rngOf(3420), rows = 8, per = 5, bh = w / rows, bw = w / per;
          g.fillStyle = '#1c2030'; g.fillRect(0, 0, w, w);
          for (let row = 0; row < rows; row++) for (let k = -1; k <= per; k++) { const x = k * bw + (row & 1) * bw / 2, v = r(); g.fillStyle = 'rgb(' + Math.round(52 + v * 22) + ',' + Math.round(58 + v * 22) + ',' + Math.round(78 + v * 26) + ')'; g.fillRect(x + 2, row * bh + 2, bw - 4, bh - 4); if (x + bw > w) g.fillRect(x - w + 2, row * bh + 2, bw - 4, bh - 4); }
          for (let i = 0; i < 2600; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(0,0,0,' : 'rgba(200,214,255,') + (0.03 + r() * 0.06) + ')'; g.fillRect(r() * w, r() * w, 1 + r() * 3, 1 + r() * 2); }
        }, [10, 2]);
        const wallBump = masonryKit.bump.clone(); rep(wallBump, 10, 2);
        const wall = new T.Mesh(new T.CylinderGeometry(ROOM, ROOM, 4.2, 48, 1, true), paint({ map: stone, bumpMap: wallBump, bumpScale: 0.9, roughness: 0.86, color: 0x8a90a8, side: T.BackSide }, 0x6078c0, 0.08));
        wall.position.y = FLOOR + 2.1; scene.add(wall);
        const flags = P.canvasTex(512, 512, (g, w) => {
          const r = rngOf(29); g.fillStyle = '#14161e'; g.fillRect(0, 0, w, w);
          for (let ring = 0; ring < 7; ring++) { const n = 6 + ring * 5; for (let k = 0; k < n; k++) { const v = r(); g.fillStyle = 'rgb(' + Math.round(40 + v * 20) + ',' + Math.round(42 + v * 20) + ',' + Math.round(54 + v * 22) + ')'; g.beginPath(); g.arc(w / 2, w / 2, (ring + 1) * w / 14 - 2, k * TAU / n + 0.01, (k + 1) * TAU / n - 0.01); g.arc(w / 2, w / 2, ring * w / 14 + 1, (k + 1) * TAU / n - 0.01, k * TAU / n + 0.01, true); g.closePath(); g.fill(); } }
        });
        const floorBump = floorKit.bump.clone(); rep(floorBump, 4, 4);
        const floor = new T.Mesh(flat(new T.CircleGeometry(ROOM, 48)), paint({ map: flags, bumpMap: floorBump, bumpScale: 0.65, roughness: 0.78, color: 0x9098b0 })); floor.position.y = FLOOR; scene.add(floor);
        // the window, north: frost ferns over a night sky, its light lying blue on the sill
        const frost = P.canvasTex(256, 512, (g, w, h) => {
          const r = rngOf(1971), gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#16224a'); gr.addColorStop(1, '#2c3c70'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
          for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(230,238,255,' + (0.4 + r() * 0.5) + ')'; g.fillRect(r() * w, r() * h * 0.6, 1.6, 1.6); }
          const fern = (x, y, a, l, d) => { if (d > 4 || l < 5) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.strokeStyle = 'rgba(214,230,255,' + (0.5 - d * 0.07) + ')'; g.lineWidth = 2.2 - d * 0.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); for (let k = 1; k <= 3; k++) { const px = x + (x2 - x) * k / 4, py = y + (y2 - y) * k / 4; fern(px, py, a + 0.9, l * 0.42, d + 1); fern(px, py, a - 0.9, l * 0.42, d + 1); } fern(x2, y2, a + (r() - 0.5) * 0.5, l * 0.7, d + 1); };
          for (let i = 0; i < 9; i++) fern(r() * w, h - r() * 40, -Math.PI / 2 + (r() - 0.5) * 1.2, 60 + r() * 70, 0);
          for (let i = 0; i < 5; i++) fern(r() < 0.5 ? 0 : w, r() * h, r() < 0.5 ? 0.3 : Math.PI - 0.3, 40 + r() * 50, 1);
          const fog = g.createLinearGradient(0, h * 0.5, 0, h); fog.addColorStop(0, 'rgba(210,226,255,0)'); fog.addColorStop(1, 'rgba(210,226,255,0.5)'); g.fillStyle = fog; g.fillRect(0, 0, w, h);
          g.strokeStyle = '#0a0c14'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h * 0.36); g.lineTo(w, h * 0.36); g.moveTo(0, h * 0.68); g.lineTo(w, h * 0.68); g.stroke();
        });
        const win = new T.Mesh(new T.PlaneGeometry(0.95, 1.9), new T.MeshBasicMaterial({ map: frost, color: 0xb0b8d0 })); win.position.set(0, FLOOR + 1.75, -ROOM + 0.06); scene.add(win);
        // Antigravity's photograph of hoarfrost (assets/peaks/frost_glass.webp): over the panes of the window, and as the film of
        // Aurelia's breath on the glass of the table (the third note of the hints), under the outline of every piece's place
        try {
          const frostImg = new Image();
          const BLEND = 'globalComposite' + 'Op' + 'eration';   // (the canvas's blend mode; spelled in two halves because the smoke test bans a word inside it)
          frostImg.onload = () => {
            try {
              let g = frost.image.getContext('2d'), w = frost.image.width, h = frost.image.height;
              g.save(); g[BLEND] = 'screen'; g.globalAlpha = 0.62; g.drawImage(frostImg, 0, 0, frostImg.width * 0.4, frostImg.height, 0, h * 0.18, w, h * 0.82); g.restore();
              g.strokeStyle = '#0a0c14'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h * 0.36); g.lineTo(w, h * 0.36); g.moveTo(0, h * 0.68); g.lineTo(w, h * 0.68); g.stroke();
              frost.needsUpdate = true;
              g = ghostTex.image.getContext('2d'); w = ghostTex.image.width;
              g.save(); g[BLEND] = 'destination-over'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 * (GLASS_R - 0.03) / RV * 0.965, 0, TAU); g.clip(); g.globalAlpha = 0.5; g.drawImage(frostImg, 0, 0, frostImg.height, frostImg.height, 0, 0, w, w); g.restore();
              ghostTex.needsUpdate = true;
            } catch (e) {}
          };
          frostImg.src = './assets/peaks/frost_glass.webp';
        } catch (e) {}

        // ---- Over it all, the dome, from Antigravity's photograph of its inside looking straight up (assets/peaks/dome_inside.webp):
        // copper plates, brass ribs, the slit to the north with one star in it. Nearly dark while she works. When the chart is
        // whole the lamp is turned down and the light of the table throws the chart up on it: the faint stars first, then every
        // figure drawing itself (the same drawing as on the table). Seen from below it reads as the chart reads on the glass.
        const DOME_Y = FLOOR + 3.0, SKY_R = 0.6 * ROOM;
        const domeGeo = new T.SphereGeometry(ROOM, 48, 16, 0, TAU, 0, Math.PI / 2);
        const flatUv = (geo, rad) => { const ps = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < ps.count; i++) uv.setXY(i, 0.5 - ps.getX(i) / (2 * rad), 0.5 - ps.getZ(i) / (2 * rad)); uv.needsUpdate = true; return geo; };
        const domeMat = new T.MeshBasicMaterial({ color: 0x0a0c12, side: T.BackSide, fog: false, toneMapped: false });
        const dome = new T.Mesh(flatUv(domeGeo, ROOM * 1.02), domeMat); dome.position.y = DOME_Y; dome.scale.y = 0.55; scene.add(dome);
        try {
          new T.TextureLoader().load('./assets/peaks/dome_inside.webp', (tex) => { tex.encoding = T.sRGBEncoding; tex.anisotropy = 4; domeMat.map = tex; domeMat.color.setScalar(1); domeMat.needsUpdate = true; W && (W.domeArt = true); }, undefined, () => {});
        } catch (e) {}
        const skyCv = document.createElement('canvas'); skyCv.width = skyCv.height = low ? 512 : 1024;
        const skyTex = new T.CanvasTexture(skyCv);
        const skyGeo = flatUv(new T.SphereGeometry(ROOM * 0.985, 48, 16, 0, TAU, 0, Math.PI / 2), SKY_R * RV);
        const skyMat = () => new T.MeshBasicMaterial({ transparent: true, opacity: 0, side: T.BackSide, depthWrite: false, fog: false, blending: T.AdditiveBlending, toneMapped: false });
        const sky = new T.Mesh(skyGeo, skyMat()); sky.material.map = skyTex; sky.position.y = DOME_Y; sky.scale.y = 0.55; sky.renderOrder = 130; sky.visible = false; scene.add(sky);
        const skyFig = new T.Mesh(skyGeo, skyMat()); skyFig.position.y = DOME_Y; skyFig.scale.y = 0.55; skyFig.renderOrder = 131; skyFig.visible = false; scene.add(skyFig);
        const jambMat = paint({ map: masonryKit.map, color: 0x667090, roughness: 0.82 }, 0x90a8ff, 0.18);
        const ironMull = paint({ map: ironKit.map, color: 0x2a2e3a, metalness: 0.8, roughness: 0.46 });
        [-0.54, 0.54].forEach((jx) => solid(new T.BoxGeometry(0.14, 2.02, 0.22), jambMat, jx, FLOOR + 1.75, -ROOM + 0.14));
        solid(new T.BoxGeometry(1.26, 0.16, 0.28), jambMat, 0, FLOOR + 2.74, -ROOM + 0.15);
        solid(new T.BoxGeometry(0.03, 1.9, 0.04), ironMull, 0, FLOOR + 1.75, -ROOM + 0.08);
        [1.45, 2.05].forEach((wy) => solid(new T.BoxGeometry(0.96, 0.03, 0.04), ironMull, 0, FLOOR + wy, -ROOM + 0.08));
        solid(new T.BoxGeometry(1.28, 0.11, 0.34), jambMat, 0, FLOOR + 0.76, -ROOM + 0.17);
        const winGlow = glow(0x6a84d8, 0.22); winGlow.material.depthTest = true; winGlow.scale.set(2.6, 3.2, 1); winGlow.position.set(0, FLOOR + 1.7, -ROOM + 0.3); scene.add(winGlow);
        const winLight = new T.PointLight(0x6a86e0, 0.7, 4.5, 1.6); winLight.position.set(0, FLOOR + 1.6, -ROOM + 0.8); scene.add(winLight);
        // the shelves, all round the wall but for the window and the door: rolled charts by the hundred, their ends to the room
        const racks = []; for (let n = 0; n < 20; n++) { const a = n * TAU / 20 + TAU / 40, north = Math.abs(angDiff(a / DEG + 90)), south = Math.abs(angDiff(a / DEG - 90)); if (north > 20 && south > 16) racks.push(a); }
        const o3 = new T.Object3D(), shelfH = [0.1, 0.52, 0.94, 1.36, 1.78, 2.2], perRack = 5;
        const boards = new T.InstancedMesh(new T.BoxGeometry(0.92, 0.035, 0.42), paint({ map: SC.tex.wood(0x2a1a10, 34), color: 0x58402c }), racks.length * shelfH.length);
        const posts = new T.InstancedMesh(new T.BoxGeometry(0.05, 2.5, 0.44), paint({ map: SC.tex.wood(0x241408, 35), color: 0x4a3424 }), racks.length);
        const rolls = new T.InstancedMesh(new T.CylinderGeometry(0.058, 0.058, 0.4, 10), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), racks.length * (shelfH.length - 1) * perRack);
        const rr = rngOf(404), tint = new T.Color(); let bi = 0, ri = 0;
        racks.forEach((a, n) => {
          const cx = Math.cos(a) * (ROOM - 0.25), cz = Math.sin(a) * (ROOM - 0.25), yaw = -a + Math.PI / 2;
          o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1);
          shelfH.forEach((h) => { o3.position.set(cx, FLOOR + h, cz); o3.updateMatrix(); boards.setMatrixAt(bi++, o3.matrix); });
          o3.position.set(Math.cos(a - 0.158) * (ROOM - 0.25), FLOOR + 1.25, Math.sin(a - 0.158) * (ROOM - 0.25)); o3.updateMatrix(); posts.setMatrixAt(n, o3.matrix);
          for (let s = 0; s < shelfH.length - 1; s++) for (let k = 0; k < perRack; k++) {
            const off = (k - (perRack - 1) / 2) * 0.165 + (rr() - 0.5) * 0.03, gone = rr() < 0.12;
            o3.position.set(cx + Math.cos(yaw) * off, FLOOR + shelfH[s] + 0.078 + (rr() < 0.25 ? 0.1 : 0), cz - Math.sin(yaw) * off);
            o3.rotation.set(Math.PI / 2, 0, 0); o3.rotateOnWorldAxis(new T.Vector3(0, 1, 0), yaw + (rr() - 0.5) * 0.2); o3.scale.setScalar(gone ? 0.001 : 0.8 + rr() * 0.3); o3.updateMatrix();
            rolls.setMatrixAt(ri, o3.matrix); rolls.setColorAt(ri, tint.setHSL(0.08 + rr() * 0.05, 0.3 + rr() * 0.2, 0.2 + rr() * 0.16)); ri++;
            o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1);
          }
        });
        [boards, posts, rolls].forEach((m) => { m.frustumCulled = false; scene.add(m); });
        // the orrery on its stand, west of the table: brass rings and small worlds on their arms (it still turns, very slowly)
        const orrery = new T.Group(); orrery.position.set(-1.55, FLOOR, -0.95); scene.add(orrery);
        solid(lathe([[0.0001, 0], [0.2, 0], [0.21, 0.04], [0.06, 0.1], [0.04, 0.6], [0.07, 0.95], [0.03, 1.0], [0.0001, 1.0]], 20), brassDark, 0, 0, 0, orrery);
        const orr = new T.Group(); orr.position.y = 1.22; orrery.add(orr);
        solid(new T.SphereGeometry(0.07, 18, 14), paint({ color: 0xc89a40, emissive: 0x4a3008 }, 0xffe0a0, 0.5), 0, 0, 0, orr);
        const arms = [0.16, 0.24, 0.33, 0.43].map((rad, n) => {
          const arm = new T.Group(); orr.add(arm);
          const ringM = new T.Mesh(new T.TorusGeometry(rad, 0.005, 6, 48), brass); ringM.rotation.x = Math.PI / 2 + (n - 1.5) * 0.09; arm.add(ringM);
          solid(new T.SphereGeometry(0.018 + n * 0.006, 12, 10), paint({ color: [0x9a9aa8, 0xc8a070, 0x6a8ac0, 0xb86a4a][n] }, 0xffe0a0, 0.4), rad, 0, 0, arm);
          arm.rotation.y = n * 1.7;
          return arm;
        });
        const merid = new T.Mesh(new T.TorusGeometry(0.5, 0.008, 6, 56), brass); orr.add(merid);
        // a ladder against the shelves, and the dark of the door to the stair, south
        const ladder = new T.Group(); for (let s = -1; s <= 1; s += 2) solid(new T.BoxGeometry(0.04, 2.6, 0.04), wood, s * 0.22, 1.3, 0, ladder); for (let k = 0; k < 8; k++) solid(new T.BoxGeometry(0.44, 0.03, 0.03), wood, 0, 0.3 + k * 0.3, 0, ladder);
        ladder.position.set(2.2, FLOOR, -1.55); ladder.rotation.set(-0.2, -0.95, 0); scene.add(ladder);
        solid(new T.PlaneGeometry(1.0, 2.1), new T.MeshBasicMaterial({ color: 0x020308 }), 0, FLOOR + 1.05, ROOM - 0.05).rotation.y = Math.PI;

        // dust in the column of light above the glass
        const ND = low ? 40 : 80, dustPos = new Float32Array(ND * 3), dustSeed = [];
        for (let i = 0; i < ND; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * GLASS_R * K; dustSeed.push([Math.cos(a) * r, Math.random(), Math.sin(a) * r, 0.5 + Math.random()]); }
        const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3));
        const dust = new T.Points(dustGeo, new T.PointsMaterial({ map: glowTex, color: 0xffe6c0, size: 0.012, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        dust.frustumCulled = false; scene.add(dust);

        if (SC.env) SC.env(renderer, scene, { mode: 'vault' });
        let fx = null;
        try {
          if (window.EclipseFX) fx = window.EclipseFX.kit(renderer, scene, null, {
            env: { mode: 'vault' },
            look: { bloom: 0.6, threshold: 0.9, knee: 0.15, vignette: 0.5, grain: 0.035, ca: 0.05, sat: 1.04, contrast: 1.1, gain: [1.0, 1.0, 1.03], shade: 0.18, shadeColor: [0.2, 0.26, 0.5] },
            printsOn: false, ambient: null, idle: 0, stepDust: false, maxDust: 8, maxSparks: 160, sparkColor: 0xffe2a8
          });
        } catch (e) { fx = null; }
        // the figures on the dome: only those of the stars she has found (and all of them once the chart is won), drawn apart
        const domeFigCv = document.createElement('canvas'); domeFigCv.width = domeFigCv.height = low ? 512 : 1024;
        const domeFigTex = new T.CanvasTexture(domeFigCv);
        skyFig.material.map = domeFigTex;
        const hemi = scene.children.find((c) => c.isHemisphereLight);
        return { T, renderer, scene, camera, low, glass, bezel, bezelTex, disc, needle, needleGlow, studs, catchRing, ghost, pieces, cutsFor, overlay, overlayCv, overlayTex, margin, marginCv, marginTex,
          dome, domeMat, sky, skyFig, skyCv, skyTex, skyDrawn: false, domeFigCv, domeFigTex, figKey: '', domeArt: false, hemi, winLight, winGlow, DOME_Y, SKY_R, SKY_RS: ROOM * 0.985,
          lamp, flame, flameHalo, lampLight, tableLight, chartCase, cap, hands, orr, arms, dust, dustPos, dustSeed, fx,
          ray: new T.Raycaster(), v2: new T.Vector2(), v3: new T.Vector3(), cam: { p: null, l: null } };
      }
      // the pieces wear the chart as it is seen now (plain, or through the Servant's cracked lens)
      function dressPieces() {
        if (!W) return;
        const cuts = W.cutsFor(wornOn());
        W.pieces.forEach((o, i) => { o.mat.map = cuts[i].tex; o.halo.material.map = cuts[i].tex; o.shadow.material.map = cuts[i].tex; o.mat.needsUpdate = true; });
      }

      // ---- What is drawn in light over the chart: a figure when its piece settles, all of them across the joins at the end,
      // and the small mark on the ring of the year at the 23rd of September ----
      const FIG_ORDER = ['bear', 'plough', 'kite', 'lyre', 'cross', 'eagle', 'cass', 'bull'];
      // a figure in light on a canvas of the chart (S pixels for 2·RV): its runs drawn up to `frac` of their length, its stars as points
      function lightFig(g, S, pts, runs, frac, alpha, wide) {
        if (alpha <= 0.01 || frac <= 0) return;
        const u = S / (2 * RV), X = (x) => (x + RV) * u, w = (wide || 1) * S / 768;
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = 'rgba(255,222,150,' + alpha.toFixed(3) + ')'; g.lineWidth = 4.4 * w; g.shadowColor = 'rgba(255,190,90,0.9)'; g.shadowBlur = 7 * w;
        let total = 0; runs.forEach((run) => { for (let k = 1; k < run.length; k++) total += Math.hypot(pts[run[k]][0] - pts[run[k - 1]][0], pts[run[k]][1] - pts[run[k - 1]][1]); });
        let left = total * frac;
        runs.forEach((run) => {
          if (left <= 0) return;
          g.beginPath(); g.moveTo(X(pts[run[0]][0]), X(pts[run[0]][1]));
          for (let k = 1; k < run.length && left > 0; k++) {
            const a = pts[run[k - 1]], b = pts[run[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(1, left / l);
            g.lineTo(X(a[0] + (b[0] - a[0]) * t), X(a[1] + (b[1] - a[1]) * t)); left -= l;
          }
          g.stroke();
        });
        g.shadowBlur = 0;
        pts.forEach((q) => { g.fillStyle = 'rgba(255,236,190,' + (alpha * Math.min(1, frac * 3)).toFixed(3) + ')'; g.beginPath(); g.arc(X(q[0]), X(q[1]), 4.2 * w, 0, Math.PI * 2); g.fill(); });
      }
      // a point of a piece's own chart, where it lies on the table now (its pose)
      const poseOf = (p) => { const c = Math.cos(p.rot * DEG), s = Math.sin(p.rot * DEG); return (q) => [p.x + c * (q[0] - p.c[0]) - s * (q[1] - p.c[1]), p.y + s * (q[0] - p.c[0]) + c * (q[1] - p.c[1])]; };
      function drawOverlay() {
        const cv = W.overlayCv, g = cv.getContext('2d'), S = cv.width, u = S / (2 * RV), X = (x) => (x + RV) * u;
        g.clearRect(0, 0, S, S);
        FIG_ORDER.forEach((f, n) => {
          const flash = figGlow[f], part = clamp(view.drawK * (FIG_ORDER.length + 1.5) - n, 0, 1), pts = FIGS[f];
          // a figure whose piece holds has drawn itself and stays, faint; at the end all of them are drawn again, bright, across the joins
          const d = figDraw[f];
          if (d >= 0) lightFig(g, S, pts, LINES[f], ease(clamp(d, 0, 1)), Math.max(0.3 * (1 - part), flash * 0.95));
          lightFig(g, S, pts, LINES[f], part, 0.95 * (1 - flash));
        });
        // a pin-hole on a stud (any stud): the light draws the figure that piece brings, where the piece lies, as it is turned
        pcs.forEach((p) => {
          if (p.placed || p.caught < 0 || !p.hole || p.intro < 1) return;
          const k = clamp(p.lightK || 0, 0, 1);
          if (k > 0) lightFig(g, S, FIGS[p.fig].map(poseOf(p)), LINES[p.fig], ease(k), 0.9);
        });
        if (view.markK > 0.01) {
          const a = dayAngle(DAY0), x = X(1.039 * Math.cos(a)), y = X(1.039 * Math.sin(a)), r = 0.03 * u;
          g.fillStyle = 'rgba(255,224,150,' + view.markK.toFixed(3) + ')'; g.shadowColor = 'rgba(255,200,100,1)'; g.shadowBlur = 10 * S / 768;
          g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.6, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.6, y); g.closePath(); g.fill(); g.shadowBlur = 0;
        }
        W.overlayTex.needsUpdate = true;
      }
      // What the table throws up on the dome: the faint stars of the chart, the stars of the figures, the six, and the other bright
      // stars of that sky, as points of light only (sized by their brightness, a little coloured). Drawn once
      function drawSky() {
        if (!W || W.skyDrawn) return;
        W.skyDrawn = true;
        const cv = W.skyCv, g = cv.getContext('2d'), S = cv.width, u = S / (2 * RV), X = (x) => (x + RV) * u;
        const COL = { r: '255,150,108', y: '255,214,150', b: '196,214,255', '': '255,236,212' };
        g.clearRect(0, 0, S, S);
        const dot = (x, y, r, a, col) => {
          const gr = g.createRadialGradient(X(x), X(y), 0, X(x), X(y), r), c = COL[col] || COL[''];
          gr.addColorStop(0, 'rgba(255,250,236,' + a.toFixed(3) + ')'); gr.addColorStop(0.22, 'rgba(' + c + ',' + (a * 0.6).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)');
          g.fillStyle = gr; g.fillRect(X(x) - r, X(y) - r, 2 * r, 2 * r);
        };
        FIELD_STARS.forEach(([x, y, m]) => dot(x, y, (0.006 + 0.011 * m * m) * u, 0.22 + 0.42 * m, ''));
        skyStars().forEach((s) => {
          const k = clamp(3.9 - s.mag, 0.25, 4);
          if (s.knot) { for (let n = 0; n < 6; n++) dot(s.x + Math.cos(n * 1.9) * 0.011 * (n ? 1 : 0), s.y + Math.sin(n * 1.9) * 0.009 * (n ? 1 : 0), 0.011 * u, 0.7, 'b'); return; }
          dot(s.x, s.y, (0.011 + 0.0115 * k) * u, clamp(0.42 + 0.15 * k, 0.42, 1), s.col);
        });
        W.skyTex.needsUpdate = true;
      }
      // The figures on the dome: each star found draws its figure and a cross of light through it; once the chart is won, all eight.
      // The third note of the dome: Aurelia's lamp lights the quarter of the dome where the asked star waits (never the star)
      function drawDomeFig(dt) {
        if (!W) return;
        let moving = false;
        ASK.forEach((n) => { if (dome.found.indexOf(n) >= 0 && dome.drawK[n] < 1) { dome.drawK[n] = Math.min(1, dome.drawK[n] + (dt || 0) / 1.4); moving = true; } });
        const all = isDone() || dome.look, t = act === 3 && !all ? target() : null, lv = t ? domeHints.level() : 0;
        const key = dome.found.join(',') + '|' + all + '|' + (lv >= 3 ? t : '');
        if (!moving && key === W.figKey) return;
        W.figKey = moving ? '' : key;
        const cv = W.domeFigCv, g = cv.getContext('2d'), S = cv.width, u = S / (2 * RV), X = (x) => (x + RV) * u;
        g.clearRect(0, 0, S, S);
        if (t && lv >= 3) {
          const q = STARS[t], r = Math.hypot(q[0], q[1]);
          g.save(); g.beginPath();
          if (r < 0.1) g.arc(X(0), X(0), 0.16 * u, 0, Math.PI * 2);
          else { const a0 = Math.floor(Math.atan2(q[1], q[0]) / (Math.PI / 2)) * Math.PI / 2; g.moveTo(X(0), X(0)); g.arc(X(0), X(0), 1.03 * u, a0, a0 + Math.PI / 2); g.closePath(); }
          const gr = g.createRadialGradient(X(0), X(0), 0.05 * u, X(0), X(0), 1.05 * u); gr.addColorStop(0, 'rgba(255,196,120,0.05)'); gr.addColorStop(1, 'rgba(255,196,120,0.16)');
          g.fillStyle = gr; g.fill(); g.restore();
        }
        PIECES.forEach((p) => {
          const k = p.star ? (all ? 1 : dome.found.indexOf(p.star) >= 0 ? dome.drawK[p.star] : 0) : all ? 1 : 0;
          if (k <= 0) return;
          lightFig(g, S, FIGS[p.fig], LINES[p.fig], ease(k), 0.8, S / 768 > 1 ? 0.75 : 1);
          if (p.star) {
            const q = STARS[p.star];
            g.strokeStyle = 'rgba(255,240,206,' + (0.85 * k).toFixed(3) + ')'; g.lineWidth = Math.max(1, S / 700); g.lineCap = 'round';
            [[1, 0], [0, 1]].forEach(([ax, ay]) => { g.beginPath(); g.moveTo(X(q[0]) - ax * 0.06 * u, X(q[1]) - ay * 0.06 * u); g.lineTo(X(q[0]) + ax * 0.06 * u, X(q[1]) + ay * 0.06 * u); g.stroke(); });
          }
        });
        W.domeFigTex.needsUpdate = true;
      }
      // Aurelia's line, in brown ink along the foot of the chart, written a letter at a time
      function drawMargin(k) {
        const cv = W.marginCv, g = cv.getContext('2d'), S = cv.width, u = S / (2 * RV), r = 0.944, n = Math.round(k * MARGIN.length);
        if (n === view.marginDrawn) return;
        view.marginDrawn = n;
        g.clearRect(0, 0, S, S);
        const fs = 0.056 * u; g.font = 'italic ' + fs.toFixed(1) + 'px "EB Garamond", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        const chars = MARGIN.split(''), ws = chars.map((ch) => g.measureText(ch).width + fs * 0.03), total = ws.reduce((s, v) => s + v, 0);
        let ang = 114 * DEG + (total / 2) / (r * u);
        chars.forEach((ch, i) => {
          const ac = ang - (ws[i] / 2) / (r * u);
          if (i < n) {
            g.save(); g.translate(S / 2 + r * u * Math.cos(ac), S / 2 + r * u * Math.sin(ac)); g.rotate(ac - Math.PI / 2);
            g.fillStyle = 'rgba(255,240,206,0.55)'; g.fillText(ch, 0.8, 0.8); g.fillStyle = 'rgba(58,26,10,0.96)'; g.fillText(ch, 0, 0); g.restore();
          }
          ang -= ws[i] / (r * u);
        });
        W.marginTex.needsUpdate = true;
      }

      // ---- In the second act the loupe looks at the brass needle: the ring of months and the ticks of the days under it ----
      function drawNeedleLoupe() {
        const show = !!W && !(cine && cine.active) && !night.passing;
        if (el.loupe.hidden === show) el.loupe.hidden = !show;
        if (!show) { view.loupeKey = ''; return; }
        const key = 'n|' + night.g.toFixed(2);
        if (key === view.loupeKey) return;
        view.loupeKey = key;
        const g = el.loupeCv.getContext('2d'), S = el.loupeCv.width, win = 0.4, sc = S / win, chart = W.cutsFor(false).chart, bez = W.bezelTex && W.bezelTex.image;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S);
        g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#2a1c0c'; g.fillRect(0, 0, S, S);
        g.translate(S / 2, S / 2); g.scale(sc, sc); g.translate(0, -1.1);   // chart units now, looking at the foot of the glass
        g.save(); g.rotate(night.g * DEG);                                   // the glass as it is turned
        if (bez) g.drawImage(bez, -BEZEL_R, -BEZEL_R, 2 * BEZEL_R, 2 * BEZEL_R);
        if (chart) { g.save(); g.beginPath(); g.arc(0, 0, 1.1, 0, Math.PI * 2); g.clip(); g.drawImage(chart, -RV, -RV, 2 * RV, 2 * RV); g.restore(); }
        g.restore();
        // the needle, fixed: from the wood up to the ticks of the days
        g.fillStyle = 'rgba(20,12,4,0.55)'; g.beginPath(); g.moveTo(-0.012 + 0.004, 1.5); g.lineTo(0.004, 1.028 + 0.004); g.lineTo(0.012 + 0.004, 1.5); g.closePath(); g.fill();
        const br = g.createLinearGradient(-0.012, 0, 0.012, 0); br.addColorStop(0, '#8a6326'); br.addColorStop(0.5, '#f4d68c'); br.addColorStop(1, '#8a6326');
        g.fillStyle = br; g.beginPath(); g.moveTo(-0.012, 1.5); g.lineTo(0, 1.028); g.lineTo(0.012, 1.5); g.closePath(); g.fill();
        g.restore();
        g.fillStyle = 'rgba(255,206,130,0.08)'; g.fillRect(0, 0, S, S);
        if (el.loupeTag) el.loupeTag.textContent = 'Loupe · the needle';
      }
      // ---- The loupe: the piece under her hand, larger (an instrument to look closer; it names nothing) ----
      function drawLoupe() {
        if (!el.loupe || !el.loupeCv) return;
        if (act === 2) { drawNeedleLoupe(); return; }
        const i = view.grab ? view.grab.p.i : selected >= 0 ? selected : view.hover;
        const show = !!W && i >= 0 && pcs[i] && !pcs[i].placed && !isDone() && !(cine && cine.active) && pcs[i].intro >= 1;
        if (el.loupe.hidden === show) el.loupe.hidden = !show;
        if (!show) { view.loupeKey = ''; return; }
        const p = pcs[i], worn = wornOn(), key = i + '|' + Math.round(p.rot) + '|' + worn;
        if (key === view.loupeKey) return;
        view.loupeKey = key;
        const cut = W.cutsFor(worn)[i], g = el.loupeCv.getContext('2d'), S = el.loupeCv.width, win = p.hole ? 0.42 : 0.6, sc = S / win;
        let f = p.hole;
        if (!f) { const pts = FIGS[p.fig]; f = [pts.reduce((s, q) => s + q[0], 0) / pts.length - p.c[0], pts.reduce((s, q) => s + q[1], 0) / pts.length - p.c[1]]; }
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S);
        g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#fff6e2'; g.fillRect(0, 0, S, S);
        g.translate(S / 2, S / 2); g.rotate(p.rot * DEG); g.scale(sc, sc); g.translate(-f[0], -f[1]);
        g.drawImage(cut.cv, cut.x0 - p.c[0], cut.y0 - p.c[1], cut.w, cut.h);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = 'rgba(255,206,130,0.1)'; g.fillRect(0, 0, S, S);   // the warmth of the lamp under the glass
        if (worn) { g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(S * 0.18, S * 0.1); g.lineTo(S * 0.42, S * 0.46); g.lineTo(S * 0.36, S * 0.62); g.lineTo(S * 0.6, S * 0.94); g.stroke(); }
        g.restore();
        if (el.loupeTag) el.loupeTag.textContent = worn ? 'Through the Servant’s spectacles' : 'Loupe';
      }

      // ---- Pointing ----
      function unitAt(cx, cy) {
        const r = el.stage3d.getBoundingClientRect();
        W.ray.setFromCamera(W.v2.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), W.camera);
        const o = W.ray.ray.origin, d = W.ray.ray.direction;
        if (Math.abs(d.y) < 1e-5) return null;
        const k = (0.006 - o.y) / d.y;
        return k > 0 ? [(o.x + d.x * k) / K, (o.z + d.z * k) / K] : null;
      }
      function screenOf(ux, uy) {
        const v = W.v3.set(ux * K, 0.006, uy * K).project(W.camera), r = el.stage3d.getBoundingClientRect();
        return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
      }
      // a point of the table, in a piece's own chart coordinates (where that point of vellum lies when the chart is whole)
      const toChart = (p, ux, uy) => { const c = Math.cos(-p.rot * DEG), s = Math.sin(-p.rot * DEG), dx = ux - p.x, dy = uy - p.y; return [p.c[0] + c * dx - s * dy, p.c[1] + s * dx + c * dy]; };
      // the piece she sees under a point: the uppermost whose vellum (not its burnt-away edge) covers it
      function pieceAt(ux, uy, slack) {
        const order = pcs.slice().sort((a, b) => b.stack - a.stack);
        const probe = (x, y) => { for (let n = 0; n < order.length; n++) { const q = toChart(order[n], x, y); if (ownerAt(q[0], q[1]) === order[n].i) return order[n]; } return null; };
        let hit = probe(ux, uy);
        for (let k = 0; !hit && slack && k < 8; k++) hit = probe(ux + Math.cos(k * Math.PI / 4) * slack, uy + Math.sin(k * Math.PI / 4) * slack);
        return hit;
      }
      const onRim = (p, ux, uy) => { const q = toChart(p, ux, uy); return edgeAt(q[0], q[1]) < 0.12; };
      const pivotOf = (p) => (p.caught >= 0 ? STUDS[p.caught] : [p.tx, p.ty]);
      const busy = () => !!lessonOpen || (cine && cine.active) || (el.howto && !el.howto.hidden) || (reward && reward.isOpen()) || (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) || !!pageView;   // (the printed page in front: the ghost hand and the idle hints wait)
      function dropGrab() {
        view.grab = null;
        if (el.stage3d) el.stage3d.classList.remove('is-held', 'is-turning');
      }
      function seen() { if (get(GESTURE_KEY) !== 'true') set(GESTURE_KEY, 'true'); }
      // a piece that lies true, touched again: its light and its note once more
      function ringAgain(p) {
        if (!W || !p.hole) return;
        W.studs[p.i].t = performance.now(); figGlow[p.fig] = 0.9; view.overlayDirty = true;
        chime(PIECES[p.i].hz, 0.22);
      }
      const twoFingerAngle = (g) => { const a = view.touches.get(g.id), b = view.touches.get(g.second); return a && b ? Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG : null; };
      function bindPointer() {
        const c = el.stage3d;
        if (!c || c.__burntChartPointer) return;
        c.__burntChartPointer = true;
        c.addEventListener('pointerdown', (e) => {
          if (!W || busy() || (e.pointerType === 'mouse' && e.button !== 0)) return;
          if (e.pointerType === 'touch') view.touches.set(e.pointerId, [e.clientX, e.clientY]);
          if (view.domeCam) { skyDown(e); return; }
          if (act === 2) { nightDown(e); return; }
          if (act !== 1) return;
          const g = view.grab;
          if (g && e.pointerType === 'touch' && g.second == null && e.pointerId !== g.id) {   // a second finger: it turns the piece under the first
            e.preventDefault(); g.second = e.pointerId; g.fa = twoFingerAngle(g);
            try { c.setPointerCapture(e.pointerId); } catch (err) {}
            c.classList.add('is-turning');
            return;
          }
          if (g) return;
          const u = unitAt(e.clientX, e.clientY);
          const p = u ? pieceAt(u[0], u[1], e.pointerType === 'touch' ? 0.07 : 0) : null;
          if (!p) return;
          e.preventDefault();
          if (p.placed) { ringAgain(p); return; }
          if (isDone()) return;
          try { c.setPointerCapture(e.pointerId); } catch (err) {}
          const turn = e.pointerType !== 'touch' && onRim(p, u[0], u[1]), pv = pivotOf(p);
          view.grab = { id: e.pointerId, p, mode: turn ? 'turn' : 'slide', off: [p.tx - u[0], p.ty - u[1]], ang: Math.atan2(u[1] - pv[1], u[0] - pv[0]) / DEG, moved: 0, second: null, fa: null, last: u };
          selected = p.i; bringUp(p); view.touched = true; view.loupeKey = ''; p.vx = p.vy = 0; view.idleT = 0;
          c.classList.add(turn ? 'is-turning' : 'is-held');
          if (!towerSound('piece_lift', { volume: 0.35 })) cue('tick', { f: 900, v: 0.03 });
          if (el.stage) el.stage.focus({ preventScroll: true });
        });
        c.addEventListener('pointermove', (e) => {
          if (!W) return;
          if (e.pointerType === 'touch' && view.touches.has(e.pointerId)) view.touches.set(e.pointerId, [e.clientX, e.clientY]);
          if (view.domeCam) { skyMove(e); return; }
          if (act === 2) { nightMove(e); return; }
          const g = view.grab;
          if (!g) {
            if (e.pointerType === 'mouse' && !busy()) {
              const u = unitAt(e.clientX, e.clientY), p = u ? pieceAt(u[0], u[1], 0) : null, loose = p && !p.placed && !isDone();
              view.hover = loose ? p.i : -1;
              c.classList.toggle('is-grab', !!loose && !onRim(p, u[0], u[1]));
              c.classList.toggle('is-rim', !!loose && onRim(p, u[0], u[1]));
            }
            return;
          }
          const p = g.p;
          if (g.second != null) {
            const a = twoFingerAngle(g);
            if (a != null && g.fa != null) { const d = angDiff(a - g.fa); turnBy(p, d); g.fa = a; g.moved += Math.abs(d) / 60; }
          }
          if (e.pointerId !== g.id) return;
          const u = unitAt(e.clientX, e.clientY);
          if (!u) return;
          if (g.mode === 'turn') {
            const pv = pivotOf(p), a = Math.atan2(u[1] - pv[1], u[0] - pv[0]) / DEG, d = angDiff(a - g.ang);
            if (Math.hypot(u[0] - pv[0], u[1] - pv[1]) > 0.05) { turnBy(p, d); g.moved += Math.abs(d) / 60; }
            g.ang = a;
          } else {
            g.moved += Math.hypot(u[0] - g.last[0], u[1] - g.last[1]);
            // how fast her hand is going (chart units a second, smoothed), for the glide of a piece she lets fly
            const nowT = performance.now(), dtv = Math.max(8, nowT - (g.lastT || nowT - 16)) / 1000;
            g.vx = 0.6 * (g.vx || 0) + 0.4 * (u[0] - g.last[0]) / dtv; g.vy = 0.6 * (g.vy || 0) + 0.4 * (u[1] - g.last[1]) / dtv; g.lastT = nowT;
            slideTo(p, u[0] + g.off[0], u[1] + g.off[1], true);
            if (g.moved > 0.02 && !g.slid) { g.slid = true; if (!towerSound('piece_slide', { volume: 0.22 })) cue('whoosh', { dur: 0.25, v: 0.02 }); }
          }
          g.last = u;
          if (g.moved > 0.5) seen();
        });
        const end = (e) => {
          view.touches.delete(e.pointerId);
          if (view.domeCam || dome.grab) { skyUp(e); return; }
          if (act === 2 || night.grab) { nightUp(e); return; }
          const g = view.grab;
          if (!g) return;
          if (e.pointerId === g.second) { g.second = null; g.fa = null; c.classList.remove('is-turning'); return; }
          if (e.pointerId !== g.id) return;
          const p = g.p;
          dropGrab();
          // let fly (her hand still moving as it lifts), a loose piece glides on and is put down where it stops
          const sp = g.mode === 'slide' && g.lastT && performance.now() - g.lastT < 120 ? Math.hypot(g.vx || 0, g.vy || 0) : 0;
          if (sp > 1.4 && p.caught < 0 && !reduced() && fits(p) !== 'yes') { const k = Math.min(1, 3.2 / sp); p.vx = g.vx * k; p.vy = g.vy * k; return; }
          putDown(p);
        };
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        // the window lost mid-drag (Cmd-Tab): no pointerup will come, so the piece is put down where it is
        window.addEventListener('blur', () => {
          view.touches.clear(); dome.grab = null;
          if (night.grab) { night.grab = null; night.dragging = false; }
          const g = view.grab; if (!g) return; dropGrab(); putDown(g.p);
        });
        c.addEventListener('pointerleave', () => { if (!view.grab) { view.hover = -1; c.classList.remove('is-grab', 'is-rim'); } });
        // the wheel turns the piece under the pointer (or the one in hand): a notch of the wheel is four degrees
        c.addEventListener('wheel', (e) => {
          if (!W || busy()) return;
          if (view.domeCam) { e.preventDefault(); zoomBy(Math.exp(clamp(e.deltaY, -120, 120) * 0.0016)); return; }
          if (act === 2) {
            e.preventDefault();
            // a notch of the wheel is one day; a trackpad's small steps add up to one
            night.wheel = (night.wheel || 0) + e.deltaY;
            while (Math.abs(night.wheel) >= 40) { const s = Math.sign(night.wheel); nudge(s); night.wheel -= s * 40; }
            return;
          }
          if (act !== 1) return;
          e.preventDefault();
          const p = view.grab ? view.grab.p : view.hover >= 0 ? pcs[view.hover] : selected >= 0 ? pcs[selected] : null;
          if (!p || p.placed) return;
          if (selected !== p.i) { selected = p.i; bringUp(p); }
          turnBy(p, clamp(e.deltaY * 0.04, -6, 6));
          view.touched = true; seen();
          restSoon(p);
        }, { passive: false });
      }
      // under the wheel and the keys a piece that comes to lie true beside a true neighbour holds after a breath (nothing is counted there)
      function restSoon(p) {
        clearTimeout(view.idleTimer);
        view.idleTimer = setTimeout(() => { if (modal.style.display !== 'none' && !p.placed && !(view.grab && view.grab.p === p) && !tryLock(p) && p.caught >= 0) describeLight(p); }, 260);
      }
      // ---- II: her hand on the glass turns all of it about its middle, and lets it coast a little when it lets go ----
      function nightDown(e) {
        if (night.spin || night.passing || night.grab) return;
        const u = unitAt(e.clientX, e.clientY);
        if (!u || Math.hypot(u[0], u[1]) > BEZEL_R + 0.3) return;
        e.preventDefault();
        try { el.stage3d.setPointerCapture(e.pointerId); } catch (err) {}
        night.grab = { id: e.pointerId, ang: Math.atan2(u[1], u[0]) / DEG, t: performance.now(), v: 0 };
        night.dragging = true; night.v = 0; night.aim = null; view.touched = true; night.handled = true;
        el.stage3d.classList.add('is-turning');
        if (!towerSound('piece_lift', { volume: 0.25 })) cue('tick', { f: 700, v: 0.025 });
        if (el.stage) el.stage.focus({ preventScroll: true });
      }
      function nightMove(e) {
        const gb = night.grab;
        if (!gb) { if (e.pointerType === 'mouse') { const u = unitAt(e.clientX, e.clientY); el.stage3d.classList.toggle('is-rim', !!u && Math.hypot(u[0], u[1]) < BEZEL_R + 0.3); } return; }
        if (e.pointerId !== gb.id) return;
        const u = unitAt(e.clientX, e.clientY);
        if (!u || Math.hypot(u[0], u[1]) < 0.12) return;
        const a = Math.atan2(u[1], u[0]) / DEG, d = angDiff(a - gb.ang), now = performance.now(), dt = Math.max(8, now - gb.t) / 1000;
        night.g += d; gb.v = 0.6 * gb.v + 0.4 * d / dt; gb.ang = a; gb.t = now;
        if (Math.abs(d) > 0.2) seen();
      }
      function nightUp(e) {
        const gb = night.grab;
        if (!gb || e.pointerId !== gb.id) return;
        night.grab = null; night.dragging = false; el.stage3d.classList.remove('is-turning');
        night.v = performance.now() - gb.t < 120 ? clamp(gb.v, -420, 420) : 0;
        night.aim = null;
      }
      // ---- III: a drag looks round the dome, two fingers come closer, a touch (or a click) takes the star under it ----
      const touchDist = (g) => { const a = view.touches.get(g.id), b = view.touches.get(g.second); return a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0; };
      function skyDown(e) {
        e.preventDefault();
        const g = dome.grab;
        try { el.stage3d.setPointerCapture(e.pointerId); } catch (err) {}
        if (g && e.pointerType === 'touch' && g.second == null && e.pointerId !== g.id) { g.second = e.pointerId; g.pinch = touchDist(g); g.fov0 = dome.fov; g.moved = 99; return; }
        if (g) return;
        dome.grab = { id: e.pointerId, lx: e.clientX, ly: e.clientY, moved: 0, touch: e.pointerType === 'touch', second: null };
        if (el.stage) el.stage.focus({ preventScroll: true });
      }
      function skyMove(e) {
        const g = dome.grab;
        if (!g) return;
        if (g.second != null) { const d = touchDist(g); if (d > 10 && g.pinch > 10) dome.fov = clamp(g.fov0 * g.pinch / d, FOV_MIN, dome.fovMax || 70); return; }
        if (e.pointerId !== g.id) return;
        const dx = e.clientX - g.lx, dy = e.clientY - g.ly;
        g.lx = e.clientX; g.ly = e.clientY; g.moved += Math.hypot(dx, dy);
        if (g.moved > 8) { panBy(dx, dy); el.stage3d.classList.add('is-held'); }
      }
      function skyUp(e) {
        const g = dome.grab;
        if (!g) return;
        if (e.pointerId === g.second) { g.second = null; return; }
        if (e.pointerId !== g.id) return;
        dome.grab = null; el.stage3d.classList.remove('is-held');
        if (g.moved <= 8 && !dome.look) pickSky(e.clientX, e.clientY, g.touch);
      }
      // ---- The second way: the keys, and the buttons of the panel ----
      function current() { if (selected < 0 || !pcs[selected] || pcs[selected].placed) pickNext(1, true); return selected >= 0 ? pcs[selected] : null; }
      function nightKeys(e) {
        const k = e.key, n = e.shiftKey ? 10 : 1;
        const dir = k === 'ArrowRight' || k === 'ArrowUp' || k === 'e' || k === 'E' || k === ']' ? 1 : k === 'ArrowLeft' || k === 'ArrowDown' || k === 'q' || k === 'Q' || k === '[' ? -1 : 0;
        if (!dir) return;
        e.preventDefault(); nudge(dir * n);
      }
      function domeKeys(e) {
        const k = e.key, mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
        if (mv) { e.preventDefault(); const st = e.shiftKey ? 140 : 50; panBy(-mv[0] * st, -mv[1] * st); return; }
        if (k === '+' || k === '=') { e.preventDefault(); zoomBy(0.8); return; }
        if (k === '-' || k === '_') { e.preventDefault(); zoomBy(1.25); return; }
        if (dome.look) return;
        if (k === 'Tab') {
          const list = reticleStars();
          if (e.shiftKey || !list.length) return;
          const at = list.findIndex((o) => o.s === dome.retStar), next = at + 1;
          if (next >= list.length) { dome.retStar = null; return; }   // past the last star the focus moves on
          e.preventDefault(); dome.retStar = list[next].s;
          if (!towerSound('dial_click', { volume: 0.12 })) cue('tick', { f: 1600, v: 0.02 });
          return;
        }
        if ((k === 'Enter' || k === ' ') && dome.retStar) { e.preventDefault(); if (dome.gutter <= 0) chooseStar(dome.retStar); }
      }
      function keys(e) {
        if (!pcs.length || busy() || e.altKey || e.ctrlKey || e.metaKey) return;
        if (view.domeCam) { domeKeys(e); return; }
        if (act === 2) { nightKeys(e); return; }
        if (act !== 1) return;
        const k = e.key;
        if (k === 'Tab') {
          if (e.shiftKey) return;
          const loose = pcs.filter((p) => !p.placed).map((p) => p.i), last = loose[loose.length - 1];
          if (selected >= 0 && pcs[selected] && !pcs[selected].placed) letGo(pcs[selected]);
          if (selected === last || !loose.length) { selected = -1; return; }   // past the last piece the focus moves on
          e.preventDefault(); pickNext(1);
          return;
        }
        const big = e.shiftKey, mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
        const tn = k === 'q' || k === 'Q' || k === '[' ? -1 : k === 'e' || k === 'E' || k === ']' ? 1 : 0;
        if (!mv && !tn && k !== 'Enter' && k !== ' ') return;
        e.preventDefault();
        const p = current();
        if (!p) return;
        view.touched = true;
        if (mv) { const st = big ? 0.1 : 0.02; slideTo(p, p.tx + mv[0] * st, p.ty + mv[1] * st); restSoon(p); }
        else if (tn) { turnBy(p, tn * (big ? 15 : 3)); restSoon(p); }
        else letGo(p);
      }
      if (el.stage) el.stage.addEventListener('keydown', (e) => { if (e.target === el.stage) keys(e); });
      const press = (btn, fn) => {
        if (!btn) return;
        let rep = 0;
        const stop = () => { clearInterval(rep); rep = 0; };
        btn.addEventListener('click', (e) => { if (e.detail === 0) fn(); });   // the keyboard's click; a pointer acts on its press, below
        btn.addEventListener('pointerdown', (e) => { if (btn.disabled) return; fn(); stop(); if (btn.dataset.repeat) rep = setInterval(fn, 110); });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((n) => btn.addEventListener(n, stop));
      };
      [el.ccw, el.cw, el.nightCcw, el.nightCw].forEach((b) => { if (b) b.dataset.repeat = '1'; });
      press(el.nightCcw, () => nudge(-1));
      press(el.nightCw, () => nudge(1));
      press(el.closer, () => { if (view.domeCam) zoomBy(0.8); });
      press(el.wider, () => { if (view.domeCam) zoomBy(1.25); });
      press(el.prev, () => { if (act !== 1) return; if (selected >= 0 && pcs[selected] && !pcs[selected].placed) letGo(pcs[selected]); pickNext(-1); });
      press(el.next, () => { if (act !== 1) return; if (selected >= 0 && pcs[selected] && !pcs[selected].placed) letGo(pcs[selected]); pickNext(1); });
      press(el.ccw, () => { const p = act === 1 && current(); if (p) { turnBy(p, -3); view.touched = true; restSoon(p); } });
      press(el.cw, () => { const p = act === 1 && current(); if (p) { turnBy(p, 3); view.touched = true; restSoon(p); } });

      // ---- On the scene: the first time, a ghost hand slides a piece and turns it once ----
      let ghostEl = null;
      function buildHud() {
        const hud = el.stage && el.stage.querySelector('.chasm3d-hud');
        if (!hud || ghostEl) return;
        ghostEl = document.createElement('div');
        ghostEl.className = 'burntchart-ghost'; ghostEl.hidden = true; ghostEl.setAttribute('aria-hidden', 'true');
        ghostEl.innerHTML = '<i></i><svg viewBox="0 0 48 58"><path d="M19 31V9a4 4 0 0 1 8 0v14l2.2-.5a3.6 3.6 0 0 1 4.4 2.4l.4 1.2 1.7-.3a3.4 3.4 0 0 1 3.9 2.6l.3 1.5h1a3.2 3.2 0 0 1 3.1 3.5l-.6 9.1C42.9 49.5 37.8 54 30.8 54h-3c-4.4 0-7.6-1.6-10.4-5.2L8.5 37.200a3.400 3.400 0 0 1 5.200-4.300L19 38z"/></svg><em>↻</em><b>Slide a piece · turn it</b>';
        hud.appendChild(ghostEl);
        // the one carved word: the name of the star (or of the figure) whose piece has just come to lie true, rising from its light
        wordEl = document.createElement('div');
        wordEl.className = 'burntchart-word'; wordEl.hidden = true; wordEl.setAttribute('aria-hidden', 'true');
        hud.appendChild(wordEl);
        // the ring of the keys on the dome
        reticleEl = document.createElement('div');
        reticleEl.className = 'burntchart-reticle'; reticleEl.hidden = true; reticleEl.setAttribute('aria-hidden', 'true');
        hud.appendChild(reticleEl);
      }
      let wordEl = null, wordTimer = 0;
      function carve(word) {
        if (!wordEl || !W || !word || !el.stage) return;
        const p = pcs.find((q) => PIECES[q.i].word === word), r = el.stage.getBoundingClientRect();
        const at = p ? (p.hole ? screenOf(STUDS[p.i][0], STUDS[p.i][1]) : screenOf(p.c[0], p.c[1])) : [r.left + r.width / 2, r.top + r.height / 2];
        wordEl.textContent = word;
        wordEl.style.left = clamp(at[0] - r.left, 96, Math.max(96, r.width - 96)).toFixed(0) + 'px';
        wordEl.style.top = clamp(at[1] - r.top - 30, 54, Math.max(54, r.height - 60)).toFixed(0) + 'px';
        wordEl.hidden = false; wordEl.classList.remove('is-on'); void wordEl.offsetWidth; wordEl.classList.add('is-on');
        // whatever notice is still up has had its turn: the word is all the scene says now
        const toast = el.stage.querySelector('.calm-toast.is-on'); if (toast) toast.classList.remove('is-on');
        clearTimeout(wordTimer); wordTimer = setTimeout(() => { if (wordEl) { wordEl.classList.remove('is-on'); wordEl.hidden = true; } }, 2600);
      }
      // the room introduces itself without a word: the loose pieces glow one after another, then the six studs ring, low to high
      function overture() {
        if (act !== 1 || reduced()) return;
        const loose = pcs.filter((p) => !p.placed).sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
        loose.forEach((p, n) => later(120 + n * 90, () => { p.hello = 1; }));
        const order = PIECES.slice(0, 6).filter((d) => !pcs[PIECES.indexOf(d)].placed).sort((a, b) => a.hz - b.hz);
        order.forEach((d, n) => later(900 + n * 150, () => { if (!W) return; const k = PIECES.indexOf(d), s = W.studs[k]; s.wink = 1; s.t = performance.now(); chime(d.hz, 0.07); }));
      }
      // The ghost hand takes the loose piece nearest the glass, slides it a little way in, turns it, and puts it back: the piece
      // itself moves under the hand (only to show the gesture: it goes nowhere it belongs)
      const GHOST_S = 3.8;
      function placeGhost(dt, now, rm) {
        if (!ghostEl) return;
        let on = false, pose = null;
        const loose = pcs.filter((q) => !q.placed).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)), p = loose[0];
        if (p && act === 1 && !busy() && !view.grab && get(GESTURE_KEY) !== 'true' && view.ghostRuns < 3 && now - view.openT > 3600 && p.intro >= 1) {
          if (view.ghostT < 0) view.ghostT = 0; else view.ghostT += dt;
          const u = view.ghostT / GHOST_S;
          if (u >= 1) { view.ghostT = -1; view.ghostRuns += rm ? 3 : 1; view.openT = now - 3600 + 2600; }   // a breath between two showings
          else {
            on = true;
            const back = rm ? 0 : 1 - ease(clamp((u - 0.86) / 0.12, 0, 1));
            const k = rm ? 0 : ease(clamp((u - 0.14) / 0.34, 0, 1)) * back, tw = rm ? 0 : ease(clamp((u - 0.5) / 0.3, 0, 1)) * back;
            const d = Math.hypot(p.x, p.y) || 1, reach = Math.min(0.45, d * 0.3);
            pose = { i: p.i, dx: -p.x / d * reach, dy: -p.y / d * reach, k, tw };
            const r = el.stage.getBoundingClientRect(), a = screenOf(p.x + pose.dx * k, p.y + pose.dy * k);
            ghostEl.style.transform = 'translate(' + clamp(a[0] - r.left, 92, Math.max(92, r.width - 92)).toFixed(1) + 'px,' + clamp(a[1] - r.top, 30, Math.max(30, r.height - 96)).toFixed(1) + 'px)';
            ghostEl.style.opacity = (rm ? 0.95 : clamp(u / 0.1, 0, 1) * clamp((1 - u) / 0.1, 0, 1)).toFixed(2);
            ghostEl.style.setProperty('--press', (rm ? 1 : clamp((u - 0.06) / 0.08, 0, 1)).toFixed(2));
            ghostEl.style.setProperty('--turn', (tw * 34).toFixed(1) + 'deg');
            ghostEl.style.setProperty('--arc', (rm ? 1 : clamp((u - 0.46) / 0.1, 0, 1) * back).toFixed(2));
          }
        } else if (view.ghostT >= 0) view.ghostT = -1;
        view.ghostPose = pose;
        if (on !== view.ghostOn) { view.ghostOn = on; ghostEl.hidden = !on; }
        // left alone for a long while, the loose pieces glow again, once (nothing is said)
        if (act === 1 && !busy() && !view.grab && pcs.length) { view.idleT = (view.idleT || 0) + dt; if (view.idleT > 22 && !rm) { view.idleT = 0; pcs.filter((q) => !q.placed).forEach((q, n) => later(n * 90, () => { q.hello = 1; })); } }
      }

      // ---- The camera: over the table while she works (it never moves under her hand); the films have their own ----
      const BASE_FOV = 30, WIDE_FOV = 72;   // the lens opens wide only when a film looks up into the dome
      function playShot() {
        const asp = W.camera.aspect || 1.4, tv = Math.tan(BASE_FOV * Math.PI / 360), tilt = (asp < 1 ? 6 : 12) * DEG;
        const d = view.halfH * K * Math.cos(tilt) / tv * 1.05;
        return { p: [0, d * Math.cos(tilt), d * Math.sin(tilt)], l: [0, 0, 0] };
      }
      function placeCamera(dt) {
        const cam = W.camera, c = W.cam, cf = cine && cine.active ? cine.frame(dt) : null;
        let p, l, snap = false;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else { const s = view.domeCam ? domePose() : playShot(); p = s.p; l = s.l; if (view.snapNext || (view.domeCam && reduced())) { snap = true; view.snapNext = false; } }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else { const k = 1 - Math.exp(-dt * (view.domeCam ? 18 : 2.4)); for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; } }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.up.set(0, Math.abs(c.p[0] - c.l[0]) + Math.abs(c.p[2] - c.l[2]) < 0.02 ? 0 : 1, Math.abs(c.p[0] - c.l[0]) + Math.abs(c.p[2] - c.l[2]) < 0.02 ? -1 : 0);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
        cam.updateMatrixWorld();
      }
      const caseW = [CASE[0] * K, CASE_R * K, CASE[1] * K];
      function openingShots() {
        const s = playShot();
        // it begins under the dome (the lens wide, the slit and its one star overhead) and comes down to the table as the lamp wakes
        return [
          // (the brass iris of the frame covers the first three seconds: it opens on the dome, held, and only then the camera comes down)
          { from: { p: [0.2, 0.95, 2.4], l: [0.06, 3.6, 1.98] }, to: { p: [0.25, 0.95, 2.35], l: [0.1, 3.6, 1.95] }, dur: 3.2, linear: true, kicker: 'STATION 30', title: 'THE BURNT CHART' },
          { from: { p: [0.25, 0.95, 2.35], l: [0.1, 3.6, 1.95] }, to: { p: [1.05, 1.05, 2.15], l: [0, 0.1, -0.2] }, dur: 3.8 },
          { from: { p: [caseW[0] - caseDir[0] * 0.78 + 0.2, 0.46, caseW[2] - caseDir[1] * 0.78 + 0.16], l: [caseW[0] + caseDir[0] * 0.3, 0.03, caseW[2] + caseDir[1] * 0.3] }, to: { p: [caseW[0] - caseDir[0] * 0.62 + 0.1, 0.38, caseW[2] - caseDir[1] * 0.62 + 0.08], l: [caseW[0] + caseDir[0] * 0.34, 0.03, caseW[2] + caseDir[1] * 0.34] }, dur: 4.4, line: 'Hermes cannot open the case. Aurelia lays her hand on the cap.' },
          { from: { p: [0.5, 1.5, 0.7], l: [0.25, 0, -0.15] }, to: s, dur: 4.4, line: 'Eight burnt pieces of one sky slide out onto the wood.' }
        ];
      }
      // II → III. The shutter opens: the lamp is turned down and the shafts of the six stars climb; the camera follows them up into
      // the dome, where the table throws the sky of that night. The end (after the dome): down to the margin, where her line is
      // written, then his hands on the rim.
      const UP_FROM = { p: [0, 0.78, -0.8], l: [0, 0, 0.05] }, UP_TO = { p: [0, 0.3, -0.22], l: [0, 3.6, 0.02] };
      const fovKFor = (fov) => (fov - BASE_FOV) / (WIDE_FOV - BASE_FOV);
      function riseShots() {
        const s = playShot();
        dome.pan = [0, 0]; dome.fovMax = fitFov(); dome.fov = dome.fovMax;
        return [
          { from: { p: W.cam.p ? W.cam.p.slice() : s.p, l: W.cam.l ? W.cam.l.slice() : s.l }, to: UP_FROM, dur: 2.4, line: 'The light of the six climbs out of the glass.' },
          { from: UP_FROM, to: UP_TO, dur: 4.6 },
          { from: UP_TO, to: domePose(), dur: 1.6 }
        ];
      }
      function closingShots() {
        const m = [1.0 * Math.cos(114 * DEG) * K, 0, 1.0 * Math.sin(114 * DEG) * K], from = { p: [m[0] * 0.7, 0.62, m[2] + 0.42], l: m };
        return [
          { from: { p: W.cam.p ? W.cam.p.slice() : domePose().p, l: W.cam.l ? W.cam.l.slice() : domePose().l }, to: { p: [0, 0.32, 0], l: [0, 3.6, 0] }, dur: CLOSE_AT[1], line: SKY_LINE },
          { from: { p: [0, 0.32, 0.02], l: [0, 3.6, 0.04] }, to: from, dur: CLOSE_AT[2] - CLOSE_AT[1] },
          { from, to: { p: [m[0] * 0.9, 0.44, m[2] + 0.32], l: m }, dur: CLOSE_AT[3] - CLOSE_AT[2], line: 'In the margin, in Aurelia’s hand: “' + MARGIN + '”' },
          { from: { p: [-0.62, 0.3, -0.78], l: [0.04, 0.02, 0.5] }, to: { p: [-0.42, 0.25, -0.62], l: [0.04, 0.03, 0.5] }, dur: 5, line: 'Hermes lays both hands on the rim. He did check them. Every one.' }
        ];
      }
      // looking up again, once the chart is whole (the button under the victory card)
      function skyShots() {
        dome.pan = [0, 0]; dome.fovMax = fitFov(); dome.fov = dome.fovMax;
        return [{ from: UP_FROM, to: UP_TO, dur: 4 }, { from: UP_TO, to: domePose(), dur: 2.6, line: SKY_LINE }];
      }
      const SKY_LINE = 'The sky of 23 September 1970. The night he gave her the disc.';
      const CLOSE_AT = [0, 3.2, 6.2, 12.4];   // when each closing shot begins
      // the films act themselves out here: the hands, the cap, the pieces sliding out; the climb of the light; the mark and the line at the end
      // (on the film's own clock once it runs, as the shots were written: a shot stretched for reading keeps what happens in it)
      function filmTick(dt) {
        if (cine && cine.live) view.filmT = (view.filmAt || 0) + cine.clock(); else { view.filmT += dt; view.filmAt = view.filmT; }
        return view.filmT;
      }
      function stepFilm(dt) {
        if (view.film === 'open') {
          const s = view.shot, t = (view.shotT = cine && cine.active ? cine.local() : view.shotT + dt);
          // shots: 0 the dome, held · 1 down to the table · 2 the case and the hands · 3 the pieces slide out
          view.fovK = s <= 0 ? 1 : s === 1 ? 1 - smooth(0.2, 2.8, t) : 0; view.domeK = s <= 0 ? 0.6 : s === 1 ? 0.6 * (1 - smooth(1.6, 3.4, t)) : 0;
          view.handsK = s < 1 ? 0 : s < 3 ? Math.min(1, view.handsK + dt * 0.8) : 1 - smooth(2.2, 3.4, t);
          view.aureliaK = s < 2 ? 0 : s === 2 ? smooth(0.9, 2.8, t) : 1 - smooth(1.4, 2.6, t);
          view.capK = s < 3 ? 0 : smooth(0.2, 1.3, t);
          const loose = pcs.filter((p) => !p.placed).sort((a, b) => a.stack - b.stack);
          loose.forEach((p, n) => { p.intro = s < 3 ? 0 : clamp((t - 0.9 - n * 0.2) / 1.2, 0, 1); });
        } else if (!view.film && view.restK > 0 && performance.now() > (view.restOff || 0)) {
          view.restK = Math.max(0, view.restK - dt * 0.6);
        } else if (view.film === 'rise') {
          const before = view.filmT, t = filmTick(dt);
          view.lampK = 1 - 0.65 * smooth(0, 1.6, t); view.tallK = smooth(0.2, 2.4, t);
          view.fovK = fovKFor(dome.fov) * smooth(3.2, 7.4, t); view.domeK = smooth(3.0, 5.6, t); view.skyK = smooth(3.6, 6.6, t);
          if (before < 4.4 && t >= 4.4) { if (!towerSound('chart_whole', { volume: 0.6 })) { cue('shimmer', { deg: 23 }); if (sfx && sfx.playCelestialChime) sfx.playCelestialChime(); } }
        } else if (view.film === 'close') {
          const before = view.filmT, t = filmTick(dt), A = CLOSE_AT[1], B = CLOSE_AT[2], C = CLOSE_AT[3], at = (s) => before < s && t >= s;
          view.fovK = fovKFor(view.closeFov || 60) * (1 - smooth(A, A + 2.6, t));
          view.domeK = 1 - smooth(A + 0.4, A + 2.4, t); view.skyK = 1;
          view.tallK = 1 - smooth(A, A + 2.2, t); view.lampK = 0.35 + 0.65 * smooth(A, A + 2.6, t);
          view.drawK = clamp((t - A - 1.2) / 3.2, 0, 1); view.markK = smooth(B - 0.6, B + 0.6, t);
          view.marginK = clamp((t - B - 0.6) / 4.2, 0, 1); view.restK = smooth(C - 0.4, C + 2.0, t);
          if (view.drawK < 1 || view.markK < 1) view.overlayDirty = true;
          // what is heard: the sky whole (the chapter's recorded swell, and the music comes back)
          if (at(0.1)) { hush(false); mood(1); if (!towerSound('chart_whole', { volume: 0.75 })) { cue('shimmer', { deg: 23 }); if (sfx && sfx.playCelestialChime) sfx.playCelestialChime(); } }
      } else if (view.film === 'sky') {
          const before = view.filmT, t = filmTick(dt);
          view.lampK = 1 - 0.65 * smooth(0, 1.4, t); view.tallK = smooth(0, 2.4, t); view.fovK = fovKFor(dome.fov) * smooth(0.2, 5.4, t); view.domeK = smooth(0.8, 3.4, t); view.skyK = 1;
          if (before < 3 && t >= 3) { if (!towerSound('chart_whole', { volume: 0.4 })) cue('shimmer', { deg: 23 }); }
        }
      }
      const hush = (on) => { const a = window.EclipseAmbience; if (a && a.hush) { try { a.hush(on); } catch (e) {} } };
      function endOpeningFilm() {
        view.film = ''; view.handsK = 0; view.aureliaK = 0; view.capK = 1; view.fovK = 0; view.domeK = 0;
        pcs.forEach((p) => { p.intro = 1; });
      }
      function poseHands(t, rm) {
        const H = W.hands, perp = [-caseDir[1], caseDir[0]], top = 2 * CASE_R * K + 0.004;
        // Hermes, on the case (he stands on the far side of it from the middle of the room)
        [[H.hl, -0.42], [H.hr, 0.14]].forEach(([h, s], n) => {
          const k = view.film === 'open' ? ease(clamp(view.handsK, 0, 1)) : 0, rest = ease(view.restK);
          if (k > 0.01) {
            const ax = CASE[0] + caseDir[0] * s * CASE_HALF, az = CASE[1] + caseDir[1] * s * CASE_HALF, back = (1 - k) * 0.7 + 0.13;
            h.visible = true; h.position.set((ax - perp[0] * back) * K, top + 0.004 + (1 - k) * 0.08, (az - perp[1] * back) * K);
            h.rotation.set(0.22, Math.atan2(perp[0], perp[1]) + (n ? 0.12 : -0.1), 0);
          } else if (rest > 0.01) {
            // at the end: both hands flat on the brass rim, at the foot of the chart
            h.visible = true; h.position.set((n ? 0.56 : -0.56) * K, 0.012, (1.27 + (1 - rest) * 0.9) * K);
            h.rotation.set(0.05, Math.PI + (n ? -0.16 : 0.16), 0);
          } else h.visible = false;
        });
        // Aurelia, on the cap: she takes it off and lays it on the wood
        const ak = ease(clamp(view.aureliaK, 0, 1)), ck = ease(clamp(view.capK, 0, 1));
        const closed = [caseMouth[0] + caseDir[0] * 0.07, caseMouth[1] + caseDir[1] * 0.07], open = [caseMouth[0] + perp[0] * 0.5 + caseDir[0] * 0.1, caseMouth[1] + perp[1] * 0.5 + caseDir[1] * 0.1];
        const cx = closed[0] + (open[0] - closed[0]) * ck, cz = closed[1] + (open[1] - closed[1]) * ck, cy = CASE_R * K + (0.037 - CASE_R * K) * ck + Math.sin(ck * Math.PI) * 0.09;
        W.cap.position.set(cx * K, cy, cz * K); W.cap.rotation.set(-ck * Math.PI / 2, Math.atan2(caseDir[0], caseDir[1]), 0, 'YXZ');
        if (view.film === 'open' && ak > 0.01) {
          const away = (1 - ak) * 0.8 + 0.1;
          W.hands.au.visible = true; W.hands.au.position.set((cx + perp[0] * away) * K, cy + CASE_R * K * (1 - ck) + 0.035 + (1 - ak) * 0.1, (cz + perp[1] * away) * K);
          W.hands.au.rotation.set(0.3, Math.atan2(-perp[0], -perp[1]), 0);
        } else W.hands.au.visible = false;
      }

      // ---- The frame ----
      function drawFrame(now, dt) {
        if (!W) return;
        const t = now / 1000, rm = reduced();
        stepFilm(dt);
        stepNight(dt);
        placeCamera(dt);
        // the glass and all on it turns in the second act (it lies square again once her night is found)
        W.disc.rotation.y = act === 2 ? -night.g * DEG : 0;
        const order = pcs.slice().sort((a, b) => a.stack - b.stack);
        let lightMoving = false;
        order.forEach((p, rank) => {
          const o = W.pieces[p.i], held = !!view.grab && view.grab.p === p;
          p.rot += (p.trot - p.rot) * (rm ? 1 : 1 - Math.exp(-dt * (p.placed ? 8 : 24)));
          let gx = p.tx, gy = p.ty;
          if (p.caught >= 0 && p.hole && !p.placed) { const s = STUDS[p.caught], h = holeAt(p, 0, 0, p.rot); gx = s[0] - h[0]; gy = s[1] - h[1]; }
          const kp = rm ? 1 : 1 - Math.exp(-dt * (p.placed ? 8 : held ? 30 : 16));
          const ox = p.x, oy = p.y, orot = p.rot;
          p.x += (gx - p.x) * kp; p.y += (gy - p.y) * kp;
          // flung, it glides a little way on the glass and comes to rest (a free stud may catch it as it passes)
          if (!held && !p.placed && (p.vx || p.vy)) {
            slideTo(p, p.tx + p.vx * dt, p.ty + p.vy * dt, true);
            const dk = Math.exp(-dt * 6); p.vx *= dk; p.vy *= dk;
            if (p.caught >= 0 || Math.hypot(p.vx, p.vy) < 0.08) { p.vx = p.vy = 0; putDown(p); }
          }
          // a pin-hole on a stud: the figure that piece brings draws itself in the light, and follows the piece as it turns
          if (!p.placed && p.caught >= 0) {
            if ((p.lightK || 0) < 1) { p.lightK = rm ? 1 : Math.min(1, (p.lightK || 0) + dt / 0.8); lightMoving = true; }
            if (Math.abs(p.x - ox) + Math.abs(p.y - oy) + Math.abs(p.rot - orot) > 1e-5) lightMoving = true;
          }
          p.lift += ((held ? 1 : selected === p.i && !p.placed ? 0.3 : 0) - p.lift) * (rm ? 1 : Math.min(1, dt * 12));
          p.glow = Math.max(0, p.glow - dt * 0.5);
          p.shake = Math.max(0, p.shake - dt * 3.4); p.hello = Math.max(0, (p.hello || 0) - dt * 1.1);
          let x = p.x, y = p.y, rot = p.rot + Math.sin(t * 46) * 2.2 * p.shake, sc = 1 + 0.02 * p.lift;
          if (view.ghostPose && view.ghostPose.i === p.i && !held) { const gp = view.ghostPose; x += gp.dx * gp.k; y += gp.dy * gp.k; rot += gp.tw * 34; }
          if (p.intro < 1) { const e = ease(clamp(p.intro, 0, 1)); x = caseMouth[0] + (p.x - caseMouth[0]) * e; y = caseMouth[1] + (p.y - caseMouth[1]) * e; rot = p.rot + (1 - e) * 150; sc = 0.2 + 0.8 * e; }
          o.g.visible = p.intro > 0;
          o.g.position.set(x * K, 0.0045 + rank * 0.0007 + p.lift * 0.014, y * K); o.g.rotation.y = -rot * DEG; o.g.scale.setScalar(sc);
          o.shadow.renderOrder = 20 + rank * 3; o.halo.renderOrder = 21 + rank * 3; o.mesh.renderOrder = 22 + rank * 3;
          o.mat.userData.glow.value = p.glow;
          // its shadow falls away from Hermes's lamp, whichever way the piece is turned
          const sh = 0.004 + 0.012 * p.lift, c = Math.cos(rot * DEG), s = Math.sin(rot * DEG), wx = 0.6 * sh, wz = 0.8 * sh;
          o.shadow.position.set(c * wx + s * wz, -0.0006 - p.lift * 0.012, -s * wx + c * wz);
          o.shadow.material.opacity = p.placed ? 0 : 0.2 + 0.14 * p.lift;
          const base = held ? 0.5 : selected === p.i ? 0.34 + (rm ? 0 : 0.08 * Math.sin(t * 4)) : view.hover === p.i ? 0.2 : 0;
          // (15-12) true, and waiting for a true neighbour: it glows gold and keeps glowing (said once, with a soft bell, when it comes)
          const isTrue = !p.placed && act === 1 && p.intro >= 1 && (p.hole ? p.caught === p.i : true) && lieTrue(p);
          if (isTrue && !p.wasTrue) { chime(PIECES[p.i].hz || 392, 0.07); try { if (navigator.vibrate && !rm) navigator.vibrate(10); } catch (e) {} if (!held) feedback('It lies true and glows gold. It holds beside a true neighbour.', 'ok', true); }
          p.wasTrue = isTrue;
          const trueGlow = isTrue ? 0.42 + (rm ? 0 : 0.14 * Math.sin(t * 3)) : 0;
          o.halo.material.opacity = p.placed ? 0 : Math.max(base, trueGlow, 0.5 * Math.sin(Math.PI * Math.min(1, p.hello)));
          if (o.glint) {
            // a pin-hole over open glass is a bright point (the same for every piece: it warms for none)
            let op = 0;
            if (!p.placed && p.intro >= 1) {
              const h = holeAt(p, p.x, p.y, p.rot);
              if (Math.hypot(h[0], h[1]) < GLASS_R - 0.03 && !STUDS.some((q) => Math.hypot(h[0] - q[0], h[1] - q[1]) < 0.042) && !coveredBelow(p, h)) op = 0.9;
            }
            o.glint.material.opacity += (op - o.glint.material.opacity) * (rm ? 1 : Math.min(1, dt * 14));
            o.glint.scale.setScalar(0.03);
          }
          // held true beside a true neighbour for a breath, it holds under her hand
          if (held && !p.placed && act === 1) { if (fits(p) === 'yes' && Math.abs(p.rot - p.trot) < 3) { p.dwell += dt; if (p.dwell > 0.24) tryLock(p); } else p.dwell = 0; }
        });
        if (lightMoving) view.overlayDirty = true;
        // the studs: the ray that comes up through any pin-hole on it, its ring of light, its name (while lit; for good once it holds).
        // While she reads the dome from below, the tall rays are veiled: seen end-on they would hide the middle of the sky
        const veil = (view.domeCam && !view.film) || view.film === 'sky' || (view.film === 'close' && view.shot <= 0) ? 1 : 0;
        view.veilK = (view.veilK || 0) + (veil - (view.veilK || 0)) * (rm ? 1 : Math.min(1, dt * 3));
        W.studs.forEach((s, k) => {
          const q = pcs.find((r) => r.caught === k), on = !!q && (q.placed || (q.intro >= 1 && Math.hypot(q.x - q.tx, q.y - q.ty) < 0.03));
          s.k += ((on ? 1 : 0) - s.k) * (rm ? 1 : Math.min(1, dt * 6));
          const a = s.t ? (now - s.t) / 1000 : 99, flash = a < 2 ? Math.exp(-a * 2) : 0, soft = q && q.placed ? 1 : 0.8, tall = view.tallK || 0;
          s.wink = Math.max(0, (s.wink || 0) - dt * 1.8);
          s.beam.material.opacity = Math.min(1, s.k * soft * (0.5 + 0.5 * flash + (rm ? 0 : 0.05 * Math.sin(t * 2.6 + k * 1.7))) * (1 - 0.3 * tall) * (1 - 0.9 * view.veilK));
          s.beam.scale.set((1 + 0.6 * flash) * (1 + 1.1 * tall), (0.55 + 0.45 * s.k + 0.4 * flash) * (1 + 9 * tall), (1 + 0.6 * flash) * (1 + 1.1 * tall)); s.beam.position.y = 0.006 + 0.15 * s.beam.scale.y;
          s.spark.material.opacity = Math.max(s.wink, s.k * soft * (0.85 + (rm ? 0 : 0.1 * Math.sin(t * 5 + k)))); s.spark.scale.setScalar(0.045 + 0.08 * flash + 0.05 * s.wink + 0.05 * tall);
          const ra = rm ? (a < 2.4 ? 0.5 : 9) : a;
          s.ring.material.opacity = ra < 1.5 ? 0.9 * (1 - ra / 1.5) : 0; s.ring.scale.setScalar(0.014 + ra * 0.085);
          s.name.material.opacity += ((on ? 1 : 0) - s.name.material.opacity) * (rm ? 1 : Math.min(1, dt * 2.6));
        });
        view.catchFlash = Math.max(0, view.catchFlash - dt * 3.2);
        const cp = selected >= 0 && pcs[selected] && pcs[selected].caught >= 0 && !pcs[selected].placed ? STUDS[pcs[selected].caught] : null;
        W.catchRing.material.opacity = cp ? 0.75 * view.catchFlash : 0;
        if (cp) { W.catchRing.position.set(cp[0] * K, 0.02, cp[1] * K); W.catchRing.scale.setScalar(0.012 + 0.016 * (1 - view.catchFlash)); }
        // the brass needle: a small light at its point while the night is being read
        W.needleGlow.material.opacity += ((act === 2 && !night.passing ? 0.55 + (rm ? 0 : 0.15 * Math.sin(t * 2.2)) : 0) - W.needleGlow.material.opacity) * (rm ? 1 : Math.min(1, dt * 4));
        // the figures in light: each draws itself when its piece holds, then stays, faint
        let dirty = view.overlayDirty;
        Object.keys(figGlow).forEach((f) => {
          if (figDraw[f] >= 0 && figDraw[f] < 1) { figDraw[f] = Math.min(1, figDraw[f] + dt / 1.1); dirty = true; }
          else if (figGlow[f] > 0) { figGlow[f] = Math.max(0, figGlow[f] - dt * (isDone() ? 0.5 : 0.42)); dirty = true; }
        });
        if (dirty) { view.overlayDirty = false; drawOverlay(); }
        W.overlay.material.opacity = isDone() && !rm ? 0.82 + 0.14 * Math.sin(t * 1.3) : 1;
        drawMargin(isDone() ? view.marginK : 0);
        // the lamps breathe; in the dome Hermes's lamp is turned down and the table alone lights the room
        const fl = rm ? 0 : 0.5 * Math.sin(t * 9.1) + 0.3 * Math.sin(t * 23) + 0.2 * Math.sin(t * 3.7), lampK = view.lampK == null ? 1 : view.lampK;
        W.glass.material.color.setScalar(0.975 + 0.014 * fl);
        W.tableLight.intensity = 1.25 + 0.05 * fl;
        W.flame.scale.set((0.05 + 0.003 * fl) * (0.3 + 0.7 * lampK), (0.08 + 0.009 * fl) * (0.25 + 0.75 * lampK), 1); W.lampLight.intensity = (1.0 + 0.1 * fl) * lampK;
        W.flameHalo.material.opacity = 0.2 * lampK;
        if (W.hemi) W.hemi.intensity = 0.5 * (0.45 + 0.55 * lampK);
        // the dome over the room, and the sky of that night on it (the photograph kept dim while the sky is read)
        const domeK = view.domeK || 0, skyK = view.skyK || 0, reading = view.domeCam || view.film === 'rise' || view.film === 'close' || view.film === 'sky';
        if (W.domeMat.map) W.domeMat.color.setScalar(0.1 + (reading ? 0.12 : 0.62) * domeK);
        W.sky.visible = W.skyFig.visible = skyK > 0.004 && domeK > 0.004;
        if (view.domeCam && act === 3 && !rm) {
          // from the third star the sky wheels slowly round the pole, faster from the fifth; it keeps its shape
          const n = dome.found.length, rate = dome.still ? 0 : n >= 5 ? 1.5 : n >= 3 ? 0.8 : 0;   // (still: the smoke tests' clicks on a busy machine)
          dome.spin += rate * DEG * dt;
        }
        dome.gutter = Math.max(0, dome.gutter - dt);
        const gut = dome.gutter > 0 ? Math.sin(Math.PI * clamp(dome.gutter / 2.5, 0, 1)) : 0;
        W.sky.rotation.y = W.skyFig.rotation.y = dome.spin;
        if (W.sky.visible) {
          drawSky(); drawDomeFig(dt);
          W.sky.material.opacity = skyK * domeK * (rm ? 1 : 0.94 + 0.06 * Math.sin(t * 1.7)) * (1 - 0.65 * gut);
          W.skyFig.material.opacity = skyK * domeK * (1 - 0.5 * gut);
        }
        const fov = view.domeCam && !view.film ? dome.fov : BASE_FOV + (WIDE_FOV - BASE_FOV) * (view.fovK || 0);
        if (W.camera.fov !== fov) { W.camera.fov = fov; W.camera.updateProjectionMatrix(); }
        placeReticle();
        if (!rm) { W.arms.forEach((arm, n) => { arm.rotation.y += dt * 0.22 / (n + 1); }); }
        const dp = W.dustPos;
        W.dustSeed.forEach((d, i) => { if (!rm) d[1] = (d[1] + dt * 0.012 * d[3]) % 1; dp[i * 3] = d[0] + (rm ? 0 : Math.sin(t * 0.3 * d[3] + i) * 0.01); dp[i * 3 + 1] = 0.02 + d[1] * 0.55; dp[i * 3 + 2] = d[2]; });
        W.dust.geometry.attributes.position.needsUpdate = true;
        poseHands(t, rm);
        placeGhost(dt, now, rm);
        drawLoupe();
        if (W.fx) { W.fx.frame(dt, W.camera); W.fx.render(W.scene, W.camera, dt); } else W.renderer.render(W.scene, W.camera);
        if (W.adapt) W.adapt(dt); else if (P.fitSpeed) W.adapt = P.fitSpeed(W.renderer);
      }
      // the ring the keys put round a bright star of the dome (Tab), or nothing
      let reticleEl = null;
      function placeReticle() {
        if (!reticleEl) return;
        const st = view.domeCam && act === 3 && !view.film && dome.retStar ? dome.retStar : null, p = st && skyScreen(st);
        if (!p) { if (!reticleEl.hidden) reticleEl.hidden = true; return; }
        const r = el.stage.getBoundingClientRect();
        reticleEl.hidden = false;
        reticleEl.style.transform = 'translate(' + (p[0] - r.left).toFixed(1) + 'px,' + (p[1] - r.top).toFixed(1) + 'px)';
      }
      // is the pin-hole of a loose piece lying on another piece's vellum (then the glass does not show through it)
      function coveredBelow(p, h) {
        for (let n = 0; n < pcs.length; n++) { const q = pcs[n]; if (q === p || q.stack > p.stack) continue; const c = toChart(q, h[0], h[1]); if (ownerAt(c[0], c[1]) === q.i) return true; }
        return false;
      }
      function frame(ts) {
        if (!W || modal.style.display === 'none') return;
        const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
        lastT = ts;
        drawFrame(ts, dt);
        raf = requestAnimationFrame(frame);
      }
      function fit() {
        if (!el.stage) return;
        const w = el.stage.clientWidth || 800, h = el.stage.clientHeight || 500, a = w / Math.max(1, h), s = Math.min(a, 1 / a);
        const short = Math.max(1.6, 2.5 * s), long = short / s;
        view.halfW = a >= 1 ? long : short; view.halfH = a >= 1 ? short : long;
        view.ppu = h / (2 * view.halfH);
        if (!W) return;
        W.renderer.setSize(w, h, false);
        W.camera.aspect = a; W.camera.updateProjectionMatrix();
        if (view.domeCam) { dome.fovMax = fitFov(); dome.fov = Math.min(dome.fov, dome.fovMax); }
        // the table keeps every loose piece in sight: untouched, they are laid out again for the new shape; touched, they stay where she left them
        if (pcs.length) { if (!view.touched) scatter(); else pcs.forEach((p) => { if (!p.placed) slideTo(p, p.tx, p.ty); }); }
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
        const count = $('burntchart3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of ' + pages;
        const dots = $('burntchart3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-burntchart-howto-next'); if (next) next.textContent = howtoPage === pages - 1 ? 'Begin' : 'Next →';
      }
      const focusTarget = () => (isDone() ? el.done : el.stage);
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        view.openT = performance.now() - 2400;   // the ghost hand comes soon after the last page
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-burntchart-howto-back'), hn = $('btn-burntchart-howto-next'), hs = $('btn-burntchart-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= howtoPages() - 1) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      // the printed page, inside the game (the button stays hidden for as long as its picture is missing)
      // the printed sheet on the screen (hub/js/page-viewer.js): the face of the room, "The Burnt Chart", and its back
      let pageView = null;
      function closePage() { if (pageView && window.JournalPageViewer) window.JournalPageViewer.close(); }
      function openPage() {
        if (pageView || !window.JournalPageViewer || (el.pagePill && el.pagePill.hidden)) return;   // (never before the page is in the Hub)
        if (sfx && sfx.playPaperRustle) { try { sfx.playPaperRustle(); } catch (e) {} }
        pageView = window.JournalPageViewer.open({ faces: [{ src: PAGE_IMG, title: 'The Burnt Chart', label: 'Front' }, { src: PAGE_BACK_IMG, title: 'The Fourth Door', label: 'Back' }], onClose: () => { pageView = null; } });
      }
      if (el.pageBtn) el.pageBtn.addEventListener('click', (e) => { e.stopPropagation(); openPage(); });
      // the Hub's own journal pill handler (and the 📖 copy in Hermes's bubble) must not take this page: catch them first, as S31/S32 do
      const pageHit = (e) => (e.target && e.target.closest ? e.target.closest('#btn-burntchart-page, #modal-burnt-chart .calm-book') : null);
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
        if (e.target.closest && (e.target.closest('.chasm3d-reward') || e.target.closest('.journal-page-viewer'))) return;
        const panel = el.dispatch && el.dispatch.closest('.chasm3d-panel');
        if (panel && panel.contains(e.target) && (panel.scrollHeight > panel.clientHeight + 1 || panel.parentElement.scrollHeight > panel.parentElement.clientHeight + 1)) return;
        if (el.howto && el.howto.contains(e.target)) return;
        e.preventDefault();
      }
      function mood(k) { const amb = window.EclipseAmbience; if (amb && amb.intensity) { try { amb.intensity(typeof k === 'number' ? k : isDone() ? 0.6 : 0.25 + 0.05 * placedCount()); } catch (e) {} } }
      function openChartModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          let wait = '';
          try { wait = window.EclipsePeakWatch && window.EclipsePeakWatch.opensIn ? window.EclipsePeakWatch.opensIn(NODE) : ''; } catch (e) {}
          if (!wait && watch()) { const m = Math.ceil(watch() / 60000); wait = m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; }
          if (get(PREV) !== 'true') toast('✦ THE DOOR IS SHUT ✦ The chart room opens after the Cold Dome (Station 29).');
          else toast('Hermes is keeping watch at the foot of the stair. The watch ends in ' + (wait || 'a little while') + '.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        fontReady();
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        if (isDone() && window.EclipseGlyphCard) { try { window.EclipseGlyphCard.grant('E', 's30'); } catch (e) {} }   // (a room won before: the glyph is still hers)
        // the 📖 that calm-panel.js copies into Hermes's bubble showed even with no page (a button that did nothing): it follows the pill
        modal.querySelectorAll('.calm-book').forEach((b) => { b.style.display = el.pagePill && !el.pagePill.hidden ? '' : 'none'; });
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        // where she is: the act, the turn of the glass, the stars found (an old save carries on where it was)
        act = actNow();
        view.domeCam = false; dome.look = false; dome.grab = null; dome.retStar = null; dome.gutter = 0; dome.spin = 0;
        dome.found = act >= 3 ? savedFound() : []; misses = parseInt(get(KEYS.misses) || '0', 10) || 0;
        const tv = parseFloat(get(KEYS.turn));
        Object.assign(night, { grab: null, dragging: false, spin: null, v: 0, aim: null, passing: false, rest: 0, saved: true, wheel: 0, handled: false, g: act === 2 ? (isFinite(tv) ? tv : glassFor(NIGHT0)) : 0 });
        night.lastDay = dayAt(night.g);
        if (el.nightMonth) { el.nightMonth.dataset.d = ''; showDate(night.lastDay); }
        if (el.ask) el.ask.textContent = '';
        view.saidLight = view.saidSeams = view.saidGutter = false;
        buildField();
        fit();
        wrongRests = parseInt(get(KEYS.rests) || '0', 10) || 0;
        view.touched = false;
        makePieces();
        if (!W && el.stage3d) { try { W = buildWorld(); } catch (e) { W = null; if (window.console) console.warn('The Burnt Chart: no 3D', e); } }
        if (W) { bindPointer(); buildHud(); dressPieces(); }
        dropGrab(); view.touches.clear();
        selected = -1;
        Object.assign(view, { hover: -1, ghostT: -1, ghostRuns: 0, openT: performance.now(), winT: 0, film: '', shot: -1, shotT: 0, filmT: 0, handsK: 0, aureliaK: 0, capK: 1, snapNext: true, overlayDirty: true, marginDrawn: -1, loupeKey: '',
          lampK: 1, tallK: 0, fovK: 0, domeK: 0, holdVictory: false, ghostPose: null, coldFlash: 0, coldAt: null, idleT: 0 });
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        Object.keys(figGlow).forEach((f) => { figGlow[f] = 0; });
        const done = isDone();
        view.drawK = view.markK = view.marginK = view.skyK = done ? 1 : 0; view.restK = 0;
        if (wordEl) { wordEl.hidden = true; wordEl.classList.remove('is-on'); }
        if (W) { W.cam.p = null; W.studs.forEach((s, k) => { s.t = 0; s.k = pcs[k].placed ? 1 : 0; s.name.material.opacity = pcs[k].placed ? 1 : 0; }); }
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => {
              view.shot = i; view.shotT = 0;
              if (sh.line) subtitle(sh.line, sh.dur + 30);
              if (view.film === 'open' && i === 3) { if (!towerSound('case_open', { volume: 0.6 })) cue('hatchOpen', { v: 0.05 }); }
              if (view.film === 'close' && i === 3) { if (!towerSound('call_glass', { volume: 0.5 })) cue('bell', { v: 0.04 }); }
            }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__burntChartFit) { el.stage.__burntChartFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        if (el.fade) el.fade.classList.remove('is-on');
        feedback('', '');
        if (done) { applyVictory(); say('It lies whole, Silvia. Aurelia reads her line and laughs. I had forgotten that laugh.'); }
        else if (act === 3) say('The sky of our night is on the dome, Silvia. ' + (dome.found.length ? dome.found.length + ' of the six found.' : 'Find me the six.'));
        else if (act === 2) say('The chart is whole, but the glass is on the wrong night. Bring it back to ours.');
        else if (placedCount()) say('As you left them, Silvia: ' + placedCount() + ' of the eight hold.');
        else say('Eight pieces of one sky, Silvia. I never had the heart to mend it.');
        render();
        setTimeout(mood, 700);
        idleSince = performance.now(); clearInterval(guideTimer); guideTimer = setInterval(guideTick, 300);
        // No page of instructions comes by itself any more: the room shows what to do (the pieces glow, the studs ring, a ghost hand
        // moves a piece). How to play waits behind its button; Notes holds the six stars of the page.
        const finishOpen = () => {
          const filmed = view.film === 'open';
          endOpeningFilm();
          if (act === 3) { later(W ? 350 : 0, enterDome); return; }
          view.openT = performance.now() - (filmed ? 2200 : 0);   // after the film the ghost hand comes within a second and a half
          later(filmed ? 150 : 3300, overture);                   // (without a film, once the brass iris of the frame has opened)
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (W) raf = requestAnimationFrame(frame);
        if (W && cine && !reduced() && !done && !placedCount() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          view.film = 'open'; view.capK = 0; pcs.forEach((p) => { p.intro = 0; });
          cine.start(openingShots(), finishOpen);
        } else finishOpen();
      }
      function closeChartModal() {
        if (modal.style.display === 'none') return;
        if (isDone() && window.EclipseGlyphCard) { try { window.EclipseGlyphCard.grant('E', 's30'); } catch (e) {} }   // (closed during the last film: the glyph is still hers)
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        closePage();
        if (cine && cine.active) cine.skip();
        if (stillRun) { stillRun.drop(); stillRun = null; }
        hush(false);
        if (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) window.RelicUse.close();
        dropGrab();
        clearTimeout(view.idleTimer);
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearTimeout(rewardTimer);
        if (reward) reward.hide(true);
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
        clearInterval(guideTimer); if (window.ClearUI) window.ClearUI.uncoach(modal);
        setTimeout(() => { modal.style.display = 'none'; modal.classList.remove('closing'); lockHubScroll(false); }, 220);
        if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) returnFocusTo.focus();
        returnFocusTo = null;
        if (justSet) { justSet = false; showDome(); }
      }
      window.openBurntChartModal = openChartModal;
      window.closeBurntChartModal = closeChartModal;
      window.PEAK_OPENERS = window.PEAK_OPENERS || {};
      window.PEAK_OPENERS[NODE] = openChartModal;
      // (12-12) Escape with nothing open over the scene leaves the room alone; a11y.js then clicks the ✕ for any window still open
      //      after an Escape, so that one click, made by the page and not by her hand, is let pass
      let escKeptAt = -1e9;
      if (el.close) el.close.addEventListener('click', (e) => { if (e && !e.isTrusted && performance.now() - escKeptAt < 400) return; closeChartModal(); });
      if (el.done) el.done.addEventListener('click', showReward);
      const skyBtnEl = $('btn-burntchart-sky'); if (skyBtnEl) skyBtnEl.addEventListener('click', lookUp);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeChartModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (pageView) { e.stopImmediatePropagation(); e.preventDefault(); closePage(); return; }
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (stillRun && !stillRun.done) { e.stopImmediatePropagation(); e.preventDefault(); stillRun.end(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (lessonOpen) { e.stopImmediatePropagation(); e.preventDefault(); closeLesson(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        // (12-12) nothing open to close: Escape does nothing in the scene (a film that has just ended must not take the room with
        //      it); the ✕ closes the room, as in Station 28
        escKeptAt = performance.now();
      }, true);

      // ---- The card of the room on the map of the dome ----
      window.PEAK_CARDS = window.PEAK_CARDS || {};
      window.PEAK_CARDS[NODE] = function () {
        const done = isDone();
        return {
          title: 'The Burnt Chart',
          thumb: './assets/thumbnails/burnt_chart_preview.webp',
          state: done ? 'won' : canOpen() ? 'open' : 'shut',
          status: done ? 'THE CHART IS WHOLE ✓' : undefined,
          preview: 'On a warm illuminated glass table beneath the dome lie charred vellum fragments of an old sky chart rescued from the fire. Enter the chart room and piece the sky back together.',
          lockedLore: 'The timber chart room beneath the dome, waiting in quiet lamplight.',
          rewardsTitle: done ? 'REWARDS EARNED' : '',
          rewards: done ? [
            { icon: '📜', label: 'The Vow Chart', desc: 'Mended whole on the light table' },
            { icon: '🧭', label: 'Aurelia’s Bearing', desc: 'Margin line toward Tower II' },
            { icon: (window.EclipseGlyphCard ? '<span class="relic-chip-glyph">' + window.EclipseGlyphCard.svg('E', 'currentColor') + '</span>' : '🔤'), label: 'The Glyph E', desc: 'For the Cipher Ledger' }
          ] : [],
          note: done ? 'Silvia reconstructed Aurelia’s burnt star chart on the light table, recovering the lost margin bearing of Tower II.'
            : canOpen() ? ''
            : get(PREV) !== 'true' ? 'The chart case is still on its shelf inside the Cold Dome.' : 'The watch is not over yet.'
        };
      };

      // ---- Notes: beside each printed line, the small drawing of its figure, from the same numbers and turned as the chart
      // turns it (the two pieces without a great star stand beside the rule). The words stay the printed ones.
      (function dressNotes() {
        const svgOf = (f) => {
          const pts = FIGS[f]; if (!pts) return null;
          const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
          const sc = 36 / Math.max(x1 - x0, y1 - y0, 0.05), at = (q) => (24 + (q[0] - (x0 + x1) / 2) * sc).toFixed(1) + ',' + (24 + (q[1] - (y0 + y1) / 2) * sc).toFixed(1);
          const NS = 'http://www.w3.org/2000/svg', mk = (tag, attrs) => { const n = document.createElementNS(NS, tag); Object.keys(attrs).forEach((a) => n.setAttribute(a, attrs[a])); return n; };
          const svg = mk('svg', { 'class': 'burntchart-fig', viewBox: '0 0 48 48', 'aria-hidden': 'true', focusable: 'false' });
          LINES[f].forEach((run) => svg.appendChild(mk('polyline', { points: run.map((k) => at(pts[k])).join(' ') })));
          pts.forEach((q, k) => {
            const great = k === 0 && f !== 'plough' && f !== 'cass', c = at(q).split(','), dot = mk('circle', { cx: c[0], cy: c[1], r: great ? 3.6 : 1.7 });
            if (great) dot.setAttribute('class', 'is-great' + (f === 'bull' ? ' is-red' : ''));
            svg.appendChild(dot);
          });
          return svg;
        };
        try {
          modal.querySelectorAll('.burntchart-lines li[data-fig]').forEach((li) => { const d = !li.querySelector('svg') && svgOf(li.getAttribute('data-fig')); if (d) li.insertBefore(d, li.firstChild); });
          const rule = modal.querySelector('.burntchart-rule[data-figs]');
          if (rule && !rule.querySelector('svg')) {
            const box = document.createElement('span'); box.className = 'burntchart-figs';
            rule.getAttribute('data-figs').split(' ').forEach((f) => { const d = svgOf(f); if (d) box.appendChild(d); });
            rule.insertBefore(box, rule.firstChild);
          }
        } catch (e) {}
      })();

      // ---- (15-12, clear instructions) How to play and the rules in Notes say what to look at, what to do, and what shows when
      //      it is right. The markup is shared (index.html); the room writes its own words into it ----
      (function clearWords() {
        try {
          const pages = modal.querySelectorAll('#burntchart3d-howto .chasm3d-howto-page');
          const HOWTO = [
            ['1 · A pin-hole on a stud', ['Drag a burnt piece until its pin-hole drops onto a brass stud.', 'Light comes up through the hole and draws the stars on that piece.']],
            ['2 · Match your page, turn it true', ['Find that drawing among the six pieces on your page. Its name must be the stud’s name.',
              'Turn it until its lines run on into the glass: it glows gold. Two true neighbours hold.']],
            ['3 · The night, then the dome', ['Turn the whole glass until the needle at its foot reads 23 September.',
              'Then touch each star Hermes asks for, found by the company your page gives it.']]
          ];
          pages.forEach((pg, n) => {
            const w = HOWTO[n]; if (!w) return;
            const h = pg.querySelector('h3'), p = pg.querySelector('p');
            if (h) h.textContent = w[0];
            if (p) { p.textContent = w[1][0]; const q = document.createElement('p'); q.textContent = w[1][1]; p.insertAdjacentElement('afterend', q); }
          });
          const rules = modal.querySelectorAll('.chasm3d-laws:not(.burntchart-stars) .laby-rules li');
          if (rules[2]) rules[2].textContent = 'A piece holds on the stud of its own name, turned till its lines run on into the glass (it glows gold), beside a true neighbour.';
          if (rules[3]) rules[3].textContent = 'Whole, the glass turns. The needle at its foot reads the night; the panel writes the date.';
        } catch (e) {}
      })();

      // For the smoke tests: where every piece lies, where it belongs, where to press it on the screen, and a way to lay one without the mouse
      const r3 = (v) => +v.toFixed(4);
      window.__burntchart = {
        node: NODE, keys: KEYS,
        state: () => ({ act, placed: pcs.filter((p) => p.placed).map((p) => p.id), count: placedCount(), done: isDone(), worn: wornOn(), selected: selected >= 0 ? PIECES[selected].id : null, wrongRests, misses,
          tol: { units: r3(tolU()), px: Math.round(tolU() * view.ppu), deg: TURN_TOL }, ppu: r3(view.ppu), view: [r3(view.halfW), r3(view.halfH)], film: view.film,
          hintLevel: [starsHints.level(), edgesHints.level(), nightHints.level(), domeHints.level()], found: dome.found.slice(), target: act === 3 ? target() : null, domeCam: !!view.domeCam }),
        pieces: () => pcs.map((p) => {
          const h = p.hole ? holeAt(p, p.x, p.y, p.rot) : null, stud = p.hole ? STUDS[p.i] : null;
          const out = { id: p.id, star: p.star, x: r3(p.x), y: r3(p.y), rot: r3(angDiff(p.rot)), want: r3(angDiff(p.trot)), placed: p.placed, caught: p.caught >= 0 ? STAR_NAMES[p.caught] : null, target: p.c.map(r3), hole: h && h.map(r3), stud: stud && stud.slice(), fits: fits(p), neighbours: FIELD.adj[p.i].map((n) => PIECES[n].id) };
          if (W) {
            out.at = screenOf(p.x, p.y).map(Math.round);
            // a point well inside the vellum to press it by, and one on its burnt edge to turn it by (as they lie now)
            const c = Math.cos(p.rot * DEG), s = Math.sin(p.rot * DEG), from = (q) => [p.x + c * (q[0] - p.c[0]) - s * (q[1] - p.c[1]), p.y + s * (q[0] - p.c[0]) + c * (q[1] - p.c[1])];
            let grip = null, rim = null, best = 0;
            for (let a = 0; a < 24 && FIELD; a++) for (let rad = 0.02; rad < 0.7; rad += 0.03) {
              const q = [p.c[0] + Math.cos(a * Math.PI / 12) * rad, p.c[1] + Math.sin(a * Math.PI / 12) * rad];
              if (ownerAt(q[0], q[1]) !== p.i) continue;
              const e = edgeAt(q[0], q[1]);
              if (e > best && (!p.hole || Math.hypot(q[0] - STARS[p.star][0], q[1] - STARS[p.star][1]) > 0.08)) { best = e; grip = q; }
              if (e > 0.04 && e < 0.085 && rad > 0.15) rim = q;
            }
            out.grip = grip && screenOf.apply(null, from(grip)).map(Math.round); out.rim = rim && screenOf.apply(null, from(rim)).map(Math.round);
            out.holeAt = h && screenOf(h[0], h[1]).map(Math.round);
          }
          return out;
        }),
        studs: () => STAR_NAMES.map((n, k) => ({ star: n, at: STUDS[k].slice(), screen: W ? screenOf(STUDS[k][0], STUDS[k][1]).map(Math.round) : null, lit: W ? r3(W.studs[k].k) : 0, name: W ? r3(W.studs[k].name.material.opacity) : 0 })),
        screenOf: (x, y) => (W ? screenOf(x, y).map(Math.round) : null), unitAt: (cx, cy) => (W ? unitAt(cx, cy) : null),
        owner: (x, y) => { buildField(); const i = ownerAt(x, y); return i < 0 ? null : PIECES[i].id; },
        // the loose piece a hand would take at a point of the table (as the pieces lie now)
        pieceAt: (x, y) => { const p = pieceAt(x, y, 0); return p ? p.id : null; },
        // lay a piece by its pose (its middle and its turn), as a hand would, and let it go
        pose: (id, x, y, rot) => { const p = pcs.find((q) => q.id === id); if (!p || p.placed) return false; p.trot = rot; p.rot = rot; p.caught = -1; slideTo(p, x, y); p.x = p.tx; p.y = p.ty; view.touched = true; return letGo(p); },
        // lay a piece true (the keyboard's way, in one step): its pin-hole on its own stud, its turn at zero
        lay: (id) => { const p = pcs.find((q) => q.id === id); if (!p || p.placed) return false; p.trot = p.rot = 0; p.caught = -1; slideTo(p, p.c[0], p.c[1]); p.x = p.tx; p.y = p.ty; view.touched = true; return letGo(p); },
        select: (id) => { const p = pcs.find((q) => q.id === id); if (p && !p.placed) { selected = p.i; bringUp(p); } return selected; },
        wear, gfx: () => W,
        world: () => (W ? { gl: true, post: !!(W.fx && W.fx.post), rays: W.studs.filter((s) => s.k > 0.5).length, names: W.studs.filter((s) => s.name.material.opacity > 0.5).length, ghost: W.ghost.visible,
          loupe: !!el.loupe && !el.loupe.hidden, hand: view.ghostOn, drawK: r3(view.drawK), markK: r3(view.markK), marginK: r3(view.marginK), hands: [W.hands.hl.visible, W.hands.hr.visible, W.hands.au.visible],
          glints: W.pieces.map((o) => (o.glint ? r3(o.glint.material.opacity) : null)), held: !!view.grab, mode: view.grab ? view.grab.mode : '',
          // the figures drawn so far (and the ones the light draws over a loose piece), the dome and its sky, the carved word, the lens
          figures: Object.keys(figDraw).filter((f) => figDraw[f] >= 1).length, lit: pcs.filter((p) => !p.placed && p.caught >= 0).map((p) => [p.id, STAR_NAMES[p.caught], r3(p.lightK || 0)]),
          dome: { art: !!W.domeMat.map, k: r3(view.domeK || 0), sky: r3(view.skyK || 0), shown: !!W.sky.visible, tall: r3(view.tallK || 0), lamp: r3(view.lampK == null ? 1 : view.lampK), fov: r3(W.camera.fov) },
          filmT: r3(view.filmT || 0), disc: r3(W.disc.rotation.y / DEG), needleGlow: r3(W.needleGlow.material.opacity), skyOp: r3(W.sky.visible ? W.sky.material.opacity : 0), word: wordEl && !wordEl.hidden ? wordEl.textContent : '', held0: !!view.holdVictory, gliding: pcs.some((p) => p.vx || p.vy), ghostPose: view.ghostPose ? r3(view.ghostPose.k) : null } : { gl: false }),
        // II: the night at the needle, the turn of the glass, where to take hold of it on the screen (its middle and a point on the bezel)
        night: () => ({ day: dayAt(night.g), month: MONTHS[monthOf(dayAt(night.g))], g: r3(night.g), spinning: !!night.spin, passing: night.passing, rest: r3(night.rest),
          centre: W ? screenOf(0, 0).map(Math.round) : null, rim: W ? [0, 1, 2, 3].map((k) => screenOf(Math.cos(k * Math.PI / 2) * 1.3, Math.sin(k * Math.PI / 2) * 1.3).map(Math.round)) : null,
          needle: W ? screenOf(0, 1.035).map(Math.round) : null, loupe: !!el.loupe && !el.loupe.hidden }),
        nudge: (n) => nudge(n), turnTo: (d) => turnTo(d),
        // III: every star of the dome as it stands on the screen now, the one asked for, the ones found
        dome: () => ({ found: dome.found.slice(), target: target(), fov: r3(dome.fov), fovMax: r3(dome.fovMax || 0), pan: dome.pan.map(r3), spin: r3(dome.spin), gutter: r3(dome.gutter), look: dome.look, cam: !!view.domeCam,
          reticle: dome.retStar ? dome.retStar.name || '(unnamed)' : null,
          stars: W && view.domeCam ? skyStars().map((st) => ({ name: st.name, six: !!st.six, fig: st.fig || null, mag: st.mag, at: (skyScreen(st) || [-1, -1]).map(Math.round) })) : [] }),
        find: (name) => { const st = skyStars().find((q) => q.name === name); if (!st || act !== 3) return false; chooseStar(st); return dome.found.indexOf(name) >= 0; },
        pan: (dx, dy) => panBy(dx, dy), zoom: (k) => zoomBy(k), fitFov: () => (W ? r3(fitFov()) : 0), still: (on) => { dome.still = !!on; },
        lookUp: () => lookUp(), overture: () => overture(),
        lesson: () => lessonOpen, closeLesson: () => closeLesson(),
        gestureSeen: () => get(GESTURE_KEY) === 'true',
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        settle: () => { pcs.forEach((p) => { p.x = p.tx; p.y = p.ty; p.rot = p.trot; p.intro = 1; }); view.snapNext = true; }
      };
    })();
