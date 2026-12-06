
    // =========================================================================
    // STATION 21 · THE CAMERA OBSCURA (Tower III, Stage Path · node 41) · rebuilt 6 Dec 2026 in three acts
    // A dark room with a hole in one wall: the city of the third tower falls on the opposite wall, upside down.
    // The page "The Camera Obscura" shows the city as it stood the day before, drawn upside down.
    //   I   Set up the camera: turn the lens until the city stands upright, then aim the hole at the sky, the roofs and the
    //       street (the wall lights one band at a time) and bring each into focus with the draw tube. The aperture trades
    //       light for depth of focus; clouds come and go.
    //   II  Find every change between the wall and the page (CHANGES: eleven, some small, some that come and go).
    //   III Name the hideout: three fires burn; she chooses one and two things she saw that point to it. The answer is the
    //       narrow house by the market (house_d): dark smoke "breathing fire", the Ashes' sign on its narrow door, the hooded
    //       figure who slips in there, the lamp that signals from its window, the cart of firewood at its side.
    // The wall shows the very engraving printed on the page, upright (web/assets/stage/camera_city_light_v2.webp, made by
    // scratch/verifications/s21_redesign/camera_assets_v2.py from journal/page20/assets/city_upright_alpha.png, with the smoke
    // of the chimney by the mill and the bell wiped out), with the new things drawn over it in the same pencil (CHANGE_ART)
    // and the living city (people, birds, clouds) drawn by the city clock (cityTick). Reward: Fragment II.
    // =========================================================================
    (function initCameraObscura() {
      const modal = document.getElementById('modal-camera-obscura');
      // ENGRAVING units are the engraving's own pixels (1376 wide, the band of rows crop[0]..crop[1] kept); they sit in
      // the city's 1200 × 640 viewBox through EK and EY. Each place's box is drawn round what the engraving shows.
      const ENGRAVING = { light: './assets/stage/camera_city_light_v2.webp', ink: './assets/stage/camera_city_ink_v2.webp', w: 1376, crop: [66, 560] };
      const EK = 0.95, EX = (1280 - 1376 * 0.95) / 2 - 40, EY = 12;
      const CITY = {
        width: 1200, height: 640, target: 'house_d',
        places: [
          ['windmill', 'the windmill', null, [35, 225, 232, 518]],
          ['house_a', 'the house by the mill', null, [235, 240, 392, 518]],
          ['tower', 'the clock tower', 'flag', [398, 96, 474, 518]],
          ['fountain', 'the fountain', null, [462, 436, 556, 520]],
          ['theatre', 'the domed hall', null, [556, 168, 790, 518]],
          ['house_d', 'the narrow house by the market', 'smoke', [790, 256, 868, 518]],
          ['market', 'the market', 'cart', [846, 440, 1002, 528]],
          ['house_b', 'the market lodge', null, [900, 236, 1002, 440]],
          ['house_c', 'the house with the shutters', 'shutter', [1002, 250, 1118, 518]],
          ['bridge', 'the stone bridge', null, [1100, 452, 1250, 548]],
          ['gate', 'the city gate', null, [1245, 318, 1358, 518]]
        ].map(([id, name, change, b]) => ({ id, name, change, box: [b[0] * EK + EX, b[1] * EK + EY, b[2] * EK + EX, b[3] * EK + EY] })),
        // the three chimneys that smoke on the wall today, in city units: the market lodge (as on the page), the house with the
        // shutters (new, white) and the narrow house (new, dark). The chimney by the mill, smoking on the page, is cold.
        smoke: [[929, 318], [1094, 330], [849, 330]].map(([x, y]) => ({ x: x * EK + EX, y: y * EK + EY }))
      };
      // ---- small drawings for the new things, in engraving units ----
      // a puff of smoke: a ring of bumps round (x, y); dark smoke is hatched across both ways, like soot in an engraving
      const puffPath = (x, y, r, seed) => {
        const n = 9, pts = [];
        for (let i = 0; i <= n; i++) {
          const a = i / n * Math.PI * 2, k = 1 + 0.18 * Math.sin(a * 3 + seed) + 0.08 * Math.cos(a * 5 + seed * 2);
          pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k * 0.86]);
        }
        let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1], p1 = pts[i], mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, ox = (mx - x) * 0.28, oy = (my - y) * 0.28;
          d += 'Q' + (mx + ox).toFixed(1) + ' ' + (my + oy).toFixed(1) + ' ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
        }
        return d + 'Z';
      };
      const hatch = (x, y, r, gap, both) => {
        let d = '';
        [1, both ? -1 : 0].forEach((dir) => {
          if (!dir) return;
          for (let c = -r + gap / 2; c < r; c += gap) {
            const h = Math.sqrt(Math.max(0, r * r - c * c)) * 0.82;   // a chord of the puff, at 45 degrees
            const cx = x + c * Math.SQRT1_2, cy = y + dir * c * Math.SQRT1_2;
            d += 'M' + (cx - h * Math.SQRT1_2 * dir).toFixed(1) + ' ' + (cy + h * Math.SQRT1_2).toFixed(1) + 'L' + (cx + h * Math.SQRT1_2 * dir).toFixed(1) + ' ' + (cy - h * Math.SQRT1_2).toFixed(1);
          }
        });
        return d;
      };
      // a pigeon sitting on a ledge at (x, y) (its feet), facing right (f = 1) or left (f = -1)
      const pigeon = (x, y, f) => {
        const X = (dx) => (x + dx * f).toFixed(1), Y = (dy) => (y + dy).toFixed(1);
        return 'M' + X(-5) + ' ' + Y(-3) + 'C' + X(-4) + ' ' + Y(-8) + ' ' + X(2) + ' ' + Y(-9) + ' ' + X(4) + ' ' + Y(-6.5)
          + 'C' + X(4.5) + ' ' + Y(-9.5) + ' ' + X(7.5) + ' ' + Y(-9.5) + ' ' + X(7.5) + ' ' + Y(-7) + 'L' + X(9) + ' ' + Y(-6.6) + 'L' + X(7) + ' ' + Y(-5.8)
          + 'C' + X(6.5) + ' ' + Y(-3) + ' ' + X(4) + ' ' + Y(-1) + ' ' + X(0) + ' ' + Y(-1) + 'L' + X(-8) + ' ' + Y(-1.5) + 'Z'
          + 'M' + X(-1) + ' ' + Y(-1) + 'L' + X(-1) + ' ' + Y(0) + 'M' + X(1.5) + ' ' + Y(-1) + 'L' + X(1.5) + ' ' + Y(0);
      };
      // The new things on the wall, in the engraving's pencil: its lines and its light wash; mark is the ring drawn round it once
      // Silvia has seen it [x, y, r]. What the cart and the closed shutters cover (the stalls' foot, the two open leaves), the
      // smoke of the chimney by the mill and the bell are already wiped out of the engraving files (camera_assets_v2.py WIPES),
      // so nothing dark is painted here. sub: drawn faint, seen only in good light. The lamp and the hooded figure come and go
      // (cityTick); the mill and the bell are changes by what is missing.
      const CHANGE_ART = {
        flag: {
          fill: ['M429 104C441 99 452 109 467 104C462 112 463 119 469 125C455 130 442 120 429 126Z'],
          line: ['M428.5 152V102', 'M427 150V103', 'M429 104C441 99 452 109 467 104C462 112 463 119 469 125C455 130 442 120 429 126',
            'M435 107L437 121M442 107L444 122M449 108L451 123M456 107L458 124M462 107L463 120'],
          mark: [449, 116, 34]
        },
        pigeons: {
          sub: true,
          fill: [pigeon(663, 228, 1) + pigeon(675, 228, 1) + pigeon(688, 228, -1) + pigeon(699, 228, 1)],
          line: [pigeon(663, 228, 1), pigeon(675, 228, 1), pigeon(688, 228, -1), pigeon(699, 228, 1)],
          mark: [681, 222, 28]
        },
        bell: { sub: true, fill: [], line: [], mark: [428, 272, 24] },
        // (the cold chimney answers on the chimney itself and where its smoke curled on the page: one ring round both)
        mill: { sub: true, fill: [], line: [], mark: [304, 300, 52], hits: [[318, 278, 46], [285, 352, 30]] },
        steam: {
          fill: [puffPath(1096, 326, 8, 1), puffPath(1103, 306, 10.5, 2), puffPath(1113, 282, 13, 3), puffPath(1126, 258, 11, 4)],
          line: [puffPath(1096, 326, 8, 1), puffPath(1103, 306, 10.5, 2), puffPath(1113, 282, 13, 3), puffPath(1126, 258, 11, 4),
            'M1098 316C1101 312 1106 313 1108 316M1110 292C1114 288 1120 289 1121 293M1121 268C1126 264 1132 265 1134 269'],
          mark: [1108, 300, 40]
        },
        smoke: {
          fill: [puffPath(850, 324, 8, 5), puffPath(855, 302, 10, 6), puffPath(864, 278, 12, 7), puffPath(872, 254, 10, 8)],
          line: ['M849 338C842 327 856 319 850 307C844 295 860 289 856 277C852 266 866 259 870 249',
            puffPath(850, 324, 8, 5), puffPath(855, 302, 10, 6), puffPath(864, 278, 12, 7), puffPath(872, 254, 10, 8),
            hatch(850, 324, 7, 2.6, true) + hatch(855, 302, 9, 2.6, true) + hatch(864, 278, 11, 2.6, true) + hatch(872, 254, 9, 2.8, false)],
          hatchLast: true,   // (the last line is the soot hatching: drawn thinner)
          mark: [858, 292, 48]
        },
        lamp: { fill: [], line: [], mark: [826, 381, 20] },
        shutter: {
          fill: ['M1044 382H1080V430H1044Z'],
          line: ['M1043 381H1081V431H1043Z', 'M1062 381V431',
            'M1046 387H1060M1046 392H1060M1046 397H1060M1046 402H1060M1046 407H1060M1046 412H1060M1046 417H1060M1046 422H1060M1046 427H1060',
            'M1064 387H1078M1064 392H1078M1064 397H1078M1064 402H1078M1064 407H1078M1064 412H1078M1064 417H1078M1064 422H1078M1064 427H1078',
            'M1043 389H1049M1043 423H1049M1081 389H1075M1081 423H1075', 'M1038 433H1086',
            'M1029 392H1040M1031 405H1041M1028 418H1039M1084 394H1094M1086 407H1095M1083 420H1093'],
          mark: [1062, 406, 40]
        },
        cart: {
          fill: ['M880 480L954 480L949 500L885 500Z', 'M884 478H950V462H884Z'],
          line: ['M880 480L954 480L949 500L885 500Z', 'M883 487L952 487M884 494L950 494', 'M899 480V500M916 480V500M933 480V500',
            // the firewood: split logs stacked on the bed, their cut ends towards the narrow house
            'M888 474A4.5 4 0 1 1 888.1 474ZM897 474A4.5 4 0 1 1 897.1 474ZM906 474A4.5 4 0 1 1 906.1 474ZM892.5 466A4.5 4 0 1 1 892.6 466ZM901.5 466A4.5 4 0 1 1 901.6 466Z',
            'M888 470H946M897 470H948M906 470H947M893 462H944M902 462H946M888 478H946',
            'M886 474L889 472M895 475L898 473M904 474L907 472M891 466L894 464',
            'M907 505A11 11 0 1 1 885 505A11 11 0 1 1 907 505ZM896 494V516M885 505H907M888 497L904 513M904 497L888 513',
            'M947 505A11 11 0 1 1 925 505A11 11 0 1 1 947 505ZM936 494V516M925 505H947M928 497L944 513M944 497L928 513',
            'M884 492L850 510M884 497L852 513', 'M880 517H960'],
          mark: [905, 490, 54]
        },
        chalk: {
          sub: true, chalk: true,
          fill: [],
          line: ['M823 486.5A5.6 5.6 0 1 1 823 486.4', 'M810.5 490.5L823.8 482.6', 'M812 495L815 494.6M818 496L821 495.4'],
          mark: [817, 489, 20]
        },
        hooded: { fill: [], line: [], mark: [817, 494, 24] }
      };
      // the changes as SVG markup, in engraving units (the wall and the reward's small city share it); `lit` draws the lamp as
      // it shines (the reward), the wall's own lamp is drawn by cityTick
      const changesMarkup = (lit) => Object.keys(CHANGE_ART).map((c) => {
        const a = CHANGE_ART[c], n = a.line.length;
        return '<g class="camera-change-art' + (a.sub ? ' is-sub' : '') + (a.chalk ? ' is-chalk' : '') + '" data-change="' + c + '">'
          + a.fill.map((d) => '<path class="camera-pencil-fill' + (c === 'smoke' ? ' is-soot' : c === 'steam' ? ' is-steam' : '') + '" d="' + d + '"/>').join('')
          + a.line.map((d, i) => '<path class="camera-pencil' + (a.hatchLast && i === n - 1 ? ' is-hatch' : '') + '" d="' + d + '"/>').join('')
          + (c === 'lamp' && lit ? '<rect class="camera-lamp-pane" x="822" y="372" width="9" height="17"/>' : '') + '</g>';
      }).join('');
      // a ring drawn by hand round a change: a little out of round, and its end runs past its start
      const handRing = (x, y, r) => {
        const pts = [];
        for (let i = 0; i <= 40; i++) {
          const t = -0.5 + i / 40 * (Math.PI * 2 + 0.55), k = 1 + 0.05 * Math.sin(3 * t + 0.7) + 0.02 * i / 40;
          pts.push((x + Math.cos(t) * r * k).toFixed(1) + ' ' + (y + Math.sin(t) * r * 0.86 * k).toFixed(1));
        }
        return 'M' + pts.join('L');
      };
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const HOWTO_KEY = 'order_camera_howto', CINE_INTRO = 'order_camera_cine_intro';
      const KEYS = {
        done: 'order_camera_obscura_completed',
        fails: 'order_camera_obscura_fails',
        found: 'order_camera_obscura_found',     // (the first game's four changes: read once, to carry an old save over)
        sun: 'order_camera_obscura_signal_mirror',   // the Desert signal mirror at the window: 'used' (or 'not_now', 'not_now_2' after a "Not now")
        act: 'order_camera_act',                 // '2' once the camera is set up, '3' once every change is found
        finds: 'order_camera_finds',             // the changes she has seen, as a JSON list of CHANGE ids
        zones: 'order_camera_zones'              // the zones she has brought into focus in Act I, as a JSON list
      };
      const NODE = 41;
      const NS = 'http://www.w3.org/2000/svg';
      const W = CITY.width, H = CITY.height;
      const SHARP_DEG = 7;          // how far from upright the picture still counts as sharp
      const SUN_SHARP_DEG = 12;     // ...and with more sun through the lens (the signal mirror at the window)
      const sunlit = () => get(KEYS.sun) === 'used';
      const sharpDeg = () => (sunlit() ? SUN_SHARP_DEG : SHARP_DEG);
      const START_DEG = 180;        // the wall shows the city upside down, like the page

      // ---- The three zones the hole can be aimed at (bands of the wall, in city units) and the focus each wants (0 near, 100 far)
      const ZONES = {
        sky: { label: 'Sky', name: 'the sky', y: [69, 297], focus: 84 },
        roofs: { label: 'Roofs', name: 'the roofs', y: [229, 430], focus: 52 },
        street: { label: 'Street', name: 'the street', y: [420, 544], focus: 22 }
      };
      const ZONE_ORDER = ['sky', 'roofs', 'street'];
      // The aperture: a wide hole lets in light but keeps a thin slice of the city sharp; a narrow one the other way round
      const APERTURE = [
        { name: 'wide', light: 1, tol: 3 },
        { name: 'middle', light: 0.78, tol: 5 },
        { name: 'narrow', light: 0.56, tol: 8 }
      ];
      const SUB_LIGHT = 0.6, ANY_LIGHT = 0.35;   // the light the small changes need, and anything at all

      // ---- What changed since the page was drawn, as Silvia meets each one. zone: where it is counted (hints); kind: plain,
      // sub (small: needs good light) or brief (comes and goes); to: the hearth it points at ('d' the narrow house, 'c' the house
      // with the shutters); react: a short line from Hermes or Aurelia on the radio when she finds it
      const CHANGES = {
        flag: { zone: 'sky', kind: 'plain', chip: 'A flag on the clock tower',
          text: 'A flag flies from the top of the clock tower. On the page the spire is bare.',
          react: { who: 'Hermes', text: 'A flag on the clock tower. Somebody climbed a long way for that.' } },
        pigeons: { zone: 'sky', kind: 'sub', chip: 'Pigeons on the dome',
          text: 'Four pigeons sit on the ring under the little lantern of the dome. The page has not one bird.',
          react: { who: 'Aurelia', text: 'Pigeons on my dome. I never drew a single bird in that city.' } },
        bell: { zone: 'sky', kind: 'sub', chip: 'The bell is gone',
          text: 'The belfry of the clock tower stands empty. On the page a bell hangs there.',
          react: { who: 'Hermes', text: 'No bell in the belfry. Who steals a bell? And who carries it home?' } },
        mill: { zone: 'roofs', kind: 'sub', fire: true, chip: 'A cold chimney by the mill',
          text: 'The chimney of the house by the mill is cold. On the page its smoke curls up into the sky.',
          react: { who: 'Aurelia', text: 'The hearth by the mill is cold. Yesterday it smoked. I drew every curl.' } },
        steam: { zone: 'roofs', kind: 'plain', fire: true, to: 'c', chip: 'White smoke over the shutters house',
          text: 'A new fire: thick white smoke over the house with the shutters. On the page that chimney is cold.',
          react: { who: 'Hermes', text: 'A new fire on the house with the shutters. White smoke, soft as washing day.' } },
        smoke: { zone: 'roofs', kind: 'plain', fire: true, to: 'd', chip: 'Dark smoke by the market',
          text: 'A new fire: dark smoke, spitting sparks, over a narrow house by the market. On the page that chimney is cold.',
          react: { who: 'Aurelia', text: 'Another new fire by the market. That smoke is dark, and it spits.' } },
        lamp: { zone: 'roofs', kind: 'brief', to: 'd', chip: 'A lamp blinking by day',
          text: 'A lamp blinks three times in a high window by the market, in broad daylight. On the page that window is dark.',
          react: { who: 'Hermes', text: 'A lamp, blinking, at midday. Nobody needs a lamp at midday. Unless it is a signal.' } },
        shutter: { zone: 'roofs', kind: 'plain', to: 'c', chip: 'Shutters closed by day',
          text: 'The shutters of that window are closed. On the page they stand wide open.',
          react: { who: 'Aurelia', text: 'Shutters shut that I drew open. Somebody wants that room dark.' } },
        cart: { zone: 'street', kind: 'plain', to: 'd', chip: 'A cart of firewood',
          text: 'A cart piled with firewood stands by the market stalls, its shafts towards the narrow house. The page has no cart.',
          react: { who: 'Hermes', text: 'A whole cart of firewood. Somebody plans a long, warm stay.' } },
        chalk: { zone: 'street', kind: 'sub', to: 'd', chip: 'A sign on a narrow door',
          text: 'A circle with a line across it, chalked on a narrow door by the market: the sign of the Ashes. On the page the door is plain.',
          react: { who: 'Hermes', text: 'The split circle. The Ashes’ sign, Silvia, the same as on the gate of masks.' } },
        hooded: { zone: 'street', kind: 'brief', to: 'd', chip: 'A hooded figure',
          text: 'A hooded figure in grey hurries along the street and slips in at a narrow door by the market. Nobody walks on the page.',
          react: { who: 'Aurelia', text: 'Grey hood, quick feet, no wasted steps. That one knew exactly which door.' } }
      };
      const CHANGE_ORDER = ['flag', 'pigeons', 'bell', 'mill', 'steam', 'smoke', 'shutter', 'cart', 'chalk', 'hooded', 'lamp'];
      const TOTAL = CHANGE_ORDER.length;
      // The three fires of Act III: [place, chimney (engraving units), what Silvia calls it]
      const HEARTHS = {
        house_b: { name: 'the market lodge', at: [929, 330] },
        house_c: { name: 'the house with the shutters', at: [1094, 338] },
        house_d: { name: 'the narrow house by the market', at: [849, 342] }
      };
      const HEARTH_ORDER = ['house_b', 'house_c', 'house_d'];
      const placeById = {};
      CITY.places.forEach((p) => { placeById[p.id] = p; });
      // engraving units <-> city units
      const toCity = (x, y) => [x * EK + EX, y * EK + EY];
      const toEng = (x, y) => [(x - EX) / EK, (y - EY) / EK];

      const el = {
        close: $('btn-close-camera'), speaker: $('camera-speaker'), svg: $('camera-city'), ring: $('camera-ring'), knob: $('camera-ring-knob'),
        ringHelp: $('camera-ring-help'), feedback: $('camera-feedback'), changes: $('camera-changes'), hint: $('camera-hint'),
        victory: $('camera-victory'), victoryText: $('camera-victory-text'), fragment: $('camera-fragment-svg'),
        done: $('btn-camera-reward'), dispatch: $('camera-dispatch-text'),
        stage: $('camera3d-stage'), stage3d: $('camera3d-canvas'), subtitle: $('camera3d-subtitle'), fade: $('camera3d-fade'),
        status: $('camera3d-status'), howto: $('camera3d-howto'), help: $('btn-camera-howto'), picture: $('camera3d-picture'),
        part2: $('camera-part2'), part3: $('camera-part3'), setup: $('camera-setup'), hearths: $('camera-hearths'), clues: $('camera-clues'),
        accuse: $('btn-camera-accuse'), caseNote: $('camera-case-note')
      };

      const isDone = () => get(KEYS.done) === 'true';
      const readList = (k) => { try { const v = JSON.parse(get(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
      // the changes she has seen. An old save (the first game: flag, cart, shutter) is carried over once; a won save has them all
      const found = () => {
        if (isDone()) return CHANGE_ORDER.slice();
        if (get(KEYS.finds) == null) {
          const old = readList(KEYS.found).filter((c) => ['flag', 'cart', 'shutter'].indexOf(c) >= 0);
          if (old.length) set(KEYS.finds, JSON.stringify(old));
        }
        return readList(KEYS.finds).filter((c, i, l) => CHANGE_ORDER.indexOf(c) >= 0 && l.indexOf(c) === i);
      };
      const remember = (change) => {
        const list = found();
        if (list.indexOf(change) < 0) { list.push(change); set(KEYS.finds, JSON.stringify(list)); }
      };
      const zonesSet = () => readList(KEYS.zones).filter((z) => ZONES[z]);
      // the act she is in: 1 set up the camera, 2 find the changes, 3 name the hideout (and 3 once won)
      const act = () => {
        if (isDone()) return 3;
        const a = parseInt(get(KEYS.act) || '1', 10) || 1;
        if (a < 3 && found().length >= TOTAL) return 3;
        return Math.max(1, Math.min(3, a));
      };
      const fails = () => parseInt(get(KEYS.fails) || '0', 10) || 0;

      // Hints climb three levels (hub/js/hint-ladder.js). Two ladders: the city (Acts I and II; note 1 is the one the Field
      // Wire gives at step 37, so it is only a nudge about setting up) and the case (Act III). The second note of the city
      // points at a zone, chosen when it is written; no note names the house or lists the changes.
      const zoneToWork = () => {
        if (act() === 1) { const done = zonesSet(); const z = ZONE_ORDER.find((k) => done.indexOf(k) < 0); if (z) return z; }
        const list = found();
        const hoodDone = list.indexOf('hooded') >= 0;
        let best = 'roofs', most = -1;
        ZONE_ORDER.forEach((z) => { const n = CHANGE_ORDER.filter((c) => CHANGES[c].zone === z && list.indexOf(c) < 0 && (hoodDone || c !== 'lamp')).length; if (n > most) { most = n; best = z; } });
        return best;
      };
      const cityTexts = [
        'The page hangs upside down, and so does the wall. Turn the lens first. Then each part of the city wants its own focus: far things one way, near things the other.',
        '',
        'Watch the street and the roofs closely: people come and go, windows wake. And the small things only show in full sun.'
      ];
      const zoneText = () => (act() === 1
        ? 'Aim the hole at ' + ZONES[zoneToWork()].name + ' and turn the draw tube slowly, all the way through, until that part of the wall snaps sharp.'
        : 'Aim the hole at ' + ZONES[zoneToWork()].name + ' again, Silvia, and give it time and sun. That part of the wall is not finished with you yet.');
      cityTexts[1] = zoneText();
      // (the case's notes are defined first, so the city's stand right under the notice: the anchor takes each new box next to it)
      const caseHints = window.EclipseHints.define({
        id: 's21-case', station: 'Station 21', title: 'the three fires', group: 'stage',
        anchor: el.feedback, solved: isDone, active: () => act() === 3,
        texts: [
          'Three fires, Silvia. Read your page again: it tells you what kind of fire to look for, and where to look beneath it.',
          'One fire burned yesterday too. Of the two new ones, look at the colour of the smoke, and at what happened at the doors below.',
          'Make your case with what you saw at a door and at a window, not on a roof or in the sky.'
        ]
      });
      const cityHints = window.EclipseHints.define({
        id: 's21-city', station: 'Station 21', title: 'the city on the wall', group: 'stage',
        anchor: el.feedback, solved: isDone, active: () => act() < 3,
        texts: cityTexts,
        onLevel: (n) => { if (n === 2) cityTexts[1] = zoneText(); }
      });

      // ---- the city on the wall ----
      let angle = START_DEG;
      let drawn = false;
      const mk = (tag, attrs, parent) => {
        const n = document.createElementNS(NS, tag);
        Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
        if (parent) parent.appendChild(n);
        return n;
      };
      const pathOf = (pts, closed) => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + (closed ? ' Z' : '');
      // ---- The people of the city, drawn in the engraving's pencil, standing on (0, 0) (their feet); 36 units is a grown person
      const FIGURES = {
        hooded: { line: ['M-7.5 0C-8.5 -9 -8 -19 -6 -25C-6.5 -31 -3.5 -36 0 -36C3.5 -36 6.5 -31 6 -25C8 -19 8.5 -9 7.5 0Z',
          'M-2.8 -29C-2.8 -33 2.8 -33 2.8 -29C2.8 -26.5 -2.8 -26.5 -2.8 -29Z', 'M-3 -22L-4.5 -2M1 -22L1 -1M4 -20L5 -3',
          hatch(0, -29.5, 2.8, 1.1, true), 'M3 -18L7 -12M3.5 -12L7.5 -6M4 -6L7.5 -1'], fill: 'M-7.5 0C-8.5 -9 -8 -19 -6 -25C-6.5 -31 -3.5 -36 0 -36C3.5 -36 6.5 -31 6 -25C8 -19 8.5 -9 7.5 0Z' },
        woman: { line: ['M3 -31A3 3 0 1 1 3 -31.1', 'M-3 -27L-7 0H7L3 -27Z', 'M3 -22L8 -15', 'M5 -15H12L11 -10H6Z', 'M-4 -18L-5 -6M0 -20V-3'],
          fill: 'M-3 -27L-7 0H7L3 -27Z' },
        man: { line: ['M3 -31A3 3 0 1 1 3 -31.1', 'M-4 -27.5L-5 -12L-4 0M4 -27.5L5 -12L4 0M-4 -27.5H4M-5 -12H5', 'M-4.5 -34H4.5M-2.5 -34V-37.5H2.5V-34',
          'M-4 -24L-8 -14M4 -24L8 -14'], fill: 'M-4 -27.5L-5 -12L-4 0H4L5 -12L4 -27.5Z' },
        lamplighter: { line: ['M3 -31A3 3 0 1 1 3 -31.1', 'M-4 -27.5L-5 -12L-4 0M4 -27.5L5 -12L4 0M-4 -27.5H4M-5 -12H5', 'M-4.5 -34H4.5M-2.5 -34V-37.5H2.5V-34',
          'M4 -24L9 -19', 'M6 -15L16 -62M14 -62H19V-58'], fill: 'M-4 -27.5L-5 -12L-4 0H4L5 -12L4 -27.5Z' }
      };
      const figureMarkup = (kind) => {
        const f = FIGURES[kind];
        return '<path class="camera-pencil-fill" d="' + f.fill + '"/>' + f.line.map((d) => '<path class="camera-pencil is-figure" d="' + d + '"/>').join('')
          + '<path class="camera-pencil is-figure camera-feet" d="M-2 0L-3 3M2 0L3 3"/>';
      };
      // a cloud as the engraver draws one: a row of puffs with a few strokes of shade under it
      const cloudMarkup = (seed) => {
        const puffs = [[-40, 6, 16], [-14, -6, 24], [18, -2, 21], [44, 8, 15]];
        return puffs.map(([x, y, r], i) => '<path class="camera-pencil-fill is-cloud" d="' + puffPath(x, y, r, seed + i) + '"/>').join('')
          + puffs.map(([x, y, r], i) => '<path class="camera-pencil is-cloud" d="' + puffPath(x, y, r, seed + i) + '"/>').join('')
          + '<path class="camera-pencil is-cloud is-hatch" d="M-48 22H58M-40 27H46M-26 32H30"/>';
      };
      const live = { hooded: null, folk: [], birds: null, clouds: [], lamp: null, band: null, dim: null, embers: null, hearths: null };
      function drawCity() {
        if (drawn || !el.svg) return;
        drawn = true;
        el.svg.innerHTML = '<defs><radialGradient id="camera-lamp-glow"><stop offset="0" stop-color="#fff4c8" stop-opacity="0.95"/><stop offset="0.45" stop-color="#ffd98a" stop-opacity="0.45"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>'
          + '<linearGradient id="camera-band-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="1"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>'
          + '<linearGradient id="camera-band-bot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="1"/></linearGradient></defs>';
        mk('rect', { x: -40, y: 0, width: W + 80, height: H, class: 'camera-wall-bg' }, el.svg);   // the wall is a little wider than the picture
        const turn = mk('g', { id: 'camera-turn' }, el.svg);
        const scene = mk('g', { class: 'camera-scene' }, turn);
        mk('rect', { x: 0, y: 0, width: W, height: H, class: 'camera-sky' }, scene);
        // the engraving of the page, upright, the new things in the same pencil, and the life of the city over it
        const eng = mk('g', { class: 'camera-engraving', transform: 'translate(' + EX.toFixed(2) + ' ' + EY + ') scale(' + EK + ')' }, scene);
        eng.innerHTML = '<g class="camera-clouds" aria-hidden="true">' + [0, 1].map((i) => '<g class="camera-cloud" data-i="' + i + '">' + cloudMarkup(11 + i * 7) + '</g>').join('') + '</g>'
          + '<image class="camera-engraving-img" href="' + ENGRAVING.light + '" x="0" y="' + ENGRAVING.crop[0] + '" width="' + ENGRAVING.w
          + '" height="' + (ENGRAVING.crop[1] - ENGRAVING.crop[0]) + '" preserveAspectRatio="none"/>' + changesMarkup()
          + '<g class="camera-lamp" aria-hidden="true"><circle cx="826.5" cy="380.5" r="17" fill="url(#camera-lamp-glow)"/><rect class="camera-lamp-pane" x="822" y="372" width="9" height="17"/></g>'
          + '<g class="camera-embers" aria-hidden="true">' + [0, 1, 2, 3, 4].map((k) => '<circle class="camera-ember" cx="' + (847 + (k % 3) * 3) + '" cy="' + (334 - k * 2) + '" r="1.3" style="animation-delay:' + (-k * 0.37).toFixed(2) + 's"/>').join('') + '</g>'
          + '<g class="camera-life" aria-hidden="true">'
          + '<g class="camera-birds">' + [0, 1, 2].map((k) => '<path class="camera-pencil is-figure" d="M' + (k * 16) + ' ' + (k % 2 * 7) + 'q4 -4 7 0q3 -4 7 0"/>').join('') + '</g>'
          + ['woman', 'man', 'lamplighter'].map((k) => '<g class="camera-walker" data-kind="' + k + '"><g class="camera-walker-body">' + figureMarkup(k) + '</g></g>').join('')
          + '<g class="camera-walker is-hooded" data-kind="hooded"><g class="camera-walker-body">' + figureMarkup('hooded') + '</g></g></g>'
          + '<g class="camera-marks"></g><g class="camera-sparks"></g><g class="camera-hearth-marks"></g>';
        live.clouds = Array.prototype.slice.call(eng.querySelectorAll('.camera-cloud'));
        live.lamp = eng.querySelector('.camera-lamp');
        live.embers = eng.querySelector('.camera-embers');
        live.birds = eng.querySelector('.camera-birds');
        live.folk = Array.prototype.slice.call(eng.querySelectorAll('.camera-walker:not(.is-hooded)'));
        live.hooded = eng.querySelector('.camera-walker.is-hooded');
        CITY.smoke.forEach((s, i) => {
          for (let k = 0; k < 3; k++) {
            const puff = mk('circle', { cx: s.x + (k % 2 ? 6 : -4), cy: s.y - 8 - k * 15, r: 5 + k * 2.4, class: 'camera-smoke' + (i === 1 ? ' is-steam' : i === 2 ? ' is-new is-soot' : '') }, scene);
            puff.style.animationDelay = (-(i * 1.3 + k * 1.1)) + 's';
          }
        });
        // the band of the wall the hole is aimed at: the rest of the city sinks into the dark (two shades, soft at their edges)
        const band = mk('g', { class: 'camera-band', 'aria-hidden': 'true' }, scene);
        live.band = {
          topSolid: mk('rect', { x: -900, width: W + 1800, class: 'camera-band-shade' }, band),
          topSoft: mk('rect', { x: -900, width: W + 1800, height: 44, fill: 'url(#camera-band-top)', class: 'camera-band-soft' }, band),
          botSoft: mk('rect', { x: -900, width: W + 1800, height: 44, fill: 'url(#camera-band-bot)', class: 'camera-band-soft' }, band),
          botSolid: mk('rect', { x: -900, width: W + 1800, class: 'camera-band-shade' }, band),
          y: ZONES.sky.y.slice()
        };
        // the cloud's shadow: the whole picture dims
        live.dim = mk('rect', { x: -900, y: -900, width: W + 1800, height: H + 1800, class: 'camera-dim', 'aria-hidden': 'true' }, scene);
        // Act III: the three fires, each a button
        live.hearths = eng.querySelector('.camera-hearth-marks');
        HEARTH_ORDER.forEach((id) => {
          const h = HEARTHS[id], g = mk('g', { class: 'camera-hearth', 'data-hearth': id, tabindex: '-1', role: 'button', 'aria-label': 'The fire over ' + h.name }, live.hearths);
          mk('circle', { cx: h.at[0], cy: h.at[1] - 26, r: 34, class: 'camera-hearth-hit' }, g);
          mk('path', { d: handRing(h.at[0], h.at[1] - 26, 30), class: 'camera-hearth-ring', pathLength: '100' }, g);
          g.addEventListener('click', (e) => { e.stopPropagation(); chooseHearth(id); });
          g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chooseHearth(id); } });
        });
        // the places, for the keyboard: Tab to one and Enter looks closely there (her mouse or finger points anywhere)
        const spots = mk('g', { class: 'camera-spots' }, scene);
        const area = (p) => (p.box[2] - p.box[0]) * (p.box[3] - p.box[1]);
        CITY.places.slice().sort((a, b) => area(b) - area(a)).forEach((p) => {   // the small places go on top
          const b = p.box;
          const spot = mk('rect', { x: b[0], y: b[1], width: b[2] - b[0], height: b[3] - b[1], class: 'camera-spot', 'data-place': p.id,
            tabindex: '0', role: 'button', 'aria-label': 'Look closely at ' + p.name }, spots);
          spot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(p.id); } });
        });
        mk('path', { d: pathOf([[-32, 8], [W + 32, 8], [W + 32, H - 8], [-32, H - 8]], true), class: 'camera-wall-edge' }, el.svg);
        // her mouse or finger on the wall: on a small screen the first touch brings that part closer; then it points there
        el.svg.addEventListener('click', (e) => {
          if (e.target.closest && e.target.closest('.camera-hearth')) return;
          if (isDone() || act() === 3) { if (zoom.on) unzoom(); return; }
          if (e.detail !== 0 && !zoom.on && zoomy() && sharp()) { zoomAt(e); return; }
          pointAtScreen(e.clientX, e.clientY);
        });
        drawMarks();
        if (!engImg.src) engImg.src = ENGRAVING.light;   // for the 3D room's own copy of the picture
      }
      // The rings round the changes Silvia has seen (the fire's only once the hideout is found); a new one draws itself in
      function drawMarks(fresh) {
        const g = el.svg && el.svg.querySelector('.camera-marks');
        if (!g) return;
        const list = found();
        g.textContent = '';
        CHANGE_ORDER.forEach((c) => {
          if (list.indexOf(c) < 0) return;
          const m = CHANGE_ART[c].mark;
          mk('path', { d: handRing(m[0], m[1], m[2]), pathLength: '100', class: 'camera-mark' + (c === 'smoke' ? ' is-fire' : '') + (c === fresh && !reduced() ? ' is-new' : '') }, g);
        });
      }
      // a small burst of light where a change has just been seen
      function sparkAt(change) {
        const g = el.svg && el.svg.querySelector('.camera-sparks');
        if (!g || reduced()) return;
        const m = CHANGE_ART[change].mark, at = mk('g', { transform: 'translate(' + m[0] + ' ' + m[1] + ')' }, g), s = mk('g', { class: 'camera-spark' }, at);
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4 + 0.2, r0 = m[2] * 0.35, r1 = m[2] * (i % 2 ? 0.8 : 1.15);
          mk('path', { d: 'M' + (Math.cos(a) * r0).toFixed(1) + ' ' + (Math.sin(a) * r0).toFixed(1) + 'L' + (Math.cos(a) * r1).toFixed(1) + ' ' + (Math.sin(a) * r1).toFixed(1) }, s);
        }
        mk('circle', { r: (m[2] * 0.22).toFixed(1) }, s);
        setTimeout(() => at.remove(), 1300);
      }

      // ---- On a small or touch screen the first touch on the sharp picture brings that part of the city closer; the
      // second points. A touch outside the places, the button or a turn of the lens gives back the whole city ----
      const VB0 = [-40, 0, 1280, 640], ZOOM = 2.4;
      const zoom = { on: false, vb: VB0.slice(), raf: 0, btn: null };
      const zoomy = () => !!((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (el.picture && el.picture.getBoundingClientRect().width < 560));
      function viewTo(target, instant, ms) {
        cancelAnimationFrame(zoom.raf);
        const from = zoom.vb.slice(), t0 = performance.now(), dur = instant || reduced() ? 0 : (ms || 420);
        const step = (now) => {
          const u = dur ? Math.min(1, (now - t0) / dur) : 1, e = ms ? u * u * (3 - 2 * u) : 1 - Math.pow(1 - u, 3);
          zoom.vb = from.map((v, i) => v + (target[i] - v) * e);
          if (el.svg) el.svg.setAttribute('viewBox', zoom.vb.map((v) => v.toFixed(1)).join(' '));
          if (u < 1) zoom.raf = requestAnimationFrame(step);
        };
        step(t0);
      }
      function zoomAt(e) {
        if (!el.svg || !el.svg.getScreenCTM) return;
        const m = el.svg.getScreenCTM();
        if (!m) return;
        const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
        const w = VB0[2] / ZOOM, h = VB0[3] / ZOOM, vb = zoom.vb;
        zoom.on = true;
        // anchored at the finger: what was under it stays under it, so a second touch on the same spot points at it
        viewTo([clamp(pt.x - (pt.x - vb[0]) / ZOOM, VB0[0], VB0[0] + VB0[2] - w), clamp(pt.y - (pt.y - vb[1]) / ZOOM, 0, VB0[3] - h), w, h]);
        if (el.picture) el.picture.classList.add('is-zoomed');
        zoomButton(true);
        cue('tick', { f: 2600, v: 0.05 });
        if (el.ringHelp) el.ringHelp.textContent = 'Closer. Touch a place to point at it, or the edge of the picture to see the whole city.';
      }
      function unzoom(instant) {
        // (not zoomed by her, but the picture may still stand close after the finale: an instant reset gives the whole city back)
        if (!zoom.on) { if (instant && zoom.vb.some((v, i) => v !== VB0[i])) viewTo(VB0, true); return; }
        zoom.on = false;
        viewTo(VB0, instant);
        if (el.picture) el.picture.classList.remove('is-zoomed');
        zoomButton(false);
        if (el.ringHelp && !instant) el.ringHelp.textContent = sharpHelp();
      }
      function zoomButton(show) {
        if (!zoom.btn && show && el.picture && el.picture.parentNode) {
          zoom.btn = document.createElement('button');
          zoom.btn.type = 'button';
          zoom.btn.className = 'camera3d-unzoom';
          zoom.btn.textContent = '⤢ The whole city';
          zoom.btn.addEventListener('click', () => unzoom());
          el.picture.parentNode.insertBefore(zoom.btn, el.picture.nextSibling);
        }
        if (!zoom.btn) return;
        zoom.btn.classList.toggle('is-on', !!show);
        zoom.btn.tabIndex = show ? 0 : -1;
        placeZoomButton();
      }
      function placeZoomButton() {
        if (!zoom.btn || !el.picture) return;
        // just above the picture's top left corner, so it covers none of the city
        zoom.btn.style.left = (el.picture.offsetLeft + 4) + 'px';
        zoom.btn.style.top = Math.max(4, el.picture.offsetTop - 34) + 'px';
      }
      // The finale: the picture glides slowly up to the narrow house while a column of smoke climbs from its chimney, and
      // only then does Aurelia cross the beam (sceneFound waits FINALE_MS for it). Her finger's own zoom is let go first.
      const FINALE_MS = 2800;
      function finale() {
        const c = CITY.smoke[2], g = el.svg && el.svg.querySelector('.camera-scene');
        if (g && !g.querySelector('.camera-smoke-col')) {
          const col = mk('g', { class: 'camera-smoke-col', 'aria-hidden': 'true' }, g);
          for (let k = 0; k < 7; k++) {
            const puff = mk('circle', { cx: c.x + (k % 2 ? 3 : -3), cy: c.y - 6, r: 6 }, col);
            puff.style.animationDelay = (k * 0.38).toFixed(2) + 's';
          }
        }
        if (el.svg) el.svg.classList.add('is-finale');
        zoom.on = false;
        if (el.picture) el.picture.classList.remove('is-zoomed');
        zoomButton(false);
        if (reduced()) return;
        const w = VB0[2] / 2.1, h = VB0[3] / 2.1;
        viewTo([clamp(c.x - w / 2, VB0[0], VB0[0] + VB0[2] - w), clamp(c.y - h * 0.38, 0, VB0[3] - h), w, h], false, FINALE_MS - 300);
      }
      const sharpHelp = () => (act() >= 3 ? 'Upright and sharp. Choose a fire, then two things you saw.'
        : !inFocus() ? 'Upright. Now turn the draw tube until ' + ZONES[aim].name + ' ' + (aim === 'roofs' ? 'come' : 'comes') + ' sharp.'
          : zoomy() ? 'Sharp. Touch the picture to bring that part closer, then point.' : 'Sharp. Point at whatever changed since the page was drawn.');
      // The picture turns about the middle of the wall and shrinks just enough to stay whole
      const deviation = () => Math.min(angle, 360 - angle);
      const sharp = () => deviation() <= sharpDeg();

      // ---- The camera's other two hands: the hole is aimed at one band of the city (aim), the draw tube brings it into
      // focus (0 near … 100 far), and the aperture (ap, an index into APERTURE) trades light for an easier focus ----
      let aim = 'sky', focus = 50, ap = 1, revealed = false;
      const focusErr = () => Math.abs(focus - ZONES[aim].focus);
      const inFocus = () => act() >= 3 || focusErr() <= APERTURE[ap].tol;
      const clear = () => sharp() && inFocus();
      // ---- The city clock: clouds, the lamp that blinks, the hooded walker, the townsfolk. Its own time, in seconds since the
      // room opened (frozen by the tests); never tied to the 3D frame, so it runs without WebGL too ----
      const city = { t0: 0, frozen: null, raf: 0, lastDraw: 0, b: -1, cloudSeen: false, dimSeen: false, hoodT0: Infinity, hoodEnter: null, lampT0: Infinity };
      const lowPower = () => (navigator.hardwareConcurrency || 4) <= 4;
      const cityTime = () => (city.frozen != null ? city.frozen : (performance.now() - city.t0) / 1000 + 3);
      // the sun: 33 s bright, 4 s fading, 14 s under a cloud, 4 s back (a loop of 55 s)
      const sunAt = (t) => { const p = ((t % 55) + 55) % 55; return p < 33 ? 1 : p < 37 ? 1 - 0.5 * (p - 33) / 4 : p < 51 ? 0.5 : 0.5 + 0.5 * (p - 51) / 4; };
      const brightness = (t) => sunAt(t == null ? cityTime() : t) * APERTURE[ap].light * (sunlit() ? 1.3 : 1);
      // Once Act II begins, the hooded figure patrols along the street until Silvia spots her. Clicking her sends her slipping
      // through the narrow door, and only then does the signal lamp in the high window wake and blink every few seconds.
      const HOOD = { from: 460, to: 817, y: 517, patrolSpeed: 26, pauseEnd: 1.4, enterSpeed: 48, doorWait: 0.9, fadeDur: 0.9, firstAct2: 2, firstVisit: 1 };
      const HOOD_LEG = (HOOD.to - HOOD.from) / HOOD.patrolSpeed;
      const HOOD_HALF = HOOD_LEG + HOOD.pauseEnd;
      const HOOD_PER = HOOD_HALF * 2;
      const hoodedAt = (t) => {
        if (city.hoodEnter) {
          const e = city.hoodEnter, u = t - e.t0;
          if (u < 0) return { x: e.fromX, y: HOOD.y, op: 1, walking: false, dir: 1 };
          if (u < e.walkDur) return { x: e.fromX + (HOOD.to - e.fromX) * (u / e.walkDur), y: HOOD.y, op: 1, walking: true, dir: HOOD.to >= e.fromX ? 1 : -1 };
          const w = u - e.walkDur;
          if (w < HOOD.doorWait) return { x: HOOD.to, y: HOOD.y, op: 1, walking: false, dir: 1 };
          const f = w - HOOD.doorWait;
          if (f < HOOD.fadeDur) return { x: HOOD.to, y: HOOD.y, op: Math.max(0, 1 - f / HOOD.fadeDur), walking: false, dir: 1 };
          return null;
        }
        if (found().indexOf('hooded') >= 0 || !(t >= city.hoodT0)) return null;
        const elapsed = t - city.hoodT0;
        const u = ((elapsed % HOOD_PER) + HOOD_PER) % HOOD_PER;
        const op = Math.min(1, elapsed / 0.8);
        if (u < HOOD_LEG) return { x: HOOD.from + u * HOOD.patrolSpeed, y: HOOD.y, op, walking: true, dir: 1 };
        if (u < HOOD_HALF) return { x: HOOD.to, y: HOOD.y, op, walking: false, dir: 1 };
        if (u < HOOD_HALF + HOOD_LEG) return { x: HOOD.to - (u - HOOD_HALF) * HOOD.patrolSpeed, y: HOOD.y, op, walking: true, dir: -1 };
        return { x: HOOD.from, y: HOOD.y, op, walking: false, dir: -1 };
      };
      const LAMP_CYCLE = 8, LAMP_WIN = 4.0;   // once the hooded figure slips inside, blinks 3 times every 8 s
      const lampPhase = (t) => {
        if (!Number.isFinite(city.lampT0) || t < city.lampT0) return -1;
        const q = (t - city.lampT0) % LAMP_CYCLE;
        return q < LAMP_WIN ? q : -1;
      };
      const lampWindow = (t) => lampPhase(t) >= 0;
      const lampLit = (t) => { const p = lampPhase(t); return p >= 0 && p < 3 && Math.floor(p * 2) % 2 === 0; };
      // the townsfolk walk the street to and fro (engraving units): [kind, from, to, speed, phase]
      const FOLK = [['woman', 300, 1240, 21, 0], ['man', 1230, 280, 26, 14], ['lamplighter', 1200, 360, 15, 31]];
      const folkAt = (i, t) => {
        const f = FOLK[i], len = Math.abs(f[2] - f[1]), per = len / f[3] + 6, p = ((t + f[4]) % per + per) % per;
        if (p >= len / f[3]) return null;   // (a few seconds off the street between two walks)
        const dir = Math.sign(f[2] - f[1]);
        return { x: f[1] + dir * p * f[3], y: HOOD.y + (i === 1 ? 4 : i === 2 ? -2 : 1), dir };
      };

      function applyAngle() {
        const turn = $('camera-turn');
        const a = angle * Math.PI / 180, ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a));
        const k = Math.min(1, W / (W * ca + H * sa), H / (W * sa + H * ca));
        if (turn) turn.setAttribute('transform', 'translate(' + W / 2 + ' ' + H / 2 + ') rotate(' + angle + ') scale(' + k.toFixed(4) + ') translate(' + (-W / 2) + ' ' + (-H / 2) + ')');
        applyView();
        if (!sharp()) unzoom(true);
        if (el.knob) {
          const r = 46, c = 56;
          el.knob.setAttribute('cx', (c + r * Math.sin(a)).toFixed(2));
          el.knob.setAttribute('cy', (c - r * Math.cos(a)).toFixed(2));
        }
        if (el.ring) {
          el.ring.setAttribute('aria-valuenow', String(Math.round(angle) % 360));
          el.ring.setAttribute('aria-valuetext', sharp() ? 'upright and sharp' : (deviation() > 150 ? 'upside down and blurred' : 'turned ' + Math.round(angle) + ' degrees, blurred'));
        }
        if (el.ringHelp && !zoom.on) el.ringHelp.textContent = sharp() ? sharpHelp() : 'Blurred. Turn the lens until the city stands upright.';
        lensTurned();
        statusLine();
      }
      // What the wall shows now: blurred by the turn of the lens and by the focus, dark outside the band the hole is aimed at,
      // dimmer under a cloud or with a narrow aperture (the small changes fade first)
      let viewKey = '', bandY = null, zoneT = 0;
      function applyView() {
        if (!el.svg) return;
        const dev = deviation(), sd = sharpDeg(), sun = sunlit(), a3 = act() >= 3 || isDone();
        const b = a3 ? 1 : brightness(), err = a3 ? 0 : focusErr(), tol = APERTURE[ap].tol;
        // (with the signal mirror at the window the light is brighter, and the blur a little less)
        const rotBlur = dev <= sd ? 0 : (0.6 + 2.6 * Math.pow(dev / 180, 0.8)) * (sun ? 0.7 : 1);
        const focBlur = err <= tol ? 0 : Math.min(3.6, 0.45 + (err - tol) * 0.11);
        const blur = rotBlur + focBlur;
        const fl = (sun ? 'brightness(1.18) contrast(1.06)' : '') + (blur ? ' blur(' + blur.toFixed(2) + 'px)' : '');
        const key = fl + '|' + b.toFixed(2) + '|' + aim + '|' + a3;
        el.svg.classList.toggle('is-sharp', dev <= sd);
        el.svg.classList.toggle('is-focused', dev <= sd && err <= tol);
        el.svg.classList.toggle('is-sunlit', sun);
        el.svg.classList.toggle('is-case', a3);
        // the last stretch before upright: the picture quivers, more the closer it comes, then holds still when sharp
        const near = dev > sd && dev < 34 ? 1 - (dev - sd) / (34 - sd) : 0;
        el.svg.style.setProperty('--near', near.toFixed(3));
        el.svg.classList.toggle('is-near', near > 0);
        if (key !== viewKey) {
          viewKey = key;
          el.svg.style.filter = fl.trim() || 'none';
          // the small changes need good light: they fade before anything else does
          el.svg.style.setProperty('--sub', clamp((b - 0.38) / (SUB_LIGHT - 0.38), 0.08, 1).toFixed(2));
          if (live.dim) live.dim.style.opacity = clamp((1 - b) * 0.8, 0, 0.62).toFixed(3);
        }
        bandTo(a3 ? null : ZONES[aim].y, false);
        if (focusUi.el) focusUi.sync();
        zoneCheck();
      }
      // the band of light the hole throws: it glides to the zone she aims at (the rest of the wall sinks into the dark)
      let bandRaf = 0;
      function bandTo(y, instant) {
        if (!live.band) return;
        const want = y ? y.slice() : [-60, H + 60];
        if (!bandY || instant || reduced()) { bandY = want; drawBand(); return; }
        if (bandRaf || (Math.abs(bandY[0] - want[0]) < 0.5 && Math.abs(bandY[1] - want[1]) < 0.5)) { live.band.want = want; return; }
        live.band.want = want;
        const step = () => {
          const w = live.band.want;
          bandY = bandY.map((v, i) => v + (w[i] - v) * 0.2);
          if (Math.abs(bandY[0] - w[0]) < 0.5 && Math.abs(bandY[1] - w[1]) < 0.5) { bandY = w.slice(); bandRaf = 0; drawBand(); return; }
          drawBand();
          bandRaf = requestAnimationFrame(step);
        };
        bandRaf = requestAnimationFrame(step);
      }
      function drawBand() {
        const B = live.band, y0 = bandY[0], y1 = bandY[1];
        B.topSolid.setAttribute('y', -900); B.topSolid.setAttribute('height', Math.max(0, y0 - 44 + 900));
        B.topSoft.setAttribute('y', (y0 - 44).toFixed(1));
        B.botSoft.setAttribute('y', y1.toFixed(1));
        B.botSolid.setAttribute('y', (y1 + 44).toFixed(1)); B.botSolid.setAttribute('height', Math.max(0, H + 900 - y1));
      }
      // Act I: a zone is set once it has stood upright and in focus for half a second
      function zoneCheck() {
        if (isDone() || act() !== 1 || !clear() || zonesSet().indexOf(aim) >= 0 || modal.style.display === 'none') { clearTimeout(zoneT); zoneT = 0; return; }
        if (zoneT) return;
        const z = aim;
        zoneT = setTimeout(() => {
          zoneT = 0;
          if (aim !== z || !clear() || act() !== 1 || zonesSet().indexOf(z) >= 0) return;
          const list = zonesSet().concat([z]);
          set(KEYS.zones, JSON.stringify(list));
          cue('bell', { f: 523.25 * Math.pow(2, 4 * list.length / 12), v: 0.06, len: 1.4 });
          if (focusUi.el) { focusUi.el.classList.remove('is-click'); void focusUi.el.offsetWidth; focusUi.el.classList.add('is-click'); }
          if (list.length >= 3) { enterAct(2); return; }
          talk(ZONE_REACT[z], 's21-zone-' + z);
          feedback(ZONES[z].label + ' is sharp. ' + (3 - list.length) + ' more ' + (list.length === 2 ? 'part' : 'parts') + ' of the city to bring into focus.', 'ok');
          render();
        }, 450);
      }
      function setAngle(deg) {
        const before = sharp();
        angle = ((deg % 360) + 360) % 360;
        applyAngle();
        if (sharp() && !before && !detentSound(0) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (sharp() && !before && navigator.vibrate && zoomy()) { try { navigator.vibrate(14); } catch (e) {} }   // the click of the lens, felt in the hand
        if (sharp() !== before) sceneSharp(sharp());
        // the notice that the picture was blurred is out of date the moment it comes sharp
        if (sharp() && !before && el.feedback && el.feedback.classList.contains('is-error') && /still blurred/.test(el.feedback.textContent)) {
          feedback('', '');   // the status line and Hermes already say it is sharp; the shared notice (calm-panel.js) ignores an empty text, so it is put away here
          const toast = el.stage && el.stage.querySelector('.calm-toast');
          if (toast) toast.classList.remove('is-on');
        }
        if (sharp() && !before && !revealed && modal.style.display !== 'none') revealControls(true);
      }
      // Silvia's hand on the ring: a tick for every 15-degree notch it passes (higher as the picture nears upright), at most one every 80 ms
      let lastNotch = Math.floor(START_DEG / 15), lastTick = 0;
      function turnTo(deg) {
        setAngle(deg);
        const notch = Math.floor(angle / 15), t = performance.now();
        if (notch !== lastNotch && !sharp() && t - lastTick >= 80) { lastTick = t; cue('tick', { f: 3400 - 8 * deviation(), v: 0.07 }); }
        lastNotch = notch;
        seatCheck(true);
        lensLit();
      }
      if (el.ring) {
        let dragging = null;
        const fromPointer = (e) => {
          const r = el.ring.getBoundingClientRect();
          return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI;
        };
        el.ring.addEventListener('pointerdown', (e) => {
          if (isDone()) return;
          e.preventDefault();
          stopCoast();
          dragging = e.pointerId;
          try { el.ring.setPointerCapture(e.pointerId); } catch (err) {}
          el.ring.focus();
          turnTo(fromPointer(e));
        });
        const end = (e) => { if (dragging === e.pointerId) dragging = null; };
        el.ring.addEventListener('pointermove', (e) => {
          if (dragging !== e.pointerId) return;
          if (e.pointerType === 'mouse' && !(e.buttons & 1)) { end(e); return; }   // the button was let go where the page never heard it
          turnTo(fromPointer(e));
        });
        el.ring.addEventListener('pointerup', end);
        el.ring.addEventListener('pointercancel', end);
        el.ring.addEventListener('lostpointercapture', end);
        // The keyboard turns it too: arrows by 5 degrees (Shift: 1), Page Up and Down by 45, Home upright, End upside down
        el.ring.addEventListener('keydown', (e) => {
          if (isDone()) return;
          const step = e.shiftKey ? 1 : 5;
          const moves = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step, PageUp: 45, PageDown: -45 };
          if (moves[e.key] !== undefined) { e.preventDefault(); stopCoast(); turnTo(angle + moves[e.key]); }
          else if (e.key === 'Home') { e.preventDefault(); stopCoast(); turnTo(0); }
          else if (e.key === 'End') { e.preventDefault(); stopCoast(); turnTo(180); }
        });
      }

      // ---- The signature gesture of the room: TURN THE LENS ----
      // A lens of brass stands in the scene at the foot of the wall, under the picture. Silvia takes hold of it and circles it
      // with the mouse or one finger: the picture turns with her hand, degree for degree. The ring clings softly at the two
      // angles the room uses (upright, and upside down like the journal page), coasts a little when she lets go, and the light
      // it throws at the wall swings with it. The small ring of the panel and the keys stay as the second way.
      const GESTURE_KEY = 'order_camera_gesture_seen';
      const DETENTS = [0, 180], WELL = 10, SEAT = 2.5, CATCH = 14;      // degrees: where the ring clings, where it is seated, where a coasting ring is caught
      const gs = { el: null, turn: null, dim: null, beam: null, clip: null, hull: null, fill: null, rays: [], grads: [], tip: null, box: null, shown: false, beamKey: '',
        id: null, hand: null, raw: START_DEG, vel: 0, moveT: 0, travel: 0, raf: 0, lastT: 0, coastT: 0, seat: -1, slideT: 0, slides: 0, litT: 0, clickT: 0, ghostT: 0, openT: 0 };
      const wrap180 = (d) => ((d + 180) % 360 + 360) % 360 - 180;
      const nearDetent = (deg) => {
        let i = 0, d = 999;
        DETENTS.forEach((D, k) => { const dd = wrap180(deg - D); if (Math.abs(dd) < Math.abs(d)) { d = dd; i = k; } });
        return { i, D: DETENTS[i], d };
      };
      // under her hand the ring follows 1:1, except in the last degrees before a notch, where it leans into it
      const soften = (raw) => { const n = nearDetent(raw), a = Math.abs(n.d); return a < WELL ? n.D + Math.sign(n.d) * WELL * Math.pow(a / WELL, 1.8) : raw; };
      const unsoften = (shown) => { const n = nearDetent(shown), a = Math.abs(n.d); return a < WELL ? n.D + Math.sign(n.d) * WELL * Math.pow(a / WELL, 1 / 1.8) : shown; };
      const stageSound = (name, o) => !!(window.StageFrame && window.StageFrame.sound && window.StageFrame.sound(name, o));
      // the slide of brass as the ring finds a notch: full when the picture comes true, softer at the upside-down notch
      function detentSound(i) {
        const t = performance.now();
        if (t - gs.slideT < 160) return true;
        gs.slideT = t; gs.slides++;
        return i === 0 ? (stageSound('lens_slide', { volume: 0.7 }) || cue('lens')) : (stageSound('lens_slide', { volume: 0.38, rate: 0.82 }) || cue('tick', { f: 1500, v: 0.08 }));
      }
      function seatCheck(loud) {
        const n = nearDetent(angle), seat = Math.abs(n.d) <= SEAT ? n.i : -1;
        if (seat === gs.seat) return;
        gs.seat = seat;
        if (gs.el) gs.el.classList.toggle('is-seated', seat >= 0);
        if (seat < 0 || !loud) return;
        if (seat === 1) detentSound(1);   // (the upright notch has already spoken: the picture came sharp a few degrees before)
        if (gs.id != null && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) {} }
        if (gs.el && !reduced()) {
          gs.el.classList.remove('is-click'); void gs.el.offsetWidth; gs.el.classList.add('is-click');
          clearTimeout(gs.clickT); gs.clickT = setTimeout(() => gs.el.classList.remove('is-click'), 360);
        }
      }
      const hullOf = (pts) => {
        const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
        const lo = [], up = [];
        p.forEach((q) => { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
        p.slice().reverse().forEach((q) => { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); });
        return lo.slice(0, -1).concat(up.slice(0, -1));
      };
      // The light the lens throws: a fan from its glass to the four corners of the picture, wherever they stand now. It stops
      // at the edge of the picture (the city itself stays clean), so what she sees swing is the shaft, not lines over the roofs.
      function drawBeam() {
        const b = gs.box;
        if (!gs.beam || !b || !gs.shown) return;
        const key = angle.toFixed(1) + '|' + b.x.toFixed(0) + ',' + b.y.toFixed(0) + ',' + b.w.toFixed(0) + ',' + b.cy;
        if (key === gs.beamKey) return;
        gs.beamKey = key;
        const a = angle * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
        const k = Math.min(1, W / (W * Math.abs(ca) + H * Math.abs(sa)), H / (W * Math.abs(sa) + H * Math.abs(ca)));
        const f = (v) => v.toFixed(1);
        const onWall = ([sx, sy]) => {
          const x = sx * W / 2 * k, y = sy * H / 2 * k;
          return [b.x + (W / 2 + x * ca - y * sa + 40) / 1280 * b.w, b.y + (H / 2 + x * sa + y * ca) / 640 * b.h];
        };
        const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(onWall);
        const quad = pts.map((q, i) => (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1])).join(' ') + ' Z';
        gs.clip.setAttribute('d', 'M0 0 H' + b.sw + ' V' + b.sh + ' H0 Z ' + quad);
        gs.hull.setAttribute('d', hullOf(pts.concat([[b.cx, b.cy]])).map((q, i) => (i ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1])).join(' ') + ' Z');
        let far = 1;
        pts.concat([[0, -1], [1, 0], [0, 1], [-1, 0]].map(onWall)).forEach((q, i) => {
          far = Math.max(far, Math.hypot(q[0] - b.cx, q[1] - b.cy));
          [gs.rays[i], gs.grads[i]].forEach((n) => { n.setAttribute('x1', b.cx); n.setAttribute('y1', b.cy); n.setAttribute('x2', f(q[0])); n.setAttribute('y2', f(q[1])); });
        });
        gs.fill.setAttribute('cx', b.cx); gs.fill.setAttribute('cy', b.cy); gs.fill.setAttribute('r', f(far));
      }
      function lensTurned() {
        if (!gs.el) return;
        gs.turn.setAttribute('transform', 'rotate(' + angle.toFixed(2) + ')');
        gs.el.classList.toggle('is-sharp', sharp());
        gs.dim.style.opacity = (0.6 * Math.pow(deviation() / 180, 0.7)).toFixed(3);   // the glass brightens as the picture comes true
        drawBeam();
      }
      // while the ring is moving the shaft of light stands out; at rest it sinks back into the dust
      function lensLit() {
        if (!gs.beam) return;
        gs.beam.classList.add('is-turning');
        clearTimeout(gs.litT);
        gs.litT = setTimeout(() => gs.beam.classList.remove('is-turning'), 700);
      }
      // where the lens stands: in the middle of the floor under the picture, as large as the room between the picture and the
      // subtitles allows. It keeps its place while the camera sways (a few pixels), and follows a resize or the zoom.
      function placeLens(x, y, pw, ph, sw, sh) {
        if (!gs.el) return;
        const b = gs.box || (gs.box = {});
        b.x = x; b.y = y; b.w = pw; b.h = ph;
        const wide = sw > 600, reserve = wide ? 142 : 126, gap = wide ? 24 : 14, bottom = y + ph, free = sh - reserve - bottom;   // (the foot of the stage keeps the subtitles)
        let D = Math.round(clamp(free - gap - 2, 88, 180)), cx = Math.round(sw / 2);
        const g = Math.max(4, Math.min(gap, free - D - 2));
        let cy = Math.round(bottom + g + D / 2);   // (on a low screen the smallest lens closes up under the picture, off the subtitles)
        // a phone held sideways: no room under the picture at all, so the lens stands in the margin left of it, the deck right of it
        const side = bottom + 4 + 88 > sh - 6 && x >= 96;
        if (side) {
          D = Math.round(clamp(Math.min(x - 16, ph + 24), 72, 110)); cx = Math.round(x / 2);
          cy = Math.round(clamp(y + ph / 2, D / 2 + 4, sh - D / 2 - 4));
        }
        if (b.sw !== sw || b.sh !== sh || b.side !== side || Math.abs(D - b.D) > 8 || Math.abs(cy - b.cy) > 8) {
          b.sw = sw; b.sh = sh; b.D = D; b.cx = cx; b.cy = cy; b.side = side;
          if (el.stage) el.stage.classList.toggle('is-lens-side', side);   // (then the notice runs along the foot of the stage)
          Object.assign(gs.el.style, { left: cx + 'px', top: cy + 'px', width: D + 'px', height: D + 'px' });
          if (el.stage) [['--lens-x', cx], ['--lens-y', cy], ['--lens-d', D]].forEach(([k, v]) => el.stage.style.setProperty(k, v + 'px'));   // (the notice stands beside it)
          gs.beam.setAttribute('viewBox', '0 0 ' + sw + ' ' + sh);
          if (gs.tip) Object.assign(gs.tip.style, { left: (cx + D / 2 + 6) + 'px', top: cy + 'px' });
          gs.beamKey = '';
          placeDeck();
        }
        drawBeam();
      }
      function lensShow(show) {
        show = !!show && !isDone() && act() < 3 && !!gs.box;
        if (!gs.el || show === gs.shown) { deckShow(); return; }
        gs.shown = show;
        [gs.el, gs.beam, gs.tip].forEach((n) => { if (n) n.classList.toggle('is-away', !show); });
        if (el.stage) el.stage.classList.toggle('has-lens', show);
        if (show) { gs.beamKey = ''; drawBeam(); placeDeck(); }
        deckShow();
      }
      // without WebGL the picture keeps its own place on the stage: the lens takes its measure from the page
      function flatLens() {
        if (G || !gs.el || !el.stage || !el.picture || modal.style.display === 'none') return;
        const s = el.stage.getBoundingClientRect(), r = el.picture.getBoundingClientRect();
        placeLens(r.left - s.left, r.top - s.top, r.width, r.height, Math.round(s.width), Math.round(s.height));
        lensShow(true);
      }
      window.addEventListener('resize', flatLens);

      // letting go: the ring keeps a little of its speed, the brass slows it, and a notch close by draws it in and seats it
      function stopCoast() { if (gs.raf) cancelAnimationFrame(gs.raf); gs.raf = 0; gs.vel = 0; }
      function coastStep(t) {
        gs.raf = 0;
        if (gs.id != null || isDone() || modal.style.display === 'none') { gs.vel = 0; return; }
        const dt = gs.lastT ? Math.min(0.1, (t - gs.lastT) / 1000) : 0.016;
        gs.lastT = t; gs.coastT += dt;
        for (let k = Math.ceil(dt / 0.016), h = dt / k; k > 0; k--) {   // small steps: a long frame cannot fling the ring past its notch
          const d = nearDetent(gs.raw).d, caught = Math.abs(d) < CATCH;
          gs.vel += (-3.5 * gs.vel + (caught ? -170 * d - 13 * gs.vel : 0)) * h;
          gs.raw += gs.vel * h;
        }
        const m = nearDetent(gs.raw);
        if (Math.abs(m.d) < CATCH && ((Math.abs(m.d) < 0.25 && Math.abs(gs.vel) < 5) || gs.coastT > 4)) { gs.vel = 0; gs.raw = m.D; turnTo(m.D); return; }
        if (Math.abs(m.d) >= CATCH && (Math.abs(gs.vel) < 3 || gs.coastT > 4)) { gs.vel = 0; turnTo(gs.raw); return; }
        turnTo(gs.raw);
        gs.raf = requestAnimationFrame(coastStep);
      }
      function gestureSeen() {
        if (get(GESTURE_KEY) === 'true') return;
        set(GESTURE_KEY, 'true');
        clearTimeout(gs.ghostT);
        if (gs.el) gs.el.classList.remove('is-teach', 'is-ghost');
        if (gs.tip) gs.tip.classList.remove('is-on');
      }
      // the first time, a fingertip of light takes the stud of the ring and carries it round to the mark, once; the arrow stays
      // until she has turned the lens herself
      function teach() {
        clearTimeout(gs.ghostT);
        if (!gs.el || isDone() || get(GESTURE_KEY) === 'true') return;
        gs.ghostT = setTimeout(() => {
          if (modal.style.display === 'none' || isDone() || get(GESTURE_KEY) === 'true' || (el.howto && !el.howto.hidden) || (cine && cine.active)) return;
          gs.el.classList.remove('is-ghost'); void gs.el.offsetWidth;
          gs.el.classList.add('is-teach');
          if (gs.id == null) gs.el.classList.add('is-ghost');
          if (gs.tip) gs.tip.classList.add('is-on');
        }, Math.max(500, 3300 - (performance.now() - gs.openT)));   // (the curtain of the Stage Tower covers the room for its first three seconds)
      }
      function buildLens() {
        const hud = el.picture && el.picture.parentNode;
        if (gs.el || !hud) return;
        const pol = (r, deg) => { const a = deg * Math.PI / 180; return [+(r * Math.sin(a)).toFixed(2), +(-r * Math.cos(a)).toFixed(2)]; };   // 0 at the top, clockwise
        const stops = (g, list) => list.forEach(([o, c, op]) => mk('stop', { offset: o, 'stop-color': c, 'stop-opacity': op == null ? 1 : op }, g));
        // the light
        const beam = mk('svg', { class: 'camera3d-beam is-away' + ((navigator.hardwareConcurrency || 4) <= 4 ? ' is-lite' : ''), 'aria-hidden': 'true', preserveAspectRatio: 'none' });
        const bd = mk('defs', {}, beam);
        gs.clip = mk('path', { 'clip-rule': 'evenodd' }, mk('clipPath', { id: 'camera-beam-clip' }, bd));
        gs.fill = mk('radialGradient', { id: 'camera-beam-fill', gradientUnits: 'userSpaceOnUse' }, bd);
        stops(gs.fill, [[0, '#ffe8c4', 0.2], [0.3, '#ffe8c4', 0.07], [1, '#ffe8c4', 0]]);
        const shaft = mk('g', { id: 'camera-beam-shaft' }, bd);
        gs.hull = mk('path', { fill: 'url(#camera-beam-fill)' }, shaft);
        for (let i = 0; i < 8; i++) {   // four rays to the corners of the picture, four fainter ones to the middle of its sides
          const g = mk('linearGradient', { id: 'camera-beam-ray-' + i, gradientUnits: 'userSpaceOnUse' }, bd);
          stops(g, i < 4 ? [[0, '#fff0d4', 0.62], [0.55, '#ffe8c4', 0.2], [1, '#ffe8c4', 0.04]] : [[0, '#fff0d4', 0.3], [0.6, '#ffe8c4', 0.08], [1, '#ffe8c4', 0]]);
          gs.grads.push(g);
          gs.rays.push(mk('line', { stroke: 'url(#camera-beam-ray-' + i + ')', 'stroke-width': i < 4 ? 3 : 2, 'stroke-linecap': 'round' }, shaft));
        }
        // the shaft is drawn once and shown twice: outside the picture always, across it only while the ring is moving
        mk('use', { href: '#camera-beam-shaft', 'clip-path': 'url(#camera-beam-clip)', class: 'camera-beam-rest' }, beam);
        mk('use', { href: '#camera-beam-shaft', class: 'camera-beam-over' }, beam);
        hud.insertBefore(beam, el.picture);
        gs.beam = beam;
        // the lens: a collar with its mark at the top, and inside it the ring that turns
        const lens = document.createElement('div');
        lens.className = 'camera3d-lens is-away';
        lens.setAttribute('aria-hidden', 'true');   // (the ring of the panel is the same control for the keyboard and for a screen reader)
        const s = mk('svg', { viewBox: '-118 -118 236 236' }, lens);
        const d = mk('defs', {}, s);
        const grad = (tag, id, attrs, list) => stops(mk(tag, Object.assign({ id }, attrs), d), list);
        grad('linearGradient', 'camera-lens-brass', { x1: 0.1, y1: 0, x2: 0.9, y2: 1 }, [[0, '#f3d990'], [0.3, '#c99a3b'], [0.65, '#8a6424'], [1, '#4a3210']]);
        grad('linearGradient', 'camera-lens-well', { x1: 0.1, y1: 0, x2: 0.9, y2: 1 }, [[0, '#2c1c08'], [0.5, '#7a5a22'], [1, '#e2c070']]);
        grad('radialGradient', 'camera-lens-glass', { cx: 0.42, cy: 0.38, r: 0.72 }, [[0, '#fffdf2'], [0.45, '#ffe6b8'], [0.82, '#b98f45'], [1, '#4a3210']]);
        grad('radialGradient', 'camera-lens-shade', {}, [[0.55, '#000', 0.6], [1, '#000', 0]]);
        grad('linearGradient', 'camera-lens-post', { x1: 0, y1: 0, x2: 0, y2: 1 }, [[0, '#8a6424'], [1, '#8a6424', 0]]);
        mk('rect', { x: -9, y: 98, width: 18, height: 20, fill: 'url(#camera-lens-post)' }, s);                    // the post it stands on, lost in the dark
        mk('ellipse', { cx: 0, cy: 6, rx: 112, ry: 112, fill: 'url(#camera-lens-shade)' }, s);                      // its own shadow, behind it
        mk('circle', { r: 104, class: 'camera-lens-collar' }, s);
        [45, 135, 225, 315].forEach((deg) => { const q = pol(98, deg); mk('circle', { cx: q[0], cy: q[1], r: 2.8, class: 'camera-lens-screw' }, s); });
        mk('circle', { r: 92, fill: 'url(#camera-lens-brass)', class: 'camera-lens-body' }, s);
        gs.turn = mk('g', { class: 'camera-lens-turn' }, s);
        mk('circle', { r: 86, class: 'camera-lens-knurl' }, gs.turn);                                                  // the grip: ninety notches round the rim
        for (let deg = 15; deg < 360; deg += 15) {
          if (deg === 180) continue;
          const q0 = pol(deg % 90 ? 66 : 63, deg), q1 = pol(deg % 90 ? 72 : 74, deg);
          mk('line', { x1: q0[0], y1: q0[1], x2: q1[0], y2: q1[1], class: 'camera-lens-tick' }, gs.turn);
        }
        mk('path', { d: 'M0 -76 L-5.5 -64 L5.5 -64 Z', class: 'camera-lens-arrow' }, gs.turn);                          // "this way up", engraved under the stud
        [-5, 5].forEach((x) => mk('circle', { cx: x, cy: 69, r: 2, class: 'camera-lens-arrow' }, gs.turn));
        mk('circle', { cx: 0, cy: -86, r: 7.5, class: 'camera-lens-stud' }, gs.turn);                                   // the stud she takes hold of
        mk('circle', { cx: -2.2, cy: -88.4, r: 2.2, class: 'camera-lens-glint' }, gs.turn);
        // light that does not turn with the ring: the brass shines where the lamp of the stair reaches it
        const arc = (r, a0, a1) => { const p0 = pol(r, a0), p1 = pol(r, a1); return 'M' + p0[0] + ' ' + p0[1] + ' A' + r + ' ' + r + ' 0 0 1 ' + p1[0] + ' ' + p1[1]; };
        mk('feGaussianBlur', { stdDeviation: 2.2 }, mk('filter', { id: 'camera-lens-soft', x: '-50%', y: '-50%', width: '200%', height: '200%' }, d));
        mk('path', { d: arc(86, -72, -18), class: 'camera-lens-sheen', filter: 'url(#camera-lens-soft)' }, s);
        mk('path', { d: arc(86, 108, 162), class: 'camera-lens-dark', filter: 'url(#camera-lens-soft)' }, s);
        mk('circle', { r: 79.5, class: 'camera-lens-groove' }, s);
        mk('circle', { r: 61, fill: 'url(#camera-lens-well)', class: 'camera-lens-groove' }, s);
        mk('circle', { r: 55, fill: 'url(#camera-lens-glass)', class: 'camera-lens-glass' }, s);
        gs.dim = mk('circle', { r: 55, class: 'camera-lens-dim' }, s);
        mk('ellipse', { cx: -17, cy: -21, rx: 21, ry: 10, transform: 'rotate(-32 -17 -21)', class: 'camera-lens-glint' }, s);
        mk('path', { d: 'M0 -94 L-7 -112 L7 -112 Z', class: 'camera-lens-index' }, s);                                  // the mark the stud is brought to
        // the lesson: an arrow of light round the left of the ring, from the stud (at the foot, while the city hangs upside down) to the mark
        const teachG = mk('g', { class: 'camera-lens-teach' }, s);
        mk('path', { d: arc(110, 196, 312), class: 'camera-lens-way' }, teachG);
        { const tip = pol(110, 322), l = pol(102, 309), r = pol(118, 309); mk('path', { d: 'M' + tip.join(' ') + ' L' + l.join(' ') + ' L' + r.join(' ') + ' Z', class: 'camera-lens-wayhead' }, teachG); }
        const finger = mk('g', { class: 'camera-lens-finger' }, s);
        grad('linearGradient', 'camera-lens-fingerlight', { x1: 0, y1: 1, x2: 0, y2: 0 }, [[0, '#fff6dc', 0.6], [0.5, '#fff6dc', 0.3], [1, '#fff6dc', 0]]);
        mk('path', { d: 'M-10 -90 L-12 -152 L12 -152 L10 -90 A10 10 0 0 1 -10 -90 Z', fill: 'url(#camera-lens-fingerlight)', class: 'camera-lens-fingershape' }, finger);   // a finger of light, laid on the stud from outside the ring
        mk('circle', { cx: 0, cy: -86, r: 22, class: 'camera-lens-ripple' }, finger);
        mk('circle', { cx: 0, cy: -86, r: 14, class: 'camera-lens-touch' }, finger);
        hud.insertBefore(lens, el.picture.nextSibling);
        gs.el = lens;
        gs.tip = document.createElement('div');
        gs.tip.className = 'camera3d-lens-tip is-away';
        gs.tip.setAttribute('aria-hidden', 'true');
        gs.tip.textContent = 'Turn the lens';
        hud.insertBefore(gs.tip, lens.nextSibling);

        // her hand on it
        const handAt = (e) => {
          const r = lens.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
          return { a: Math.atan2(dx, -dy) * 180 / Math.PI, d: Math.hypot(dx, dy) };
        };
        lens.addEventListener('pointerdown', (e) => {
          if (isDone() || gs.id != null || (e.button != null && e.button > 0)) return;
          e.preventDefault();
          stopCoast();
          gs.id = e.pointerId;
          try { lens.setPointerCapture(e.pointerId); } catch (err) {}
          const h = handAt(e);
          gs.hand = h.d >= 10 ? h.a : null;   // (at the very middle of the glass a hand has no direction yet)
          gs.raw = unsoften(angle); gs.vel = 0; gs.moveT = e.timeStamp || performance.now();   // (times of the hand itself, not of a late frame)
          lens.classList.add('is-grabbed'); lens.classList.remove('is-ghost');
          if (el.ring) { try { el.ring.focus({ preventScroll: true }); } catch (err) {} }   // the keys go on from where her hand leaves it
        });
        lens.addEventListener('pointermove', (e) => {
          if (gs.id !== e.pointerId) return;
          if (e.pointerType === 'mouse' && !(e.buttons & 1)) { release(e); return; }   // let go outside the page (another window took the button up)
          const h = handAt(e), t = e.timeStamp || performance.now();
          if (h.d < 10) { gs.hand = null; return; }
          if (gs.hand == null) { gs.hand = h.a; gs.moveT = t; return; }
          const step = wrap180(h.a - gs.hand);
          if (!step) return;
          const dt = Math.max(0.004, (t - gs.moveT) / 1000);
          gs.hand = h.a; gs.moveT = t; gs.raw += step; gs.travel += Math.abs(step);
          gs.vel += (clamp(step / dt, -900, 900) - gs.vel) * 0.4;
          turnTo(soften(gs.raw));
          if (gs.travel >= 25) gestureSeen();
        });
        const release = (e) => {
          if (gs.id !== e.pointerId) return;
          gs.id = null;
          lens.classList.remove('is-grabbed');
          try { lens.releasePointerCapture(e.pointerId); } catch (err) {}
          if (isDone()) { gs.vel = 0; return; }
          const n = nearDetent(angle), still = (e.timeStamp || performance.now()) - gs.moveT > 90;   // (a slow frame must not make a flick look like a resting hand)
          gs.raw = angle;
          if (reduced()) { gs.vel = 0; if (n.d !== 0 && Math.abs(n.d) < CATCH) turnTo(n.D); return; }   // no tail: a ring left near a notch is simply seated
          gs.vel = still ? 0 : clamp(gs.vel, -420, 420);
          if (Math.abs(gs.vel) < 6 && (n.d === 0 || Math.abs(n.d) >= CATCH)) { gs.vel = 0; return; }
          gs.lastT = 0; gs.coastT = 0;
          gs.raf = requestAnimationFrame(coastStep);
        };
        lens.addEventListener('pointerup', release);
        lens.addEventListener('pointercancel', release);
        lens.addEventListener('lostpointercapture', release);
        gs.release = release;
        lens.addEventListener('contextmenu', (e) => e.preventDefault());
      }
      buildLens();

      // ---- The deck beside the lens: where the hole is aimed (Sky, Roofs, Street), the draw tube that focuses it, and the
      // iris of the aperture. It comes out the first time the city stands upright. On a wide stage it stands to the right of
      // the lens (the notice keeps its left); on a phone the aim and the iris go left of the lens and the tube right of it ----
      const deck = { left: null, right: null, aimBtns: {}, cycle: null, iris: null, hole: null, blades: null, wide: true };
      const focusUi = { el: null, inner: null, needle: null, drag: null, sync: () => {} };
      const button = (cls, html, label) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = cls; b.innerHTML = html;
        if (label) b.setAttribute('aria-label', label);
        return b;
      };
      const nextZone = (z, d) => ZONE_ORDER[(ZONE_ORDER.indexOf(z) + d + 3) % 3];
      function buildControls() {
        const hud = el.picture && el.picture.parentNode;
        if (deck.left || !hud) return;
        const L = document.createElement('div'), R = document.createElement('div');
        L.className = 'camera3d-deck camera3d-deck-l is-away'; R.className = 'camera3d-deck camera3d-deck-r is-away';
        // where the hole looks
        const aimG = document.createElement('div');
        aimG.className = 'camera3d-aim';
        aimG.setAttribute('role', 'radiogroup');
        aimG.setAttribute('aria-label', 'Aim the hole at');
        ZONE_ORDER.forEach((z) => {
          const b = button('camera3d-aim-btn', '<span class="camera3d-aim-mark" aria-hidden="true"></span>' + ZONES[z].label);
          b.setAttribute('role', 'radio');
          b.dataset.zone = z;
          b.addEventListener('click', () => setAim(z, true));
          aimG.appendChild(b);
          deck.aimBtns[z] = b;
        });
        aimG.addEventListener('keydown', (e) => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          const z = nextZone(aim, d);
          setAim(z, true);
          deck.aimBtns[z].focus();
        });
        deck.cycle = button('camera3d-aim-cycle', '');
        deck.cycle.addEventListener('click', () => setAim(nextZone(aim, 1), true));
        // the aperture: an iris of brass blades; each touch closes it a step, and from the narrowest it opens wide again
        deck.iris = button('camera3d-iris', '<svg viewBox="-24 -24 48 48" aria-hidden="true"><circle r="22" class="camera3d-iris-rim"/>'
          + '<g class="camera3d-iris-blades">' + [0, 60, 120, 180, 240, 300].map((a) => '<path transform="rotate(' + a + ')" d="M0 -20.5Q11 -14 9 -2"/>').join('') + '</g>'
          + '<g class="camera3d-iris-hole"><circle r="14" class="camera3d-iris-light"/></g>'
          + '<circle r="20.5" class="camera3d-iris-edge"/></svg><span class="camera3d-iris-name"></span>');
        deck.iris.addEventListener('click', () => setAperture(ap + 1, true));
        deck.iris.addEventListener('keydown', (e) => {
          const d = { ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1 }[e.key];
          if (d) { e.preventDefault(); setAperture(clamp(ap + d, 0, 2), true); }
        });
        deck.hole = deck.iris.querySelector('.camera3d-iris-hole');
        deck.blades = deck.iris.querySelector('.camera3d-iris-blades');
        // the draw tube: the brass tube that slides in and out of the lens; dragged along, or with the arrow keys
        const f = document.createElement('div');
        f.className = 'camera3d-focus';
        f.tabIndex = 0;
        f.setAttribute('role', 'slider');
        f.setAttribute('aria-label', 'Focus: the draw tube, from near to far');
        f.setAttribute('aria-valuemin', '0'); f.setAttribute('aria-valuemax', '100');
        f.innerHTML = '<span class="camera3d-focus-end is-near" aria-hidden="true">near</span><span class="camera3d-tube" aria-hidden="true"><i class="camera3d-tube-in"></i><i class="camera3d-tube-needle"></i></span>'
          + '<span class="camera3d-focus-end is-far" aria-hidden="true">far</span>';
        focusUi.el = f;
        focusUi.inner = f.querySelector('.camera3d-tube-in');
        focusUi.needle = f.querySelector('.camera3d-tube-needle');
        focusUi.sync = () => {
          const u = focus / 100, wide = deck.wide;
          f.classList.toggle('is-in', inFocus() && sharp());
          f.setAttribute('aria-orientation', wide ? 'horizontal' : 'vertical');
          f.setAttribute('aria-valuenow', String(Math.round(focus)));
          f.setAttribute('aria-valuetext', (inFocus() ? 'sharp on ' : 'blurred on ') + ZONES[aim].name + ', focus ' + Math.round(focus) + ' of 100');
          focusUi.needle.style.setProperty('--u', u.toFixed(3));
          focusUi.inner.style.setProperty('--u', u.toFixed(3));
        };
        const track = () => { const r = f.querySelector('.camera3d-tube').getBoundingClientRect(); return deck.wide ? r.width : r.height; };
        f.addEventListener('pointerdown', (e) => {
          if (isDone() || act() >= 3 || (e.button != null && e.button > 0)) return;
          e.preventDefault();
          focusUi.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, v: focus, len: Math.max(60, track()) };
          try { f.setPointerCapture(e.pointerId); } catch (err) {}
          f.classList.add('is-held');
          try { f.focus({ preventScroll: true }); } catch (err) {}
        });
        f.addEventListener('pointermove', (e) => {
          const d = focusUi.drag;
          if (!d || d.id !== e.pointerId) return;
          if (e.pointerType === 'mouse' && !(e.buttons & 1)) { endFocus(e); return; }
          const px = deck.wide ? e.clientX - d.x : d.y - e.clientY;   // (right, or up: farther)
          setFocus(d.v + px / d.len * 100);
        });
        const endFocus = (e) => { if (focusUi.drag && focusUi.drag.id === e.pointerId) { focusUi.drag = null; f.classList.remove('is-held'); } };
        f.addEventListener('pointerup', endFocus);
        f.addEventListener('pointercancel', endFocus);
        f.addEventListener('lostpointercapture', endFocus);
        f.addEventListener('keydown', (e) => {
          if (isDone() || act() >= 3) return;
          const st = e.shiftKey ? 0.5 : 2;
          const moves = { ArrowRight: st, ArrowUp: st, ArrowLeft: -st, ArrowDown: -st, PageUp: 10, PageDown: -10 };
          if (moves[e.key] !== undefined) { e.preventDefault(); setFocus(focus + moves[e.key]); }
          else if (e.key === 'Home') { e.preventDefault(); setFocus(0); }
          else if (e.key === 'End') { e.preventDefault(); setFocus(100); }
        });
        L.appendChild(aimG); L.appendChild(deck.cycle); L.appendChild(deck.iris);
        R.appendChild(f);
        hud.appendChild(L); hud.appendChild(R);
        deck.left = L; deck.right = R;
        syncDeck();
      }
      function syncDeck() {
        if (!deck.left) return;
        ZONE_ORDER.forEach((z) => {
          const b = deck.aimBtns[z], on = z === aim, set_ = zonesSet().indexOf(z) >= 0;
          b.setAttribute('aria-checked', on ? 'true' : 'false');
          b.tabIndex = on ? 0 : -1;
          b.classList.toggle('is-on', on);
          b.classList.toggle('is-set', set_ && act() === 1);
        });
        deck.cycle.innerHTML = '<span class="camera3d-aim-k">Aim</span> ' + ZONES[aim].label + ' <span aria-hidden="true">▸</span>';
        deck.cycle.setAttribute('aria-label', 'Aim the hole: now at ' + ZONES[aim].name + '. Touch to aim at ' + ZONES[nextZone(aim, 1)].name + '.');
        const A = APERTURE[ap];
        deck.iris.setAttribute('aria-label', 'Aperture: ' + A.name + '. ' + (ap === 0 ? 'Most light, focus hardest.' : ap === 2 ? 'Least light, focus easiest.' : 'Some light, focus easier.') + ' Touch to change.');
        deck.iris.querySelector('.camera3d-iris-name').textContent = A.name;
        deck.hole.style.transform = 'scale(' + [1, 0.68, 0.4][ap] + ')';
        deck.blades.style.transform = 'rotate(' + [0, 22, 44][ap] + 'deg)';
        deck.iris.dataset.ap = String(ap);
        focusUi.sync();
      }
      // where the deck stands (placeLens calls it with the lens's own measure)
      function placeDeck() {
        const b = gs.box;
        if (!deck.left || !b || b.D == null) return;
        const wide = b.sw > 600 && !b.side;
        deck.wide = wide;
        [deck.left, deck.right].forEach((n) => n.classList.toggle('is-narrow', !wide));
        if (b.side) {   // (the lens in the left margin: Aim and the iris, then the upright draw tube, in the right margin)
          const x0 = b.x + b.w + 8, wl = clamp(b.sw - x0 - 64, 80, 130), mid = Math.round(b.y + b.h / 2);
          Object.assign(deck.left.style, { left: 'auto', right: '60px', top: mid + 'px', width: wl + 'px', maxWidth: 'none', height: 'auto' });
          Object.assign(deck.right.style, { left: (b.sw - 52) + 'px', right: 'auto', top: mid + 'px', width: 'auto', height: Math.round(clamp(b.h + 16, 96, b.sh - 12)) + 'px' });
        } else if (wide) {
          const x = b.cx + b.D / 2 + 22, room = Math.max(200, b.sw - x - 14);
          Object.assign(deck.left.style, { left: x + 'px', top: (b.cy - 10) + 'px', right: 'auto', width: 'auto', maxWidth: room + 'px', height: 'auto' });
          Object.assign(deck.right.style, { left: x + 'px', top: (b.cy + 10) + 'px', right: 'auto', width: Math.min(room, 300) + 'px', height: 'auto' });
        } else {
          const gap = 8, wl = Math.max(96, b.cx - b.D / 2 - gap - 8);
          Object.assign(deck.left.style, { left: 'auto', right: (b.sw - (b.cx - b.D / 2 - gap)) + 'px', top: b.cy + 'px', width: Math.min(wl, 150) + 'px', maxWidth: 'none', height: 'auto' });
          Object.assign(deck.right.style, { left: (b.cx + b.D / 2 + gap) + 'px', right: 'auto', top: b.cy + 'px', width: 'auto', height: Math.max(96, b.D) + 'px' });
        }
        syncDeck();
      }
      function deckShow() {
        const show = revealed && gs.shown && !isDone() && act() < 3 && modal.style.display !== 'none';
        [deck.left, deck.right].forEach((n) => {
          if (!n) return;
          n.classList.toggle('is-away', !show);
          n.inert = !show;   // (out of the Tab order and out of reach while it is put away)
        });
        if (show) syncDeck();
      }
      function revealControls(speak) {
        if (revealed) return;
        revealed = true;
        if (gs.tip) gs.tip.classList.remove('is-on');
        deckShow();
        if (speak && act() === 1 && !isDone()) {
          talk({ who: 'Hermes', text: 'There it stands, the right way up. Now aim the hole, and bring each part of the city sharp.' }, 's21-upright');
          feedback('Upright. Now aim the hole at the sky, the roofs or the street, and turn the draw tube until that part comes sharp.', '');
        }
      }
      function setAim(z, user) {
        if (!ZONES[z] || act() >= 3 || isDone()) return;
        if (z === aim) { syncDeck(); return; }
        aim = z;
        if (zoom.on) unzoom();
        if (user) { cue('tick', { f: 1500, v: 0.05 }); if (sfx && sfx.playMechanicalClick && !cue('tick')) sfx.playMechanicalClick(); }
        syncDeck();
        applyView();
        render();
        if (el.ringHelp && !zoom.on) el.ringHelp.textContent = sharp() ? sharpHelp() : 'Blurred. Turn the lens until the city stands upright.';
      }
      function setFocus(v) {
        if (act() >= 3 || isDone()) return;
        const was = inFocus();
        focus = clamp(Math.round(v * 10) / 10, 0, 100);
        applyView();
        if (!was && inFocus() && sharp()) {
          cue('tick', { f: 2600, v: 0.06 });
          if (navigator.vibrate && zoomy()) { try { navigator.vibrate(10); } catch (e) {} }
        }
        statusLine();
        if (el.ringHelp && !zoom.on && sharp()) el.ringHelp.textContent = sharpHelp();
      }
      function setAperture(i, user) {
        if (act() >= 3 || isDone()) return;
        ap = ((i % 3) + 3) % 3;
        if (user && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        syncDeck();
        applyView();
        statusLine();
      }
      buildControls();

      function say(text) { if (el.dispatch) el.dispatch.textContent = '"' + text + '"'; }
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
        const a = act(), n = found().length + ' of ' + TOTAL + ' changes';
        if (isDone()) el.status.textContent = '✦ The hideout is found · Fragment II';
        else if (a >= 3) el.status.textContent = 'Three fires · name the hideout';
        else if (!sharp()) el.status.textContent = 'Upside down · blurred · ' + n;
        else {
          const b = brightness(), light = b >= SUB_LIGHT ? 'bright' : b >= ANY_LIGHT ? 'dim' : 'too dark';
          el.status.textContent = ZONES[aim].label + ' · ' + (inFocus() ? 'sharp' : 'soft') + ' · ' + light
            + ' · ' + (a === 1 ? zonesSet().length + '/3 set · ' : '') + found().length + '/' + TOTAL + ' changes';
        }
      }
      function feedback(text, kind) {
        if (!el.feedback) return;
        el.feedback.textContent = text;
        el.feedback.classList.toggle('is-error', kind === 'error');
        el.feedback.classList.toggle('is-ok', kind === 'ok');
      }

      // ---- Live words from the two of them on the radio (game-radio.js): a key makes a line once a visit ----
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none') return;
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      const ZONE_REACT = {
        sky: { who: 'Aurelia', text: 'The sky is sharp. Spires, dome, the clock tower. Every one where I left it. Or nearly.' },
        roofs: { who: 'Hermes', text: 'The roofs are sharp. Chimneys, tiles, shutters. A city that thinks nobody is watching.' },
        street: { who: 'Aurelia', text: 'The street is sharp. Feet on the cobbles, little bird. Real people, today.' }
      };
      const MISS_REACT = {
        1: { who: 'Hermes', text: 'Same as the page, Silvia. Aurelia drew that stone by stone. Hold the page up to it again.' },
        4: { who: 'Aurelia', text: 'My pencil never lied about that corner. Look for what moved, not what stands.' },
        8: { who: 'Hermes', text: 'Slowly. One part of the wall at a time, the page beside it, a finger on every roof.' },
        13: { who: 'Aurelia', text: 'Breathe, little bird. The city is patient. Some of it only shows itself to the patient.' }
      };
      // what is under her finger: a change (still to find), a passer-by, or nothing new
      const FOLK_WORDS = {
        woman: 'Only a woman with her basket, on her way to the market. People walk; that is no change to the city.',
        man: 'Only a man in a tall hat, minding his own business. People walk; that is no change to the city.',
        lamplighter: 'Only the lamplighter with his long pole, early for his rounds. People walk; that is no change to the city.'
      };
      const near = (p, q, r) => Math.hypot(p[0] - q[0], p[1] - q[1]) <= r;
      // where a change can be seen at time t (engraving units), or null while it is away
      function changeAt(c, t) {
        if (c === 'lamp') return lampWindow(t) ? CHANGE_ART.lamp.mark : null;
        if (c === 'hooded') { const h = hoodedAt(t); return h && h.op > 0.3 ? [h.x, h.y - 18, 26] : null; }
        return CHANGE_ART[c].mark;
      }
      const hitR = (m) => Math.max(22, m[2]) * 1.05;
      // city units of a point in engraving units, and the band check
      const inBand = (ey) => { const y = ey * EK + EY, z = ZONES[aim].y; return y >= z[0] - 6 && y <= z[1] + 6; };
      const placeOf = (ex, ey) => {
        const c = toCity(ex, ey);
        const hits = CITY.places.filter((p) => c[0] >= p.box[0] && c[0] <= p.box[2] && c[1] >= p.box[1] && c[1] <= p.box[3]);
        hits.sort((a, b) => (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]) - (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]));
        return hits[0] || null;
      };
      // the gate every look passes first: upright, in the light of the band, in focus, light enough. null: she may look
      function gate(ey) {
        if (!sharp()) return 'blur';
        if (ey != null && !inBand(ey)) return 'dark';
        if (!inFocus()) return 'soft';
        const b = brightness();
        if (b < ANY_LIGHT) return 'dim';
        return null;
      }
      const GATE_WORDS = {
        blur: 'The picture is still blurred. Turn the lens until the city stands upright and sharp, then point.',
        dark: 'That part of the wall is in the dark. Aim the hole at it first: Sky, Roofs or Street.',
        soft: 'Too soft to be sure of anything. Turn the draw tube until that part of the wall comes sharp.',
        dim: 'Too dim to be sure. Wait for the sun to come back, or open the aperture wider.',
        poor: 'The light is too poor to be sure of small things. Wait for the sun, or open the aperture wider.'
      };
      function gated(why, at) {
        cue('tick', { f: 900, v: 0.05 });
        if (why === 'blur') scenePick(at, 'blur');
        feedback(GATE_WORDS[why], 'error');
        if (why === 'blur' || why === 'dim' || why === 'poor') {
          if ((why === 'dim' || why === 'poor') && !city.dimSeen) {
            city.dimSeen = true;
            talk({ who: 'Aurelia', text: 'Too dark to judge, little bird. A wider hole lets in more light, but the focus grows fussy.' }, 's21-dim');
          }
          maybeAskSun();
        }
        return why;
      }
      // Her finger on the wall, in engraving units. Returns what happened ('found:<id>', 'miss', 'seen', 'folk', or a gate)
      function pointAt(ex, ey) {
        if (isDone() || act() >= 3) return 'done';
        const g = gate(ey), at = toCity(ex, ey);
        if (g) return gated(g, at);
        const t = cityTime(), b = brightness(), list = found(), p = [ex, ey];
        // a change still to find, under her finger (the nearest)
        const nearest = (fresh) => {
          let best = null, bestD = 1e9;
          CHANGE_ORDER.forEach((c) => {
            const m = changeAt(c, t);
            if (!m || (list.indexOf(c) < 0) !== fresh) return;
            (CHANGE_ART[c].hits || [m]).forEach((h) => {
              if (!inBand(h[1])) return;
              const d = Math.hypot(ex - h[0], ey - h[1]);
              if (d <= hitR(h) && d < bestD) { best = c; bestD = d; }
            });
          });
          return best;
        };
        let best = nearest(true) || nearest(false);
        if (best && list.indexOf(best) < 0) {
          if (CHANGES[best].kind === 'sub' && b < SUB_LIGHT) return gated('poor', at);
          return discover(best, at);
        }
        if (best) {
          cue('tick', { f: 1800, v: 0.05 });
          feedback('Already ringed on the wall: ' + CHANGES[best].chip.toLowerCase() + '. Keep looking.', '');
          return 'seen';
        }
        // a passer-by: only people walking
        for (let i = 0; i < FOLK.length; i++) {
          const f = folkAt(i, t);
          if (f && near(p, [f.x, f.y - 18], 22)) { cue('tick', { f: 1300, v: 0.05 }); feedback(FOLK_WORDS[FOLK[i][0]], ''); return 'folk'; }
        }
        // poor light: nothing can be called the same as the page either, so it is no miss
        if (b < SUB_LIGHT) return gated('poor', at);
        return miss(placeOf(ex, ey), at);
      }
      // the keyboard: Enter on a place looks closely at all of it
      function pick(id) {
        if (isDone() || act() >= 3) return 'done';
        const place = placeById[id];
        if (!place) return 'none';
        const box = place.box, at = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
        if (!sharp()) return gated('blur', at);
        const t = cityTime(), list = found(), e0 = toEng(box[0], box[1]), e1 = toEng(box[2], box[3]);
        const inside = (m) => m[0] >= e0[0] && m[0] <= e1[0] && m[1] >= e0[1] && m[1] <= e1[1];
        const lit = CHANGE_ORDER.filter((c) => { const m = changeAt(c, t); return m && inside(m) && inBand(m[1]); });
        // nothing of this place is in the light of the band
        const topY = Math.max(e0[1], (ZONES[aim].y[0] - EY) / EK), botY = Math.min(e1[1], (ZONES[aim].y[1] - EY) / EK);
        if (botY <= topY) return gated('dark', at);
        if (!inFocus()) return gated('soft', at);
        const b = brightness();
        if (b < ANY_LIGHT) return gated('dim', at);
        const fresh = lit.filter((c) => list.indexOf(c) < 0);
        const ok = fresh.filter((c) => CHANGES[c].kind !== 'sub' || b >= SUB_LIGHT);
        if (ok.length) return discover(ok[0], at);
        if (fresh.length || b < SUB_LIGHT) return gated('poor', at);
        if (lit.length) { feedback('Already ringed on the wall: ' + CHANGES[lit[0]].chip.toLowerCase() + '. Keep looking.', ''); return 'seen'; }
        return miss(place, at);
      }
      function miss(place, at) {
        const n = fails() + 1;
        set(KEYS.fails, String(n));
        if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        scenePick(at, 'same');
        feedback((place ? 'Look at ' + place.name : 'Look at that patch of the wall') + ' on the page “The Camera Obscura”: it is exactly as it was.', 'error');
        if (n % 2 === 0) cityHints.fail();   // (the city's notes climb at half the pace of the other rooms: a miss here is cheap)
        if (MISS_REACT[n]) talk(MISS_REACT[n]);
        render();
        if (n >= 2) maybeAskSun();
        return 'miss';
      }
      // a change seen: a spark and a ring on the wall, a tick in the panel, and a word from the two of them
      function discover(c, at) {
        const hBefore = c === 'hooded' ? hoodedAt(cityTime()) : null;
        remember(c);
        if (c === 'hooded') {
          const tNow = cityTime();
          const fromX = hBefore ? hBefore.x : HOOD.from;
          const walkDur = Math.abs(HOOD.to - fromX) / HOOD.enterSpeed;
          city.hoodEnter = { t0: tNow, fromX, walkDur };
          city.lampT0 = tNow + walkDur + HOOD.doorWait + HOOD.fadeDur;
          drawCityLife();
        }
        const n = found().length;
        if (!cue('bell', { f: 523.25 * Math.pow(2, (2 * n) / 12), v: 0.07, len: 1.8 }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (navigator.vibrate && zoomy()) { try { navigator.vibrate([10, 40, 10]); } catch (e) {} }
        scenePick(at, 'change');
        sparkAt(c); drawMarks(c);
        if (el.feedback) el.feedback.dataset.calmQuiet = '1';   // (the radio says it now; the words wait in the Notes)
        feedback('✓ ' + CHANGES[c].text, 'ok');
        if (n >= TOTAL) { enterAct(3); return 'found:' + c; }
        talk(n === Math.ceil(TOTAL / 2) ? { who: CHANGES[c].react.who, text: CHANGES[c].react.text + ' Half of them, Silvia.' } : CHANGES[c].react);
        render();
        return 'found:' + c;
      }
      // ---- The acts ----
      function enterAct(n) {
        if (isDone()) return;
        const was = act();
        if (n <= was && !(n === 3 && get(KEYS.act) !== '3')) return;
        set(KEYS.act, String(n));
        clearTimeout(zoneT); zoneT = 0;
        if (n === 2) {
          city.hoodEnter = null;
          city.hoodT0 = cityTime() + HOOD.firstAct2;
          city.lampT0 = Infinity;
          if (!cue('shimmer', { deg: 12 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
          talk({ who: 'Hermes', text: 'The camera is ready. Page beside the wall now, Silvia. Every difference, however small.' }, 's21-act2');
          feedback('The camera is set. Now hold the page “The Camera Obscura” beside the wall and find every change.', 'ok');
          say('The page says four changes, Silvia. Aurelia says the page is an optimist. Aim, focus, compare: the sky, the roofs, the street. Some things are small and want full sun; some come and go, so give each part of the wall time.');
        }
        if (n === 3) {
          if (!cue('shimmer', { deg: 18 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
          unzoom(true);
          lensShow(false);
          applyView();
          setTimeout(() => talk({ who: 'Hermes', text: 'Every change found. Three fires burn in that city, and only one hides our raiders. Make the case.' }, 's21-act3'), 400);
          feedback('Every change is found. Now name the hideout: choose one of the three fires, and two things you saw that point to it.', 'ok');
          say('Three chimneys smoke today, Silvia: the market lodge, the house with the shutters, and the narrow house by the market. Read “The Three Hearths” on your page again. Then choose the fire, and give me two things you saw that point to it alone.');
          caseHints.refresh();
        }
        render();
      }

      // ---- Act III: the case. One fire, two things seen ----
      const caseSel = { hearth: null, clues: [] };
      const CLUE_ORDER = CHANGE_ORDER.filter((c) => !CHANGES[c].fire);
      const STRONG = CLUE_ORDER.filter((c) => CHANGES[c].to === 'd');
      function chooseHearth(id) {
        if (isDone() || act() < 3 || !HEARTHS[id]) return;
        caseSel.hearth = id;
        cue('tick', { f: 1700, v: 0.06 });
        renderCase();
      }
      function chooseClue(c) {
        if (isDone() || act() < 3 || CLUE_ORDER.indexOf(c) < 0) return;
        const i = caseSel.clues.indexOf(c);
        if (i >= 0) caseSel.clues.splice(i, 1);
        else { caseSel.clues.push(c); if (caseSel.clues.length > 2) caseSel.clues.shift(); }
        cue('tick', { f: 2100, v: 0.05 });
        renderCase();
      }
      // the in-character answers to a weak case (a miss: the case stays as she left it)
      function caseReply(h, clues) {
        if (h === 'house_b') return { who: 'Aurelia', text: 'The lodge smoked on my page too, Silvia. A fire that burned yesterday tells us nothing new.' };
        if (h === 'house_c') return clues.indexOf('shutter') >= 0
          ? { who: 'Aurelia', text: 'Shutters closed and white smoke. I smell soap from here: a washing day. Secret, maybe. Not ours.' }
          : { who: 'Hermes', text: 'White smoke, soft as steam off a copper. And your two clues point at another door entirely.' };
        const weak = clues.filter((c) => STRONG.indexOf(c) < 0);
        if (weak.indexOf('shutter') >= 0) return { who: 'Hermes', text: 'The right smoke, perhaps. But those shutters belong to another house. Give me two things that point here.' };
        return { who: 'Hermes', text: 'The right smoke, perhaps. But that happened high over the whole city. Give me two things that point at this house alone.' };
      }
      function accuse() {
        if (isDone() || act() < 3) return 'done';
        const h = caseSel.hearth, clues = caseSel.clues.slice();
        if (!h || clues.length < 2) { feedback('Choose one fire, and two things you saw that point to it.', 'error'); return 'incomplete'; }
        if (h === CITY.target && clues.every((c) => STRONG.indexOf(c) >= 0)) { completeStation(); return 'win'; }
        set(KEYS.fails, String(fails() + 1));
        if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        const r = caseReply(h, clues);
        scenePick(h, 'same');
        if (el.feedback) el.feedback.dataset.calmQuiet = '1';
        feedback(r.who + ': “' + r.text + '”', 'error');
        talk(r);
        caseHints.fail();
        render();
        return 'wrong';
      }
      function renderCase() {
        const a3 = act() >= 3, done = isDone();
        if (el.hearths) {
          if (!el.hearths.childNodes.length) {
            HEARTH_ORDER.forEach((id) => {
              const lbl = HEARTHS[id].name.replace(/^the /, '');
              const label = lbl.charAt(0).toUpperCase() + lbl.slice(1);
              const b = button('camera-hearth-btn', '<span class="camera-hearth-dot" aria-hidden="true"></span>' + label);
              b.dataset.hearth = id;
              b.setAttribute('role', 'radio');
              b.addEventListener('click', () => chooseHearth(id));
              el.hearths.appendChild(b);
            });
          }
          el.hearths.querySelectorAll('.camera-hearth-btn').forEach((b) => {
            const on = (done ? CITY.target : caseSel.hearth) === b.dataset.hearth;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-checked', on ? 'true' : 'false');
            b.disabled = done;
          });
        }
        if (el.clues) {
          if (!el.clues.childNodes.length) {
            CLUE_ORDER.forEach((c) => {
              const b = button('camera-clue', CHANGES[c].chip);
              b.dataset.clue = c;
              b.setAttribute('aria-pressed', 'false');
              b.addEventListener('click', () => chooseClue(c));
              el.clues.appendChild(b);
            });
          }
          el.clues.querySelectorAll('.camera-clue').forEach((b) => {
            const on = caseSel.clues.indexOf(b.dataset.clue) >= 0;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', on ? 'true' : 'false');
            b.disabled = done;
          });
        }
        if (el.accuse) {
          el.accuse.disabled = done || !caseSel.hearth || caseSel.clues.length < 2;
          el.accuse.style.display = done ? 'none' : '';
        }
        if (el.caseNote) {
          el.caseNote.textContent = done ? '' : (caseSel.hearth ? 'The fire over ' + HEARTHS[caseSel.hearth].name : 'No fire chosen yet') + ' · ' + caseSel.clues.length + ' of 2 clues';
        }
        // the three fires on the wall glow while she chooses; the one she has chosen burns brighter
        if (live.hearths) live.hearths.querySelectorAll('.camera-hearth').forEach((g) => {
          const id = g.getAttribute('data-hearth');
          g.classList.toggle('is-on', (done ? CITY.target : caseSel.hearth) === id);
          g.setAttribute('tabindex', a3 && !done ? '0' : '-1');
        });
      }
      if (el.accuse) el.accuse.addEventListener('click', accuse);

      // ---- The city clock (requestAnimationFrame while the room is open; about 30 drawings a second) ----
      function cityTick(now) {
        city.raf = 0;
        if (modal.style.display === 'none') return;
        city.raf = requestAnimationFrame(cityTick);
        if (now - city.lastDraw < 33) return;
        city.lastDraw = now;
        drawCityLife();
      }
      function drawCityLife() {
        if (!drawn) return;
        const t = cityTime(), rm = reduced(), lp = lowPower(), a3 = act() >= 3 || isDone();
        // clouds drift over the sky, thicker as the sun goes in
        const sun = a3 ? 1 : sunAt(t);
        live.clouds.forEach((c, i) => {
          const x = rm ? 260 + i * 620 : ((t * 7 + i * 760) % 1800) - 220, y = 120 + i * 46;
          c.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y + ') scale(' + (1.1 + 0.25 * i) + ')');
          c.style.opacity = (0.22 + 0.7 * (1 - sun) * 2).toFixed(2);
        });
        // birds now and then across the sky (not on a slow machine, nor when motion is reduced)
        if (live.birds) {
          const on = !rm && !lp, x = ((t * 46) % 2400) - 300;
          live.birds.style.display = on && x < 1500 ? '' : 'none';
          if (on) live.birds.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + (150 + 18 * Math.sin(t / 3)).toFixed(1) + ')');
        }
        // the lamp
        if (live.lamp) live.lamp.classList.toggle('is-lit', !a3 && lampLit(t));
        // the hooded figure
        if (live.hooded) {
          const h = a3 ? null : hoodedAt(t);
          live.hooded.style.display = h ? '' : 'none';
          if (h) {
            const bob = h.walking && !rm ? -Math.abs(Math.sin(t * 7)) * 1.4 : 0;
            live.hooded.setAttribute('transform', 'translate(' + h.x.toFixed(1) + ' ' + (h.y + bob).toFixed(1) + ') scale(' + (h.dir < 0 ? -1 : 1) + ' 1)');
            live.hooded.style.opacity = h.op.toFixed(2);
          }
        }
        // the townsfolk (standing at their places when motion is reduced)
        live.folk.forEach((g, i) => {
          const f = rm ? { x: [560, 1010, 1180][i], y: HOOD.y, dir: 1 } : folkAt(i, t);
          g.style.display = f ? '' : 'none';
          if (!f) return;
          const bob = rm ? 0 : -Math.abs(Math.sin(t * 6 + i)) * 1.2;
          g.setAttribute('transform', 'translate(' + f.x.toFixed(1) + ' ' + (f.y + bob).toFixed(1) + ') scale(' + (f.dir < 0 ? -1 : 1) + ' 1)');
        });
        // the light: the wall follows the sun (a word the first time a cloud covers it)
        const b = a3 ? 1 : brightness(t);
        if (Math.abs(b - city.b) > 0.008) {
          city.b = b;
          applyView();
          statusLine();
        }
        if (!a3 && sun < 0.75 && !city.cloudSeen && revealed) {
          city.cloudSeen = true;
          talk({ who: 'Hermes', text: 'A cloud over the sun. The wall goes grey, and small things hide in grey. It will pass.' }, 's21-cloud');
        }
      }
      function startCity() {
        if (!city.t0) city.t0 = performance.now();
        cancelAnimationFrame(city.raf);
        city.b = -1;
        drawCityLife();
        city.raf = requestAnimationFrame(cityTick);
      }
      function stopCity() { cancelAnimationFrame(city.raf); city.raf = 0; }

      // a point of the screen to the engraving under it (through the turn of the picture and the zoom), and back again
      function screenToEng(cx, cy) {
        const turn = $('camera-turn');
        const m = turn && turn.getScreenCTM && turn.getScreenCTM();
        if (!m) return null;
        const q = new DOMPoint(cx, cy).matrixTransform(m.inverse());
        return toEng(q.x, q.y);
      }
      function engToScreen(ex, ey) {
        const turn = $('camera-turn');
        const m = turn && turn.getScreenCTM && turn.getScreenCTM();
        if (!m) return null;
        const c = toCity(ex, ey), q = new DOMPoint(c[0], c[1]).matrixTransform(m);
        return [q.x, q.y];
      }
      function pointAtScreen(cx, cy) {
        const e = screenToEng(cx, cy);
        return e ? pointAt(e[0], e[1]) : 'none';
      }

      function ensurePursuit(cb) {
        if (window.EclipseS21Pursuit) { if (typeof cb === 'function') cb(); return; }
        const sc = document.createElement('script');
        sc.src = './hub/js/stations/s21-rooftop-pursuit.js';
        sc.onload = () => { if (typeof cb === 'function') cb(); };
        (document.body || document.head).appendChild(sc);
      }

      function showPursuitBridge() {
        ensurePursuit(() => {
          if (window.EclipseS21Pursuit) {
            window.EclipseS21Pursuit.showBridge({
              modal,
              onSkip: () => showReward(),
              onDone: () => { applyVictory(); showReward(); }
            });
          } else {
            showReward();
          }
        });
      }

      function completeStation() {
        stopCoast();
        CHANGE_ORDER.forEach(remember);
        set(KEYS.act, '3');
        set(KEYS.done, 'true');
        if (window.EclipseCloud && typeof window.EclipseCloud.flush === 'function') window.EclipseCloud.flush();
        finale();
        sparkAt('smoke'); drawMarks('smoke');
        talk({ who: 'Aurelia', text: 'The narrow house. Dark smoke, my sign on its door, a lamp in its window. I am already at the wall.' });
        sceneFound();
        cue('flame', { dur: 1.4 });   // the raiders' fire, still warm
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        feedback('The narrow house by the market: cold on the page, breathing dark fire today, and everything you named points to its door. The raiders hide there.', 'ok');
        applyVictory();
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        if (modal.style.display !== 'none') {
          justSet = true;   // the mirror is refreshed once the modal closes, so its flash is seen
          if (el.done) setTimeout(() => el.done.focus({ preventScroll: true }), 60);
          // after the finale, invite Silvia to scan the Sheet 20A QR for The Rooftop Pursuit bonus chase (or skip straight to Fragment II)
          clearTimeout(rewardTimer);
          rewardTimer = setTimeout(() => {
            if (localStorage.getItem('order_s21_pursuit_completed') === 'true') showReward();
            else showPursuitBridge();
          }, G && !reduced() ? 15500 + FINALE_MS : 900);
        } else {
          showMirror();
        }
        justWon = true;
        say("The narrow house by the market, Silvia. Cold yesterday, smoking today. Aurelia laid her hand flat on the wall where its chimney was, and the whole picture trembled. The raiders were not in the house: only a fire still warm in the cellar, and on the hearth, wrapped in a sooty cloth, a piece of mirror the size of my hand. Fragment II. There is a window in it, with a candle in the window, and no window in this city has a candle like it. In the dark glass behind us a woman in a grey gown tilted her head and drew her straight line in the air.");
      }
      let justSet = false;

      // ---- The reward (hub/js/reward-screen.js): the eleven changes on the wall, the case, Fragment II, what lay under the house ----
      let justWon = false, rewardTimer = 0;
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Camera Obscura', className: 'camera-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 22 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none') return;
        const list = found(), seen = list.length, notes = cityHints.level() + caseHints.level(), misses = fails();
        let t = 1.4;
        // the city of the page, upright and in ink, with the eleven changes drawn in (the lamp lit) and ringed: the fire in red
        const [cy0, cy1] = ENGRAVING.crop;
        const city = '<svg class="camera-rw-city" viewBox="0 ' + cy0 + ' ' + ENGRAVING.w + ' ' + (cy1 - cy0) + '" role="img" aria-label="The city on the wall, upright, with the eleven changes ringed">'
          + '<rect class="camera-rw-paper" x="0" y="' + cy0 + '" width="' + ENGRAVING.w + '" height="' + (cy1 - cy0) + '"/>'
          + '<image href="' + ENGRAVING.ink + '" x="0" y="' + cy0 + '" width="' + ENGRAVING.w + '" height="' + (cy1 - cy0) + '" preserveAspectRatio="none"/>'
          + changesMarkup(true)
          + '<g class="camera-rw-hooded" transform="translate(' + HOOD.to + ' ' + HOOD.y + ')">' + figureMarkup('hooded') + '</g>'
          + CHANGE_ORDER.map((c, i) => {
            const m = CHANGE_ART[c].mark, has = list.indexOf(c) >= 0;
            return '<path class="camera-rw-ring' + (c === 'smoke' ? ' is-fire' : '') + (has ? '' : ' is-missed') + '" pathLength="100" style="--t:' + (1.2 + i * 0.22).toFixed(2) + 's" d="' + handRing(m[0], m[1], m[2] * 1.05) + '"/>';
          }).join('') + '</svg>';
        const map = city + '<ul class="drw-lines camera-rw-changes">' + CHANGE_ORDER.map((c) => {
          const has = list.indexOf(c) >= 0, v = (t += 0.16).toFixed(2);
          return '<li class="' + (has ? 'is-found' : 'is-missed') + (c === 'smoke' ? ' is-fire' : '') + '" style="--t:' + v + 's">' + (has ? '✓ ' : '· ') + CHANGES[c].chip
            + (has ? '' : ': not seen') + '</li>';
        }).join('') + '</ul>';
        if (window.EclipseGlyphCard) window.EclipseGlyphCard.grant('N', 's21');
        // Hermes's radio line and the last notice step aside: the reward covers the stage, and they would lie over it
        modal.querySelectorAll('.game-radio.is-on, .calm-toast.is-on').forEach((n) => n.classList.remove('is-on'));
        const pursuitDone = localStorage.getItem('order_s21_pursuit_completed') === 'true';
        let pursuitStats = null;
        try { pursuitStats = JSON.parse(localStorage.getItem('order_s21_pursuit_stats') || 'null'); } catch (e) {}
        const relics = [{ id: 'mirror_fragment_2', img: './assets/items/item_mirror_fragment_2.png', name: 'Fragment II', desc: 'Two ninths of the mirror of Tower III', isNew: justWon }];
        if (pursuitDone) {
          relics.push({ id: 'scout_spyglass', img: './assets/items/item_scout_spyglass.svg', name: 'The Scout’s Brass Spyglass', desc: 'Bonus relic · won in The Rooftop Pursuit', isNew: justWon });
        }
        const blocks = [
          { label: 'The case', lines: ['Three fires burned: the market lodge (as on the page), the house with the shutters (white smoke: a washing day), and the narrow house by the market (dark smoke, spitting sparks).',
            'The split circle on its narrow door, the hooded figure who slipped in there, the lamp signalling from its window, the cart of firewood at its side.'] },
          { label: 'Under the narrow house', lines: ['A fire still warm in the cellar, and on the hearth, wrapped in a sooty cloth, a piece of mirror the size of a hand.', 'In it, a window with a candle, and no window in this city has a candle like it.'] },
          { label: 'In the dark glass', lines: ['A woman in a grey gown tilts her head, and draws her straight line in the air.'] }
        ];
        if (sunlit()) blocks.push({ label: 'The satchel lent', lines: ['The signal mirror of the Desert, tilted at the shutters: more sun through the lens. It went back into the satchel.'] });
        if (pursuitDone) {
          const pTime = pursuitStats && pursuitStats.timeSec ? pursuitStats.timeSec + ' s' : 'fast time';
          const pFlawless = pursuitStats && pursuitStats.hits === 0 ? ' — without taking a single hit.' : '.';
          blocks.push({ label: 'The Rooftop Pursuit', lines: ['You chased the hooded scout across the smoking roofs in ' + pTime + ' and snatched a notched brass spyglass' + pFlawless] });
        }
        reward.show({
          kicker: 'Station 21 · The Camera Obscura', title: 'The Hideout Is Found',
          sub: 'The city hung upright and sharp on the wall, eleven changes were found, and the case pointed to one narrow door.',
          mapLabel: 'The city on the wall', map,
          stats: [[seen, 'change seen on the wall', 'changes seen on the wall'], [misses, 'wrong guess', 'wrong guesses'], [notes, 'note from Hermes', 'notes from Hermes']],
          flawless: misses === 0 && notes === 0 ? '✦ Not one wrong guess, not one note ✦' : '',
          glyph: 'N',
          relics,
          blocks,
          next: 'Next · Hermes on the Field Wire', stay: 'Stay in the dark room'
        });
      }
      // as at the Gate of Masks: the new relic's card first, then straight to Hermes on the Field Wire (Fragment II already in the mirror)
      function leaveForWire() {
        justSet = false;
        closeCameraModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
          else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ Fragment II is in the mirror of Tower III ✦ Hermes is waiting for you on the Field Wire.');
        };
        if (justWon && typeof window.openItemAcquiredModal === 'function') { justWon = false; setTimeout(() => window.openItemAcquiredModal({ id: 'mirror_fragment_2' }, go), 260); }
        else go();
      }
      function drawFragment() {
        const D = window.STAGE_MIRROR;
        if (!el.fragment || !D || el.fragment.childNodes.length) return;
        const pts = D.shards[1].points;
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
        el.fragment.setAttribute('viewBox', (x0 - 6) + ' ' + (y0 - 6) + ' ' + (s + 12) + ' ' + (s + 12));
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + ' Z';
        const defs = mk('defs', {}, el.fragment);
        mk('path', { d }, mk('clipPath', { id: 'camera-frag-clip' }, defs));
        const grad = mk('linearGradient', { id: 'camera-frag-glass', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
        mk('stop', { offset: '0', 'stop-color': '#4a2a18' }, grad);
        mk('stop', { offset: '0.6', 'stop-color': '#2a1430' }, grad);
        mk('stop', { offset: '1', 'stop-color': '#120a1c' }, grad);
        mk('path', { d, fill: 'url(#camera-frag-glass)' }, el.fragment);
        const lines = mk('g', { 'clip-path': 'url(#camera-frag-clip)', fill: 'none', stroke: '#f6e3b0', 'stroke-width': 2, 'stroke-linecap': 'round' }, el.fragment);
        D.facade.forEach((pl) => mk('path', { d: pl.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') }, lines));
        mk('path', { d, fill: 'none', stroke: '#f7dc8c', 'stroke-width': 3 }, el.fragment);
      }
      function applyVictory() {
        if (el.victoryText) {
          el.victoryText.textContent = 'Silvia set up the camera, turned the lens until the city stood upright, brought the sky, the roofs and the street into focus, and found all eleven changes against the page “The Camera Obscura”. Of the three fires she named the right one: above the narrow house by the market, a third chimney breathing fire, with the sign of the Ashes on its narrow door. Where the raiders had lit their hearth, the second piece of the mirror of Tower III was waiting in the ashes.';
        }
        drawFragment();
        if (el.done && el.done.parentNode) {
          let pBtn = el.done.parentNode.querySelector('.camera-pursuit-btn');
          if (!pBtn) {
            pBtn = document.createElement('button');
            pBtn.type = 'button';
            pBtn.className = 'camera-pursuit-btn';
            pBtn.addEventListener('click', () => {
              ensurePursuit(() => {
                if (window.EclipseS21Pursuit) {
                  window.EclipseS21Pursuit.open({ fromQR: false, onDone: () => { applyVictory(); showReward(); } });
                }
              });
            });
            el.done.parentNode.insertBefore(pBtn, el.done.nextSibling);
          }
          const pDone = localStorage.getItem('order_s21_pursuit_completed') === 'true';
          pBtn.textContent = pDone ? '🏃 Replay The Rooftop Pursuit' : '🏃 Play Bonus Chase (Rooftop Pursuit)';
        }
      }

      // ---- The Desert signal mirror (a use of the satchel approved on 4 Dec): Hermes reaches it out between the barred
      // shutters behind the hole and tilts it to the sun. More light goes through the lens: the picture on the wall burns
      // brighter and comes sharp a few degrees sooner. Optional, once, and lent, not spent: the mirror stays in the satchel.
      // Two ways in: Hermes asks once a visit after a miss (twice in all if she says "Not now"), or the Use button ----
      let sunAsked = false, sunAskT = 0, sunTray = false;
      const sunHas = () => { const ru = window.RelicUse; return !!(ru && ru.has && ru.has('signal_mirror')); };
      function sunGlint() {
        if (!el.picture || reduced()) return;
        let g = el.picture.querySelector('.camera-sunglint');
        if (!g) { g = document.createElement('div'); g.className = 'camera-sunglint'; g.setAttribute('aria-hidden', 'true'); el.picture.appendChild(g); }
        g.classList.remove('is-on'); void g.offsetWidth; g.classList.add('is-on');
      }
      function sunUse() {
        if (isDone() || modal.style.display === 'none') return false;
        if (sunlit()) {
          sunGlint(); cue('shimmer', { deg: 8 });
          say('The mirror is already at the shutters, Silvia, tilted to the sun. The wall has all the light it can hold.');
          return true;
        }
        const before = sharp();
        set(KEYS.sun, 'used');
        view.sunT = performance.now();
        applyAngle();
        if (sharp() && !before) {
          detentSound(0); sceneSharp(true);
          if (el.feedback && /still blurred/.test(el.feedback.textContent)) feedback('', '');
        }
        sunGlint();
        if (!cue('shimmer', { deg: 8 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        react('wonder'); aureliaDoes('nod');
        subtitle('Hermes reaches the little signal mirror out between the barred shutters and tilts it to the sun. The coin of light in the wall flares, and the city on the far wall burns brighter.', 5.5, 'act');
        say('Your little mirror from the desert, Silvia. I found a crack of sun between the old shutters and tilted it at the hole: more light through the lens, and the city on the wall burns brighter. It comes sharp a breath sooner, too. And the mirror goes back in the satchel: it is only lent.');
        render();
        return true;
      }
      function askSun() {
        const ru = window.RelicUse;
        if (!ru || sunlit() || isDone() || !sunHas() || modal.style.display === 'none') return;
        if (ru.isOpen() || (cine && cine.active) || (el.howto && !el.howto.hidden) || (reward && reward.isOpen()) || gs.id != null) { sunAsked = false; return; }   // (another moment, or her hand on the lens: the next miss may ask)
        sunTray = true;
        ru.ask({
          who: 'Hermes asks',
          ask: 'One coin of daylight for a whole city, Silvia: no wonder the picture is so faint. If I could throw more sun at that hole... Have we anything that catches the sun?',
          want: 'signal_mirror',
          wrong: {
            spyglass_lens: 'The spyglass gathers light for one eye. I want to throw it at the hole.',
            lamp_oil: 'A lamp at the hole would only show us the lamp. It is the sun I want.',
            flint_tinder: 'A spark is no sun, Silvia.',
            founders_lamp: 'Empty, and a lamp would only show us the lamp. It is the sun I want.'
          },
          cancel: 'Not now',
          onRight: () => { sunTray = false; sunUse(); },
          onCancel: () => {
            sunTray = false;
            set(KEYS.sun, get(KEYS.sun) === 'not_now' ? 'not_now_2' : 'not_now');
            if (modal.style.display !== 'none') say('As you like. The dark room has patience, and so have I.');
          }
        });
      }
      function maybeAskSun() {
        if (sunAsked || sunlit() || isDone() || get(KEYS.sun) === 'not_now_2' || !sunHas()) return;
        sunAsked = true;   // once a visit
        clearTimeout(sunAskT);
        sunAskT = setTimeout(askSun, reduced() ? 700 : 1900);   // (after her miss has been read)
      }
      if (window.RelicUse) {
        window.RelicUse.register('signal_mirror', () => {
          if (modal.style.display === 'none' || isDone() || (cine && cine.active)) return false;
          return sunUse();
        });
      }

      function render() {
        const done = isDone(), list = found(), a = act(), zs = zonesSet();
        cityTexts[1] = zoneText();
        cityHints.refresh();
        caseHints.refresh();
        // the eleven changes: a slot each, ticked as they are found (only the count shows what is left, never where)
        if (el.changes) {
          if (el.changes.children.length !== TOTAL) {
            el.changes.textContent = '';
            CHANGE_ORDER.forEach(() => el.changes.appendChild(document.createElement('li')));
          }
          CHANGE_ORDER.forEach((c, i) => {
            const chip = el.changes.children[i], has = list.indexOf(c) >= 0, was = chip.classList.contains('is-found');
            chip.className = 'camera-change' + (has ? ' is-found' : '') + (has && !was && chip.dataset.drawn ? ' is-fresh' : '');
            chip.textContent = has ? '✓ ' + CHANGES[c].chip : '? A change not yet seen';
            chip.dataset.drawn = '1';
          });
          // (the found ones first, in the order of the city; the rest wait at the end)
          const items = Array.prototype.slice.call(el.changes.children);
          items.sort((x, y) => (y.classList.contains('is-found') ? 1 : 0) - (x.classList.contains('is-found') ? 1 : 0)).forEach((li) => el.changes.appendChild(li));
        }
        if (el.setup) {
          if (!el.setup.children.length) ZONE_ORDER.forEach((z) => { const li = document.createElement('li'); li.dataset.zone = z; el.setup.appendChild(li); });
          Array.prototype.forEach.call(el.setup.children, (li) => {
            const z = li.dataset.zone, ok = a >= 2 || zs.indexOf(z) >= 0;
            li.className = 'camera-setup-item' + (ok ? ' is-set' : '') + (z === aim && !ok ? ' is-aimed' : '');
            li.textContent = (ok ? '✓ ' : '○ ') + ZONES[z].label + (ok ? ': sharp' : z === aim ? ': aimed, not yet sharp' : '');
          });
        }
        statusLine();
        if (el.hint) el.hint.style.display = 'none';   // (the notes of Ask Hermes stand under the notice, hint-ladder.js)
        if (el.part2) el.part2.style.display = a >= 2 || done ? '' : 'none';
        if (el.part3) el.part3.style.display = a >= 3 || done ? '' : 'none';
        renderCase();
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        if (el.ring) el.ring.setAttribute('aria-disabled', done ? 'true' : 'false');
        const controls = el.ring && el.ring.closest('.camera-controls');
        if (controls) controls.style.display = done ? 'none' : '';
        modal.querySelectorAll('.chasm3d-where, .camera-lead').forEach((n) => { n.style.display = done ? 'none' : ''; });
        if ((done || a >= 3) && angle !== 0) setAngle(0);
        if (el.svg) el.svg.classList.toggle('is-won', done);
        syncDeck();
        deckShow();
        syncWorld();
        // the dark room has no music, but its bed follows the hunt like the others
        const amb = window.EclipseAmbience;
        if (amb && amb.intensity) amb.intensity(done ? 0.6 : 0.3 + 0.03 * list.length + (a >= 3 ? 0.08 : 0));
      }

      // ---- The dark room in 3D. The picture falls on the far wall (z = WALL_Z); the hole is in the wall behind the viewer ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const ROOM_W = 7, ROOM_H = 4.6, WALL_Z = -3.2, BACK_Z = 4.6;
      const PW = 5.2, PH = 2.6, PY = 2.55;                  // the picture on the wall: the whole viewBox (-40..1240 × 0..640)
      const HOLE = [0, 2.6, BACK_Z - 0.02];
      const GLASS = [1.85, 1.95, BACK_Z - 0.06];             // the dark glass on the back wall, where the Mirror Speaker shows
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
      let G = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const view = { snapNext: true, phase: '', sharpT: 0, pickT: 0, pickAt: null, pickKind: '', foundT: 0, endTimers: [], rect: '' };
      // where a point of the picture (viewBox units, upright) lands on the wall
      const wallPoint = (x, y) => [-PW / 2 + (x + 40) / 1280 * PW, PY + PH / 2 - y / 640 * PH, WALL_Z + 0.03];
      const placeAt = (id) => { const p = placeById[id]; return p ? wallPoint((p.box[0] + p.box[2]) / 2, (p.box[1] + p.box[3]) / 2) : [0, PY, WALL_Z]; };

      // The city as light on plaster, for the moments the camera does not look straight at the wall (the opening, the end)
      // (the same engraving and the same four changes as the picture she points at; painted again once the engraving has loaded)
      const engImg = new Image();
      engImg.decoding = 'async';
      function cityCanvas(cv) {
        cv = cv || document.createElement('canvas');
        cv.width = 1024; cv.height = 512;
        const g = cv.getContext('2d'), k = 1024 / 1280;
        g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
        g.save(); g.scale(k, k); g.translate(40, 0);
        g.save(); g.translate(EX, EY); g.scale(EK, EK);
        if (engImg.complete && engImg.naturalWidth) g.drawImage(engImg, 0, ENGRAVING.crop[0], ENGRAVING.w, ENGRAVING.crop[1] - ENGRAVING.crop[0]);
        g.lineJoin = 'round'; g.lineCap = 'round';
        Object.keys(CHANGE_ART).forEach((c) => {
          const a = CHANGE_ART[c];
          g.fillStyle = 'rgba(255,241,204,0.16)'; a.fill.forEach((d) => g.fill(new Path2D(d)));
          g.strokeStyle = 'rgba(255,241,204,0.95)'; g.lineWidth = 2.4; a.line.forEach((d) => g.stroke(new Path2D(d)));
        });
        g.restore();
        CITY.smoke.forEach((s) => {
          for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(s.x + (i % 2 ? 6 : -4), s.y - 8 - i * 15, 5 + i * 2.4, 0, Math.PI * 2); g.strokeStyle = 'rgba(243,226,184,0.6)'; g.lineWidth = 1.6; g.stroke(); }
        });
        g.restore();
        return cv;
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
        scene.background = new T.Color(0x020103);
        scene.fog = new T.Fog(0x020103, 9, 22);
        const camera = new T.PerspectiveCamera(50, 16 / 10, 0.05, 100);
        const paint = SC.paint();
        if (SC.env) SC.env(renderer, scene, { mode: 'stage' });
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };

        // ---- Almost no light: a breath of blue from nowhere, and the beam from the hole ----
        const hemi = new T.HemisphereLight(0x3a3a5a, 0x0a0606, 0.08);
        scene.add(hemi);
        const beam = new T.SpotLight(0xfff0d0, 0.9, 14, 0.42, 0.55, 1.2);
        beam.position.set(HOLE[0], HOLE[1], HOLE[2] - 0.05);
        beam.target.position.set(0, PY, WALL_Z);
        beam.castShadow = true; beam.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
        beam.shadow.bias = -0.0004; beam.shadow.camera.near = 0.5; beam.shadow.camera.far = 12;
        scene.add(beam); scene.add(beam.target);

        // ---- The room, a cellar of Tower III: walls of grey-violet ashlar under a low barrel vault, pilasters and blind arches
        // down both sides, a cornice all round, old oak panelling at the foot of the walls, a floor of worn boards inside a
        // border of flags. The far wall keeps a plain lime-washed panel in a stone frame: the picture falls on it ----
        const HALF = ROOM_W / 2, RISE = 1.25, VR = (HALF * HALF + RISE * RISE) / (2 * RISE), VCY = ROOM_H + RISE - VR, VA = Math.asin(HALF / VR);
        const CORN = 4.2, DADO = 0.95, PZ = [WALL_Z + 0.32, -0.6, 2.0, BACK_Z - 0.32];   // cornice and panelling heights; the pilasters down each side
        const rep = (t, rx, ry) => {
          const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry);
          if (t.userData && t.userData.__pbr) c.userData = { __pbr: t.userData.__pbr };
          return c;
        };
        const place = new T.Object3D();
        // the same piece many times in one draw: each place is [x, y, z, yaw]
        const many = (geo, mat, places, cast) => {
          const m = new T.InstancedMesh(geo, mat, places.length);
          places.forEach(([x, y, z, ry], i) => { place.position.set(x, y, z); place.rotation.set(0, ry || 0, 0); place.updateMatrix(); m.setMatrixAt(i, place.matrix); });
          m.castShadow = !!cast; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
          return m;
        };
        const flat = (geo, mat, x, y, z, ry) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; scene.add(m); return m; };
        const ashTex = SC.tex.ashlar(21, 7, 4, [168, 160, 184]), rough = SC.tex.masonry(33, 5, 3);
        const marbleTrim = SC.tex.marble(0x7c7690, 0x3e3a52, 21);
        const coursed = (tx, rx, ry, color) => paint({ map: rep(tx, rx, ry), color, roughness: 0.88, envMapIntensity: 0.45 });
        const stone = coursed(ashTex, 2.6, 1.6, 0x48445c);
        const trimMat = paint({ map: rep(marbleTrim, 1, 1), color: 0x625e78, roughness: 0.62, envMapIntensity: 0.55 }, 0xb8c0ff, 0.1);
        const trimDark = paint({ map: rep(marbleTrim, 1, 1), color: 0x383448, roughness: 0.68, envMapIntensity: 0.45 }, 0xb8c0ff, 0.08);
        [-1, 1].forEach((sd) => { solid(new T.BoxGeometry(0.3, ROOM_H, BACK_Z - WALL_Z + 0.6), stone, sd * (HALF + 0.15), ROOM_H / 2, (BACK_Z + WALL_Z) / 2).castShadow = false; });
        const far = solid(new T.BoxGeometry(ROOM_W + 0.6, ROOM_H, 0.3), stone, 0, ROOM_H / 2, WALL_Z - 0.15); far.castShadow = false;
        // a wall's outline with the lunette of the vault on top (in its own x, y), and a hole in it if it needs one
        const arcPts = (r, a0, a1, cx, cy, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return new T.Vector2(cx + Math.sin(a) * r, cy + Math.cos(a) * r); });
        const lunette = (from) => {
          const sh = new T.Shape(); sh.moveTo(-HALF - 0.02, from); sh.lineTo(HALF + 0.02, from);
          arcPts(VR + 0.02, VA, -VA, 0, VCY, 24).forEach((v) => sh.lineTo(v.x, v.y)); sh.closePath();
          return sh;
        };
        const uvMetres = (geo, tw, th, turn) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i) / tw, v = uv.getY(i) / th; if (turn) uv.setXY(i, v, u); else uv.setXY(i, u, v); } return geo; };
        const stoneFlat = coursed(ashTex, 1, 1, 0x48445c);
        flat(uvMetres(new T.ShapeGeometry(lunette(ROOM_H - 0.01), 24), 2.1, 2.3), stoneFlat, 0, 0, WALL_Z + 0.001);
        // the back wall: one face, its lunette, the door they came in by (left, seen from the room) cut through it
        const DOOR = { x: -2.25, w: 0.56, h: 2.05 };
        const backShape = lunette(0);   // (from the floor up: the whole wall)
        const doorPath = (pad) => {
          const pth = new T.Path(), x = -DOOR.x;   // (the face is turned round to look into the room: its x runs the other way)
          pth.moveTo(x - DOOR.w - pad, 0); pth.lineTo(x - DOOR.w - pad, DOOR.h); pth.absarc(x, DOOR.h, DOOR.w + pad, Math.PI, 0, true); pth.lineTo(x + DOOR.w + pad, 0); pth.closePath();
          return pth;
        };
        backShape.holes.push(doorPath(0));
        flat(uvMetres(new T.ShapeGeometry(backShape, 24), 2.1, 2.3), stoneFlat, 0, 0, BACK_Z, Math.PI);
        // the vault: courses of stone running the length of the room, darker towards the crown where no light reaches
        const vaultGeo = (() => {
          const n = lowPower ? 18 : 30, pos = [], nor = [], uv = [], col = [], idx = [];
          for (let i = 0; i <= n; i++) {
            const a = -VA + 2 * VA * i / n, x = Math.sin(a) * VR, y = VCY + Math.cos(a) * VR, k = 0.55 + 0.45 * Math.pow(Math.abs(a) / VA, 1.5);
            [WALL_Z - 0.02, BACK_Z + 0.02].forEach((z) => { pos.push(x, y, z); nor.push(-Math.sin(a), -Math.cos(a), 0); uv.push(a * VR / 2.4, z / 2.2); col.push(k, k, k); });
            if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
          return g;
        })();
        scene.add(new T.Mesh(vaultGeo, paint({ map: rep(rough.map, 1, 1), bumpMap: rep(rough.bump, 1, 1), bumpScale: 0.8, color: 0x44405a, vertexColors: true })));
        // transverse ribs over every pair of pilasters
        const ribGeo = new T.TorusGeometry(VR - 0.06, 0.12, 6, 28, 2 * VA).rotateZ(Math.PI / 2 - VA).scale(1, 1, 1.7);
        many(ribGeo, trimMat, PZ.map((z) => [0, VCY, z, 0]));
        // pilasters: base, fluted shaft, capital; down both sides and in the two corners of the far wall
        const fluteTex = P.canvasTex(64, 256, (g, w, h) => {
          g.fillStyle = '#9a96ae'; g.fillRect(0, 0, w, h);
          const r = P.rng(2121);
          for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '40,36,60' : '230,226,246') + ',' + (0.05 + r() * 0.08) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 4, 2 + r() * 14); }
          for (let k = 0; k < 4; k++) {
            const x = (k + 0.5) * w / 4, gr = g.createLinearGradient(x - 6, 0, x + 6, 0);
            gr.addColorStop(0, 'rgba(24,20,40,0.55)'); gr.addColorStop(0.5, 'rgba(24,20,40,0.15)'); gr.addColorStop(1, 'rgba(250,246,255,0.35)');
            g.fillStyle = gr; g.fillRect(x - 6, 10, 12, h - 20);
          }
        });
        const pilMat = paint({ map: fluteTex, color: 0x6a6684 }, 0xb8c0ff, 0.1);
        const pil = [];
        PZ.forEach((z) => { pil.push([-HALF, 0, z, Math.PI / 2]); pil.push([HALF, 0, z, -Math.PI / 2]); });
        [-1, 1].forEach((sd) => pil.push([sd * (HALF - 0.32), 0, WALL_Z, 0]));
        const at = (list, dy, out) => list.map(([x, y, z, ry]) => [x + Math.sin(ry) * out, y + dy, z + Math.cos(ry) * out, ry]);
        many(new T.BoxGeometry(0.42, CORN - 0.55, 0.14), pilMat, at(pil, 0.35 + (CORN - 0.55) / 2, 0.07));
        many(new T.BoxGeometry(0.56, 0.35, 0.22), trimMat, at(pil, 0.175, 0.11));
        many(new T.BoxGeometry(0.54, 0.08, 0.2), trimMat, at(pil, 0.39, 0.1));
        many(new T.BoxGeometry(0.58, 0.2, 0.24), trimMat, at(pil, CORN - 0.1, 0.12));
        many(new T.CylinderGeometry(0.035, 0.035, 0.5, 8, 1).rotateZ(Math.PI / 2), trimDark, at(pil, CORN - 0.25, 0.15));   // (the volutes of the capital, read as a roll)
        // the cornice round the room, over a plain frieze, with a row of dentils under its lip
        const lengthX = ROOM_W + 0.02, lengthZ = BACK_Z - WALL_Z + 0.02, midZ = (BACK_Z + WALL_Z) / 2;
        const corniceBox = (h, d, y, mat) => {
          [[0, WALL_Z + d / 2, lengthX, 0], [0, BACK_Z - d / 2, lengthX, 0]].forEach(([x, z, l]) => flat(new T.BoxGeometry(l, h, d), mat, x, y, z));
          [-1, 1].forEach((sd) => flat(new T.BoxGeometry(d, h, lengthZ), mat, sd * (HALF - d / 2), y, midZ));
        };
        corniceBox(0.22, 0.08, CORN + 0.11, trimMat);
        corniceBox(0.12, 0.26, CORN + 0.3, trimMat);
        corniceBox(0.06, 0.32, CORN + 0.39, trimDark);
        const dent = [];
        for (let x = -HALF + 0.2; x <= HALF - 0.2; x += 0.2) { dent.push([x, CORN + 0.19, WALL_Z + 0.12, 0]); dent.push([x, CORN + 0.19, BACK_Z - 0.12, 0]); }
        for (let z = WALL_Z + 0.2; z <= BACK_Z - 0.2; z += 0.2) { dent.push([-HALF + 0.12, CORN + 0.19, z, 0]); dent.push([HALF - 0.12, CORN + 0.19, z, 0]); }
        many(new T.BoxGeometry(0.08, 0.08, 0.08), trimDark, dent);
        // blind arches between the pilasters: an archivolt in relief, and the wall inside it set back in shadow
        const archRing = (r, jamb, w, depth) => {
          const sh = new T.Shape();
          sh.moveTo(-r - w, 0); sh.lineTo(-r - w, jamb); sh.absarc(0, jamb, r + w, Math.PI, 0, true); sh.lineTo(r + w, 0); sh.lineTo(r, 0); sh.lineTo(r, jamb);
          sh.absarc(0, jamb, r, 0, Math.PI, false); sh.lineTo(-r, 0); sh.closePath();
          return new T.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 18 });
        };
        const bays = [];
        [[PZ[0], PZ[1]], [PZ[1], PZ[2]], [PZ[2], PZ[3]]].forEach(([z0, z1]) => { bays.push([-HALF, DADO + 0.12, (z0 + z1) / 2, Math.PI / 2, z1 - z0]); bays.push([HALF, DADO + 0.12, (z0 + z1) / 2, -Math.PI / 2, z1 - z0]); });
        const BAY_R = 0.72, BAY_J = 1.75;
        const recessTex = P.canvasTex(128, 256, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0c0a12'); gr.addColorStop(0.5, '#1c1826'); gr.addColorStop(1, '#262232');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          const sg = g.createLinearGradient(0, 0, w, 0); sg.addColorStop(0, 'rgba(0,0,0,0.55)'); sg.addColorStop(0.2, 'rgba(0,0,0,0)'); sg.addColorStop(0.8, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0.55)');
          g.fillStyle = sg; g.fillRect(0, 0, w, h);
        });
        const recessShape = new T.Shape();
        recessShape.moveTo(-BAY_R, 0); recessShape.lineTo(-BAY_R, BAY_J); recessShape.absarc(0, BAY_J, BAY_R, Math.PI, 0, true); recessShape.lineTo(BAY_R, 0); recessShape.closePath();
        const recessGeo = new T.ShapeGeometry(recessShape, 18);
        { const uv = recessGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + BAY_R) / (2 * BAY_R), uv.getY(i) / (BAY_J + BAY_R)); }
        many(recessGeo, paint({ map: recessTex, color: 0x8a8698 }), bays.map(([x, y, z, ry]) => [x + Math.sin(ry) * 0.004, y, z, ry]));
        many(archRing(BAY_R, BAY_J, 0.11, 0.035), trimMat, bays.map(([x, y, z, ry]) => [x, y, z, ry]));
        many(new T.BoxGeometry(2 * BAY_R + 0.36, 0.07, 0.16), trimMat, bays.map(([x, y, z, ry]) => [x + Math.sin(ry) * 0.08, y - 0.02, z, ry]));   // (each arch's sill)
        // oak panelling at the foot of the walls, with a rail along its top
        const dadoTex = P.canvasTex(256, 128, (g, w, h) => {
          g.fillStyle = '#3a2216'; g.fillRect(0, 0, w, h);
          const r = P.rng(1471);
          for (let i = 0; i < 140; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '20,10,6' : '120,80,50') + ',' + (0.08 + r() * 0.12) + ')'; g.fillRect(r() * w, r() * h, 6 + r() * 40, 1); }
          [[0.06, 0.94]].forEach(() => {
            for (let k = 0; k < 2; k++) {
              const x0 = k * w / 2 + 12, x1 = (k + 1) * w / 2 - 12, y0 = 18, y1 = h - 14;
              g.fillStyle = 'rgba(90,58,34,0.6)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
              g.fillStyle = 'rgba(255,214,160,0.22)'; g.fillRect(x0, y0, x1 - x0, 3); g.fillRect(x0, y0, 3, y1 - y0);
              g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x0, y1 - 3, x1 - x0, 3); g.fillRect(x1 - 3, y0, 3, y1 - y0);
            }
          });
        });
        const dadoMat = (len) => paint({ map: rep(dadoTex, len / 1.6, 1), color: 0x9a7a66 }, 0xffc890, 0.08);
        const railMat = paint({ map: SC.tex.wood(0x4a2c1a, 5), color: 0x8a6a52 }, 0xffc890, 0.12);
        const doorL = DOOR.x - DOOR.w - 0.16, doorR = DOOR.x + DOOR.w + 0.16;   // (the panelling stops at the door's frame)
        [[0, WALL_Z + 0.02, lengthX, 0], [(-HALF + doorL) / 2, BACK_Z - 0.02, doorL + HALF, Math.PI], [(doorR + HALF) / 2, BACK_Z - 0.02, HALF - doorR, Math.PI]].forEach(([x, z, l, ry]) => {
          flat(new T.BoxGeometry(l, DADO, 0.04), dadoMat(l), x, DADO / 2, z, ry);
          flat(new T.BoxGeometry(l, 0.07, 0.09), railMat, x, DADO + 0.03, z, ry);
        });
        [-1, 1].forEach((sd) => {
          flat(new T.BoxGeometry(0.04, DADO, lengthZ), dadoMat(lengthZ), sd * (HALF - 0.02), DADO / 2, midZ);
          flat(new T.BoxGeometry(0.09, 0.07, lengthZ), railMat, sd * (HALF - 0.04), DADO + 0.03, midZ);
        });
        // the floor: worn boards, inside a border of flags along the walls
        const wood0 = rep(SC.tex.wood(0x3a2418, 21), 3, 4);
        const floor = new T.Mesh(new T.PlaneGeometry(ROOM_W, BACK_Z - WALL_Z), paint({ map: wood0, color: 0x3e2d24, roughness: 0.72, envMapIntensity: 0.35 }));
        floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (BACK_Z + WALL_Z) / 2); floor.receiveShadow = true; scene.add(floor);
        const flagMat = (lx, lz) => paint({ map: rep(rough.map, lx / 1.4, lz / 1.4), bumpMap: rep(rough.bump, lx / 1.4, lz / 1.4), bumpScale: 0.6, color: 0x4a4658, roughness: 0.78, envMapIntensity: 0.35, polygonOffset: true, polygonOffsetFactor: -2 });
        const BORDER = 0.5;
        [[0, WALL_Z + BORDER / 2, ROOM_W, BORDER], [0, BACK_Z - BORDER / 2, ROOM_W, BORDER], [-HALF + BORDER / 2, midZ, BORDER, lengthZ - 2 * BORDER], [HALF - BORDER / 2, midZ, BORDER, lengthZ - 2 * BORDER]].forEach(([x, z, lx, lz]) => {
          const m = new T.Mesh(new T.PlaneGeometry(lx, lz), flagMat(lx, lz)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.002, z); m.receiveShadow = true; scene.add(m);
        });

        // ---- The far wall: a lime-washed panel for the picture, in a moulded stone frame with a gilt bead, and the Order's
        // disc in the frieze over it (nothing of it ever reaches into the picture) ----
        const lime = P.canvasTex(512, 256, (g, w, h) => {
          g.fillStyle = '#d8d0c4'; g.fillRect(0, 0, w, h);
          const r = P.rng(5151);
          for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '120,110,100' : '255,250,240') + ',' + (0.03 + r() * 0.06) + ')'; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 40, 4 + r() * 20, r() * 3, 0, Math.PI * 2); g.fill(); }
          for (let i = 0; i < 18; i++) { g.strokeStyle = 'rgba(90,80,70,' + (0.05 + r() * 0.08) + ')'; g.lineWidth = 1; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 30; y += (r() - 0.3) * 18; g.lineTo(x, y); } g.stroke(); }
        });
        const PANEL = [PW + 0.24, PH + 0.24];
        flat(new T.PlaneGeometry(PANEL[0], PANEL[1]), paint({ map: lime, color: 0x57504a, roughness: 0.95, envMapIntensity: 0.12 }), 0, PY, WALL_Z + 0.006);
        const FR = 0.13, FD = 0.07;
        [[0, PY + PANEL[1] / 2 + FR / 2, PANEL[0] + 2 * FR, FR], [0, PY - PANEL[1] / 2 - FR / 2, PANEL[0] + 2 * FR, FR], [-PANEL[0] / 2 - FR / 2, PY, FR, PANEL[1]], [PANEL[0] / 2 + FR / 2, PY, FR, PANEL[1]]].forEach(([x, y, bw, bh]) => {
          flat(new T.BoxGeometry(bw, bh, FD), trimMat, x, y, WALL_Z + FD / 2);
          flat(new T.BoxGeometry(bw + (bw > bh ? 0.1 : 0.04), bh + (bh > bw ? 0.1 : 0.04), FD * 0.5), trimDark, x, y, WALL_Z + FD * 0.25);
        });
        const giltKit = SC.tex.metal('gilt', 21), brassKit = SC.tex.metal('brass', 21), ironKit = SC.tex.metal('iron', 21);
        const bead = paint({ map: giltKit.map, color: 0xb0863a, metalness: 0.82, roughness: 0.34, emissive: 0x1a0e02, envMapIntensity: 0.85 }, 0xffe0a0, 0.35);
        [[0, PY + PANEL[1] / 2, PANEL[0], 0], [0, PY - PANEL[1] / 2, PANEL[0], 0], [-PANEL[0] / 2, PY, PANEL[1], 1], [PANEL[0] / 2, PY, PANEL[1], 1]].forEach(([x, y, l, v]) => {
          const m = flat(new T.CylinderGeometry(0.018, 0.018, l + 0.036, 10).rotateZ(v ? 0 : Math.PI / 2), bead, x, y, WALL_Z + 0.03);
          m.castShadow = false;
        });
        const medal = new T.Mesh(new T.CircleGeometry(0.15, 32), new T.MeshBasicMaterial({ map: SC.tex.eclipse(0xd8b060, 0x1a1420), color: 0x8a7a68, transparent: true }));
        medal.position.set(0, CORN + 0.11, WALL_Z + 0.085); scene.add(medal);
        const medalRim = flat(new T.TorusGeometry(0.16, 0.02, 8, 32), bead, 0, CORN + 0.11, WALL_Z + 0.085); medalRim.castShadow = false;
        // keep the walls' own draw calls few: the frame bars, the panelling and the cornice share their materials
        SC.bake(scene, { shallow: true });

        // the hole: a coin of white light in the back wall, with a brass lens set in it
        const holeGlow = glow(0xfff4dc, 1); holeGlow.scale.set(0.5, 0.5, 1); holeGlow.position.set(HOLE[0], HOLE[1], HOLE[2] - 0.16); scene.add(holeGlow);
        const brass = paint({ map: brassKit.map, color: 0xc29644, metalness: 0.84, roughness: 0.28, emissive: 0x1a0e02, envMapIntensity: 0.95 }, 0xffe0a0, 0.4);
        const lens = new T.Group(); lens.position.set(HOLE[0], HOLE[1], HOLE[2] - 0.06); scene.add(lens);
        const lensRing = solid(new T.TorusGeometry(0.11, 0.025, 14, 36), brass, 0, 0, 0, lens); lensRing.castShadow = false;
        const lensMark = solid(new T.BoxGeometry(0.02, 0.05, 0.02), brass, 0, 0.14, 0, lens); lensMark.castShadow = false;
        const lensGlass = new T.Mesh(new T.CircleGeometry(0.1, 24), new T.MeshBasicMaterial({ color: 0xfff6e0, toneMapped: false }));
        lens.add(lensGlass);
        // the dark glass beside the hole
        const gilt = paint({ map: giltKit.map, color: 0xa67c32, metalness: 0.8, roughness: 0.34, envMapIntensity: 0.85 }, 0xffe0a0, 0.3);
        const glassTex = P.canvasTex(128, 256, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, w, h);
          gr.addColorStop(0, '#1a1622'); gr.addColorStop(0.45, '#0a080e'); gr.addColorStop(0.52, '#2a2434'); gr.addColorStop(0.6, '#0a080e'); gr.addColorStop(1, '#141018');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
        });
        const darkGlass = new T.Group(); darkGlass.position.set(GLASS[0], GLASS[1], GLASS[2]); darkGlass.rotation.y = Math.PI; scene.add(darkGlass);
        solid(new T.PlaneGeometry(1.0, 2.0), new T.MeshStandardMaterial({ color: 0x6a6070, map: glassTex, roughness: 0.05, metalness: 0.38, emissive: 0xffffff, emissiveMap: glassTex, emissiveIntensity: 0.22 }), 0, 0, 0, darkGlass).castShadow = false;
        [[0, 1.05, 1.2, 0.1], [0, -1.05, 1.2, 0.1], [-0.55, 0, 0.1, 2.2], [0.55, 0, 0.1, 2.2]].forEach(([x, y, bw, bh]) => { solid(new T.BoxGeometry(bw, bh, 0.06), gilt, x, y, 0.02, darkGlass).castShadow = false; });

        // the glass in a carved gilt frame: a scrolled crest over it and a carved lathe console under it
        const crest = new T.Mesh(new T.TorusGeometry(0.3, 0.035, 8, 28, Math.PI), gilt); crest.position.set(0, 1.12, 0.03); darkGlass.add(crest);
        [-1, 1].forEach((sd) => {
          const curl = new T.Mesh(new T.TorusGeometry(0.08, 0.025, 8, 16, Math.PI * 1.4), gilt); curl.position.set(sd * 0.38, 1.12, 0.03); curl.rotation.z = sd > 0 ? -0.3 : Math.PI + 0.3; darkGlass.add(curl);
          [-1.05, 1.05].forEach((yc) => { const bs = new T.Mesh(new T.SphereGeometry(0.042, 12, 8), gilt); bs.position.set(sd * 0.55, yc, 0.06); bs.scale.set(1, 1, 0.5); darkGlass.add(bs); });
        });
        const console0 = new T.Mesh(new T.BoxGeometry(0.92, 0.075, 0.18), gilt); console0.position.set(0, -1.14, 0.07); darkGlass.add(console0);
        const corbel = new T.Mesh(new T.LatheGeometry([[0.01, -0.26], [0.045, -0.2], [0.035, -0.14], [0.085, -0.06], [0.12, 0.0], [0.001, 0.0]].map((p) => new T.Vector2(p[0], p[1])), 18), gilt);
        corbel.position.set(0, -1.18, 0.07); darkGlass.add(corbel);

        // ---- The wall of the hole: a blocked window, its two old shutters barred shut, the hole bored through a brass plate
        // between them; and to the left the door they came in by, ajar, with the lamp they left on the stair behind it ----
        const oak = paint({ map: rep(SC.tex.wood(0x4a2c1a, 31), 1, 1), color: 0x6a4a38, roughness: 0.72 }, 0xffc890, 0.08);
        const iron = paint({ map: ironKit.map, color: 0x262226, metalness: 0.76, roughness: 0.42, envMapIntensity: 0.75 }, 0x8890b0, 0.12);
        const WIN = { r: 0.66, sill: 1.62, jamb: 1.28 };
        flat(archRing(WIN.r, WIN.jamb, 0.16, 0.16), trimMat, 0, WIN.sill, BACK_Z + 0.01, Math.PI);
        flat(new T.BoxGeometry(2 * WIN.r + 0.5, 0.1, 0.26), trimMat, 0, WIN.sill - 0.05, BACK_Z - 0.12);
        const winShape = (r) => { const sh = new T.Shape(); sh.moveTo(-r, 0); sh.lineTo(-r, WIN.jamb); sh.absarc(0, WIN.jamb, r, Math.PI, 0, true); sh.lineTo(r, 0); sh.closePath(); return sh; };
        const shutterGeo = uvMetres(new T.ExtrudeGeometry(winShape(WIN.r - 0.025), { depth: 0.04, bevelEnabled: false, curveSegments: 18 }), 1.6, 0.7, true);   // (planks standing upright)
        const shutterMat = paint({ map: rep(SC.tex.wood(0x4a2c1a, 31), 1, 1), color: 0x6a4a38, emissive: 0xffffff, emissiveMap: rep(SC.tex.wood(0x4a2c1a, 31), 1, 1), emissiveIntensity: 0.05 }, 0xffc890, 0.08);
        flat(shutterGeo, shutterMat, 0, WIN.sill + 0.012, BACK_Z - 0.005, Math.PI);
        // old shutters never quite meet: a hair of daylight runs round them and down the seam between the leaves
        const leak = new T.MeshBasicMaterial({ color: 0xd8c8a8, toneMapped: false });
        flat(new T.ShapeGeometry(winShape(WIN.r), 18), leak, 0, WIN.sill, BACK_Z - 0.003, Math.PI).receiveShadow = false;
        flat(new T.PlaneGeometry(0.008, WIN.jamb + WIN.r - 0.1), leak, 0.016, WIN.sill + (WIN.jamb + WIN.r) / 2 - 0.05, BACK_Z - 0.047, Math.PI).receiveShadow = false;
        // the seam between the leaves, the iron straps and the bar across them
        flat(new T.BoxGeometry(0.02, WIN.jamb + WIN.r - 0.06, 0.02), iron, 0, WIN.sill + (WIN.jamb + WIN.r) / 2 - 0.03, BACK_Z - 0.05);
        [0.25, WIN.jamb - 0.1].forEach((y) => [-1, 1].forEach((sd) => flat(new T.BoxGeometry(0.5, 0.05, 0.02), iron, sd * 0.36, WIN.sill + y, BACK_Z - 0.05)));
        flat(new T.BoxGeometry(2 * WIN.r + 0.3, 0.08, 0.06), oak, 0, WIN.sill + 0.62, BACK_Z - 0.08);
        [-1, 1].forEach((sd) => flat(new T.BoxGeometry(0.08, 0.16, 0.1), iron, sd * (WIN.r + 0.14), WIN.sill + 0.62, BACK_Z - 0.06));
        const plate = flat(new T.CircleGeometry(0.2, 32), bead, HOLE[0], HOLE[1], BACK_Z - 0.048, Math.PI); plate.castShadow = false;
        const plateRim = flat(new T.TorusGeometry(0.2, 0.014, 6, 32), bead, HOLE[0], HOLE[1], BACK_Z - 0.05); plateRim.castShadow = false;
        // the door: an arched frame through the thickness of the wall, an oak leaf on iron hinges left a hand's breadth open
        flat(archRing(DOOR.w, DOOR.h, 0.14, 0.42), trimMat, DOOR.x, 0, BACK_Z - 0.06, 0);
        const doorShape = new T.Shape();
        doorShape.moveTo(0, 0); doorShape.lineTo(0, DOOR.h); doorShape.absarc(DOOR.w, DOOR.h, DOOR.w, Math.PI, 0, true); doorShape.lineTo(2 * DOOR.w, 0); doorShape.closePath();
        const leaf = new T.Group(); leaf.position.set(DOOR.x - DOOR.w, 0, BACK_Z + 0.05); leaf.rotation.y = 0.32; scene.add(leaf);
        const leafGeo = uvMetres(new T.ExtrudeGeometry(doorShape, { depth: 0.07, bevelEnabled: false, curveSegments: 16 }), 1.6, 0.7, true).translate(0, 0, -0.035);
        leaf.add(new T.Mesh(leafGeo, oak));
        [0.4, DOOR.h - 0.3].forEach((y) => { const strap = new T.Mesh(new T.BoxGeometry(0.85, 0.06, 0.02), iron); strap.position.set(0.44, y, -0.045); leaf.add(strap); });
        const ringH = new T.Mesh(new T.TorusGeometry(0.06, 0.012, 6, 16), iron); ringH.position.set(2 * DOOR.w - 0.16, 1.05, -0.06); leaf.add(ringH);
        leaf.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        // beyond the door: a narrow stair going up, warm with the lamp they left at its turn. Its light is in its paint (brighter
        // step by step towards the lamp), so none of it leaks through the walls into the dark room
        const stair = new T.Group(); stair.position.set(DOOR.x, 0, BACK_Z); scene.add(stair);
        const warmth = P.canvasTex(64, 256, (g, w, h) => {
          const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#120806'); gr.addColorStop(0.55, '#5a2c12'); gr.addColorStop(1, '#d88a40');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
        });
        const stepMat = paint({ color: 0x6a5c66, emissive: 0xffffff, emissiveMap: warmth, emissiveIntensity: 0.6 });
        for (let k = 0; k < 10; k++) {
          const geo = new T.BoxGeometry(1.3, 0.19, 0.3), uv = geo.attributes.uv;
          for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.12 + 0.6 * Math.pow(k / 9, 1.3));   // (each step as bright as it stands near the lamp)
          const st = new T.Mesh(geo, stepMat); st.position.set(0, 0.095 + k * 0.19, 0.45 + k * 0.28); stair.add(st);
        }
        const wellGeo = new T.BoxGeometry(1.36, 5, 3.6);
        { const uv = wellGeo.attributes.uv, ps = wellGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, clamp((ps.getZ(i) + 1.8) / 3.6 * 0.7 + (ps.getY(i) + 2.5) / 5 * 0.3, 0, 1)); }
        const well = new T.Mesh(wellGeo, paint({ color: 0x2a2028, side: T.BackSide, emissive: 0xffffff, emissiveMap: warmth, emissiveIntensity: 0.55 }));
        well.position.set(0, 2.5, 2.1); stair.add(well);
        const stairGlow = glow(0xffb060, 0.8); stairGlow.scale.set(0.9, 0.9, 1); stairGlow.position.set(0.45, 2.75, 2.6); stair.add(stairGlow);
        const flame = new T.Sprite(new T.SpriteMaterial({ map: SC.tex.flame(), color: 0xffb060, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        flame.scale.set(0.1, 0.2, 1); flame.position.set(0.5, 2.7, 2.6); stair.add(flame);
        // a sliver of that light comes through the gap and lies across the floor
        const sliver = new T.Mesh(new T.PlaneGeometry(0.34, 2.4), new T.MeshBasicMaterial({ map: P.canvasTex(32, 128, (g, w, h) => {
          const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,190,120,0.9)'); gr.addColorStop(1, 'rgba(255,170,100,0)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(w * 0.35, h); g.lineTo(w * 0.65, h); g.lineTo(w, 0); g.lineTo(0, 0); g.closePath(); g.fill();
        }), transparent: true, opacity: 0.32, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        sliver.rotation.set(-Math.PI / 2, 0, -0.32); sliver.position.set(DOOR.x + DOOR.w - 0.3, 0.006, BACK_Z - 1.15); scene.add(sliver);
        const doorLight = new T.PointLight(0xffa860, 0.3, 3, 2); doorLight.position.set(DOOR.x + 0.2, 1.1, BACK_Z - 0.35); scene.add(doorLight);

        // ---- What the cellar keeps (the Stage Tower stores its old things here): painted flats leaning on the right wall, a
        // costume trunk with a coil of rope and a stool on the left ----
        // the flats stand as the stagehands left them, face to the wall: what the room sees is their backs, unbleached canvas on
        // a timber frame with its rails and a brace
        const flatBack = (seed, brace) => P.canvasTex(128, 256, (g, w, h) => {
          const r = P.rng(seed);
          g.fillStyle = '#a89878'; g.fillRect(0, 0, w, h);
          for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '70,56,40' : '220,206,180') + ',' + (0.05 + r() * 0.08) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
          for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(60,44,30,' + (0.06 + r() * 0.08) + ')'; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 20, 14 + r() * 40, 0, 0, Math.PI * 2); g.fill(); }
          const rail = (x, y, ww, hh) => { g.fillStyle = '#5a3c26'; g.fillRect(x, y, ww, hh); g.fillStyle = 'rgba(255,220,170,0.18)'; g.fillRect(x, y, ww, 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + hh - 2, ww, 2); };
          rail(0, 0, w, 12); rail(0, h - 12, w, 12); rail(0, 0, 12, h); rail(w - 12, 0, 12, h); rail(0, h * 0.48, w, 10);
          g.save(); g.translate(w / 2, h * 0.24); g.rotate(brace ? 0.62 : -0.62); g.fillStyle = '#5a3c26'; g.fillRect(-60, -5, 120, 10); g.restore();
          [[14, 14], [w - 26, 14], [14, h - 26], [w - 26, h - 26]].forEach(([x, y]) => { g.fillStyle = '#2a2420'; g.fillRect(x, y, 12, 12); });   // (the iron corner plates)
        });
        [[3.15, 2.15, 1.3], [3.25, 2.25, 1.5], [3.35, 2.35, 1.2]].forEach(([z, hgt, wid], i) => {
          const fl = new T.Mesh(new T.BoxGeometry(0.06, hgt + 0.6, wid), paint({ map: flatBack(300 + i, i % 2), color: 0x8a8278 }, 0xffe0b0, 0.06));
          fl.position.set(HALF - 0.24 - i * 0.12, (hgt + 0.6) / 2 * Math.cos(0.12), z - i * 0.35); fl.rotation.z = -(0.12 - i * 0.02);   // (the tops lean on the wall)
          fl.castShadow = true; fl.receiveShadow = true; scene.add(fl);
        });
        const trunk = new T.Group(); trunk.position.set(-HALF + 0.5, 0, 1.0); trunk.rotation.y = Math.PI / 2 + 0.06; scene.add(trunk);
        const leather = paint({ map: rep(SC.tex.leather(0x4a1c18, 21), 2, 1), color: 0x8a5248, roughness: 0.62, envMapIntensity: 0.55 }, 0xffc0a0, 0.1);
        const tb = new T.Mesh(new T.BoxGeometry(1.1, 0.5, 0.6), leather); tb.position.y = 0.25; trunk.add(tb);
        const lid = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 1.1, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), leather); lid.position.y = 0.5; lid.scale.set(1, 0.45, 1); trunk.add(lid);
        [-0.36, 0.36].forEach((x) => { const band = new T.Mesh(new T.BoxGeometry(0.06, 0.52, 0.62), bead); band.position.set(x, 0.25, 0); trunk.add(band); const bl = new T.Mesh(new T.CylinderGeometry(0.31, 0.31, 0.06, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2), bead); bl.position.set(x, 0.5, 0); bl.scale.set(1, 0.47, 1); trunk.add(bl); });
        [-0.53, 0.53].forEach((x) => [-0.28, 0.28].forEach((z) => { const st = new T.Mesh(new T.SphereGeometry(0.025, 8, 6), bead); st.position.set(x, 0.49, z); trunk.add(st); }));
        const lock = new T.Mesh(new T.BoxGeometry(0.12, 0.14, 0.03), bead); lock.position.set(0, 0.44, 0.31); trunk.add(lock);
        const keyhole = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.035, 10), iron); keyhole.rotation.x = Math.PI / 2; keyhole.position.set(0, 0.44, 0.315); trunk.add(keyhole);
        const hemp = paint({ map: SC.tex.cloth(0x8a7650, 0x6e5c3e, 18, 4), color: 0xa08a70 }, 0xffe0b0, 0.1);
        for (let k = 0; k < 4; k++) { const coil = new T.Mesh(new T.TorusGeometry(0.2 - k * 0.012, 0.026, 8, 28), hemp); coil.rotation.x = Math.PI / 2; coil.position.set(0.22, 0.64 + k * 0.045, 0.02); trunk.add(coil); }
        trunk.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        const stool = new T.Group(); stool.position.set(-HALF + 0.75, 0, 2.3); scene.add(stool);
        const seat = new T.Mesh(new T.LatheGeometry([[0.001, 0], [0.19, 0], [0.21, 0.025], [0.195, 0.05], [0.001, 0.05]].map((p) => new T.Vector2(p[0], p[1])), 24), railMat); seat.position.y = 0.455; stool.add(seat);
        const legGeo = new T.LatheGeometry([[0.016, -0.25], [0.024, -0.14], [0.018, 0.0], [0.026, 0.12], [0.02, 0.25]].map((p) => new T.Vector2(p[0], p[1])), 12);
        for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3; const lg = new T.Mesh(legGeo, railMat); lg.position.set(Math.cos(a) * 0.13, 0.24, Math.sin(a) * 0.13); lg.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); stool.add(lg); }
        stool.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

        // ---- The light of the picture itself: what falls on the wall lights the room a little, more as the lens comes true ----
        const bounce = new T.PointLight(0xffe2c0, 0.1, 8, 2); bounce.position.set(0, PY - 0.4, WALL_Z + 2.4); scene.add(bounce);
        // the cone of light from the hole to the wall, seen in the dust: it glows where the eye looks along its sides and fades
        // where it looks straight through them, so it reads as a shaft and never as a sheet (only when the camera stands aside)
        const cone = (() => {
          // each side of the shaft is a long strip from a mouth a little wider than the hole to an edge of the picture; across
          // it the glow fades to nothing at both long edges, along it from bright at the hole to faint at the wall
          const c = [[-PW / 2, PY + PH / 2], [PW / 2, PY + PH / 2], [PW / 2, PY - PH / 2], [-PW / 2, PY - PH / 2]], m0 = 0.05 / PW;
          const pos = [], ss = [], ls = [], idx = [], A = [HOLE[0], HOLE[1], HOLE[2] - 0.08], B = WALL_Z + 0.04;
          for (let i = 0; i < 4; i++) {
            const a = c[i], b = c[(i + 1) % 4], n = pos.length / 3;
            [[a, 0], [b, 1]].forEach(([q, sv]) => {
              pos.push(A[0] + q[0] * m0, A[1] + (q[1] - PY) * m0, A[2]); ss.push(sv); ls.push(0);
              pos.push(q[0], q[1], B); ss.push(sv); ls.push(1);
            });
            idx.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
          }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
          g.setAttribute('s', new T.Float32BufferAttribute(ss, 1)); g.setAttribute('l', new T.Float32BufferAttribute(ls, 1)); g.setIndex(idx);
          const m = new T.Mesh(g, new T.ShaderMaterial({
            uniforms: { uK: { value: 0 }, uCol: { value: new T.Color(0xffe8c8) } },
            vertexShader: 'attribute float s; attribute float l; varying float vS; varying float vL; varying float vD; void main() { vS = s; vL = l; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
            fragmentShader: 'uniform float uK; uniform vec3 uCol; varying float vS; varying float vL; varying float vD; void main() { float across = pow(max(sin(3.14159 * clamp(vS, 0.0, 1.0)), 0.0), 1.6); float along = mix(1.0, 0.25, vL); float nearCam = smoothstep(0.4, 2.2, vD); gl_FragColor = vec4(uCol * uK * across * along * nearCam, 1.0); }',
            transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending
          }));
          m.frustumCulled = false; scene.add(m);
          return m;
        })();
        // fewer draws: the pieces of each prop, the frame of the glass and the irons of the shutters share their materials
        [stair, trunk, stool, leaf, darkGlass].forEach((grp) => SC.bake(grp, { shallow: true }));
        SC.bake(scene, { shallow: true });
        // dust standing in the dark (the scenery kit's air, dimmed to what so little light would show)
        const before = scene.children.length;
        const air = SC.air(scene, { dust: lowPower ? 40 : 70, sand: 1, birds: 0, seed: 21 });
        scene.children.slice(before).forEach((o) => { if (o.isPoints) { o.material.color.set(0x8a7c6a); o.material.size = 0.07; o.material.opacity = o.geometry.attributes.position.count > 1 ? 0.22 : 0; o.scale.set(HALF / 12, 1, (BACK_Z - WALL_Z) / 24); o.position.z = (BACK_Z + WALL_Z) / 2; } });

        // ---- The picture on the far wall: a soft square of light, and the city in it (seen whole only from the side) ----
        const glowCv = P.canvasTex(256, 128, (g, w, h) => {
          const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.62);
          gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(0.6, 'rgba(255,236,200,0.75)'); gr.addColorStop(1, 'rgba(255,230,190,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
        });
        const wallGlow = new T.Mesh(new T.PlaneGeometry(PW * 1.18, PH * 1.3), new T.MeshBasicMaterial({ map: glowCv, color: 0xffe8c8, transparent: true, opacity: 0.12, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        wallGlow.position.set(0, PY, WALL_Z + 0.02); scene.add(wallGlow);
        const cityTex = new T.CanvasTexture(cityCanvas());
        cityTex.encoding = T.sRGBEncoding; cityTex.center.set(0.5, 0.5); cityTex.anisotropy = 4;
        if (!(engImg.complete && engImg.naturalWidth)) {
          engImg.addEventListener('load', () => { cityCanvas(cityTex.image); cityTex.needsUpdate = true; }, { once: true });
          if (!engImg.src) engImg.src = ENGRAVING.light;
        }
        const cityPlane = new T.Mesh(new T.PlaneGeometry(PW, PH), new T.MeshBasicMaterial({ map: cityTex, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        cityPlane.position.set(0, PY, WALL_Z + 0.025); scene.add(cityPlane);

        // ---- Hermes and Aurelia, standing in the beam: their shadows fall on the city ----
        let HM = null;
        try {
          HM = P.buildHermes(T, glowTex);
          HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(HM.hermes);
        } catch (e) { HM = null; }
        let aurelia = null;
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.12 });
          aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(aurelia);
        } catch (e) { aurelia = null; }
        // the Mirror Speaker, for a moment, in the dark glass
        // she is only ever seen inside the frame of the glass: flattened against it and cut to its edges, like a reflection
        renderer.localClippingEnabled = true;
        const inGlass = [new T.Plane(new T.Vector3(1, 0, 0), -(GLASS[0] - 0.5)), new T.Plane(new T.Vector3(-1, 0, 0), GLASS[0] + 0.5),
          new T.Plane(new T.Vector3(0, 1, 0), -(GLASS[1] - 1.0)), new T.Plane(new T.Vector3(0, -1, 0), GLASS[1] + 1.0)];
        let speaker = null;
        try {
          speaker = SC.chars.oracle(paint, { robe: 0x8a8a94, trim: 0xc8c8d0, mantle: 0x6a6a76, scale: 0.86 });
          speaker.userData.lift(1);
          speaker.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0; o.material.depthWrite = false; o.material.clippingPlanes = inGlass; o.castShadow = false; } });
          speaker.scale.z *= 0.3;
          speaker.position.set(GLASS[0], GLASS[1] - 1.0, GLASS[2] - 0.1); speaker.visible = false; scene.add(speaker);
        } catch (e) { speaker = null; }
        const ghostLight = new T.PointLight(0xd8d8ff, 0, 3, 1.8); ghostLight.position.set(GLASS[0], 2.0, GLASS[2] - 1.2); scene.add(ghostLight);
        const signLine = new T.Mesh(new T.BoxGeometry(0.9, 0.02, 0.02), new T.MeshBasicMaterial({ color: 0xe9d5ff, transparent: true, opacity: 0, toneMapped: false }));
        signLine.position.set(GLASS[0], 2.15, GLASS[2] - 0.14); scene.add(signLine);

        let fx = null, motes = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HM, {
              look: { bloom: 0.85, threshold: 0.78, knee: 0.2, vignette: 0.6, grain: 0.045, ca: 0.12, sat: 0.96, contrast: 1.08, gain: [1.02, 1.0, 0.98], shade: 0.36, shadeColor: [0.36, 0.34, 0.5] },
              sandColor: 0x6a5a50, printsOn: false, scale: 1, wind: [0, 0, 0], ambient: null, sparkColor: 0xffe0a0
            });
            motes = window.EclipseFX.particles(scene, { max: lowPower ? 160 : 320, additive: true, wind: [0.01, 0, 0] });
          }
        } catch (e) { fx = null; }

        return { T, renderer, scene, camera, lowPower, beam, holeGlow, lens, wallGlow, cityPlane, cityTex, darkGlass, speaker, ghostLight, signLine, cone, air, bounce, stairGlow, flame, doorLight,
          H: HM, hermes: HM && HM.hermes, aurelia, fx, motes, moteAcc: 0, hMove: null, aMove: null, spot: null, sharpK: 0, sunK: 0, coneK: 0,
          cam: { dist: 1, tDist: 1, p: null, l: null } };
      }

      // ---- Keeping the scene in step with the game ----
      function shortTurn(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
      function moveTo(obj, x, z, dur, yaw) {
        if (dur <= 0 || reduced()) { obj.position.x = x; obj.position.z = z; if (yaw != null) obj.rotation.y = yaw; return null; }
        return { fx: obj.position.x, fz: obj.position.z, tx: x, tz: z, t: 0, dur, ry0: obj.rotation.y, ry1: yaw == null ? obj.rotation.y : yaw };
      }
      function stepMv(obj, mv, dt) {
        if (!mv) return null;
        mv.t += dt;
        const u = Math.min(1, mv.t / mv.dur), e = ease(u);
        obj.position.x = mv.fx + (mv.tx - mv.fx) * e;
        obj.position.z = mv.fz + (mv.tz - mv.fz) * e;
        obj.rotation.y = mv.ry0 + shortTurn(mv.ry0, mv.ry1) * Math.min(1, mv.t / Math.min(0.3, mv.dur));
        return u >= 1 ? null : mv;
      }
      const endE = (now) => (view.foundT && !reduced() ? ((now || performance.now()) - view.foundT) / 1000 : -1);
      // while Aurelia's hand is on the wall the city is drawn in the 3D scene, so she stands in front of it and it trembles under her fingers
      const handMoment = (now) => { const e = endE(now); return e >= 0.3 && e < 3.6; };
      // where the two of them stand: in the beam, a few steps from the wall; after the find, Aurelia's hand on the wall
      function spots(now) {
        const e = endE(now);
        if (e >= 0 && e < 3.6) {
          const h = placeAt(CITY.target);
          return { h: [-2.6, WALL_Z + 1.7], a: [clamp(h[0], -2.2, 2.2) + 0.35, WALL_Z + 0.75] };
        }
        // one on each side of the picture, close to the wall: two silhouettes and two shadows framing the city
        return { h: [-2.95, WALL_Z + 1.15], a: [2.95, WALL_Z + 1.35] };
      }
      function steer(snap, now) {
        if (!G) return;
        const s = spots(now);
        const key = s.h.join() + '|' + s.a.join();
        if (!snap && G.spot === key) return;
        G.spot = key;
        const go = (obj, [x, z]) => {
          if (!obj) return null;
          if (snap) { obj.position.set(x, 0.02, z); obj.rotation.y = faceYaw(-x * 0.5, WALL_Z - z); return null; }
          const d = Math.hypot(x - obj.position.x, z - obj.position.z);
          return moveTo(obj, x, z, Math.min(4, d / 1.4), faceYaw(x - obj.position.x, z - obj.position.z));
        };
        G.hMove = go(G.hermes, s.h);
        G.aMove = go(G.aurelia, s.a);
      }
      function syncWorld() {
        if (!G) return;
        steer(view.snapNext);
        view.snapNext = false;
      }

      // ---- The camera: straight at the wall while she plays (the picture stays square), turned to the dark glass at the end ----
      function cameraPhase(now) {
        const e = endE(now);
        if (isDone() && e > 3.6 && e < 13) return 'end';
        return 'wall';
      }
      function shotFor(ph) {
        if (ph === 'end') return { p: [0.2, 1.85, 1.2], l: [GLASS[0], 1.85, GLASS[2]] };
        // from the back of the room, beside the hole: the lens (fitWallFov) is chosen so the picture fills most of the stage
        // (and a little low: the picture hangs in the upper half of the stage, and the floor under it has room for the lens)
        const y = PY - PH * 0.08 - 0.08 * 2 * WALL_D * Math.tan(fitWallFov() * Math.PI / 360);
        return { p: [0, y, WALL_Z + WALL_D], l: [0, y, WALL_Z] };
      }
      const WALL_D = BACK_Z - 0.7 - WALL_Z;
      function fitWallFov() {
        const asp = G.camera.aspect || 1.6;
        const tv = Math.max((PH * 1.7) / 2 / WALL_D, PW / 0.64 / 2 / (WALL_D * asp));
        return Math.min(75, Math.atan(tv) * 360 / Math.PI);
      }
      function placeCamera(dt, now, snap) {
        const cam = G.camera, c = G.cam;
        const fov = (cine && cine.active) || cameraPhase(now) !== 'wall' ? 50 : fitWallFov();
        if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = snap || !c.p || (cine && cine.active) ? fov : cam.fov + (fov - cam.fov) * (1 - Math.exp(-dt * 2.2)); cam.updateProjectionMatrix(); }
        let p, l;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else {
          const ph = cameraPhase(now);
          if (ph !== view.phase) { view.phase = ph; }
          c.dist += (c.tDist - c.dist) * Math.min(1, dt * 4);
          const s = shotFor(ph);
          p = s.p.slice(); l = s.l.slice();
          if (ph === 'wall') { p[2] = WALL_Z + (p[2] - WALL_Z) * c.dist; if (!reduced()) { const t = now / 1000; p[0] += Math.sin(t * 0.21) * 0.04; l[0] = p[0]; p[1] += Math.sin(t * 0.17) * 0.02; l[1] = p[1]; } }
        }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else {
          const k = 1 - Math.exp(-dt * 2.2);
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
        }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
      }
      // the drawing she points at lies exactly over the picture on the wall
      function placePicture() {
        if (!el.picture) return;
        const show = !!G && !(cine && cine.active) && view.phase === 'wall' && !handMoment() && G.cam.p && Math.abs(G.cam.p[0] - G.cam.l[0]) < 0.2 && Math.abs(G.cam.p[1] - G.cam.l[1]) < 0.2;
        if (!G) return;
        el.picture.classList.toggle('is-away', !show);
        // the 3D city stands in whenever the drawing is away (also while the camera glides back to the wall: never a blank wall)
        G.cityPlane.material.opacity = show ? 0 : 0.55 + 0.3 * G.sharpK;
        if (!show) { lensShow(false); return; }
        G.camera.updateMatrixWorld();
        const T = G.T, a = new T.Vector3(-PW / 2, PY + PH / 2, WALL_Z + 0.03).project(G.camera), b = new T.Vector3(PW / 2, PY - PH / 2, WALL_Z + 0.03).project(G.camera);
        const w = el.stage.clientWidth, h = el.stage.clientHeight;
        const x0 = (a.x + 1) / 2 * w, y0 = (1 - a.y) / 2 * h, x1 = (b.x + 1) / 2 * w, y1 = (1 - b.y) / 2 * h;
        placeLens(x0, y0, x1 - x0, y1 - y0, w, h);
        lensShow(true);
        const key = [x0, y0, x1 - x0, y1 - y0].map((v) => v.toFixed(1)).join(',');
        if (key === view.rect) return;
        view.rect = key;
        Object.assign(el.picture.style, { left: x0.toFixed(1) + 'px', top: y0.toFixed(1) + 'px', width: (x1 - x0).toFixed(1) + 'px', height: (y1 - y0).toFixed(1) + 'px' });
        placeZoomButton();
      }
      function openingShots() {
        return [
          { from: { p: [-1.2, 2.2, 1.0], l: [0, 2.6, BACK_Z] }, to: { p: [-0.5, 2.4, 2.4], l: [0, 2.6, BACK_Z] }, dur: 5.5, kicker: 'STATION 21', title: 'THE CAMERA OBSCURA', line: 'Under Tower III, a room with no windows, as black as a cupboard. In one wall, a hole no bigger than a coin.' },
          { from: { p: [0.6, 2.7, 4.0], l: [0, 2.4, -1] }, to: { p: [0.2, 2.5, 2.2], l: [0, 2.5, WALL_Z] }, dur: 5.5, line: 'Through that hole the light of the whole city falls across the dark, all the way to the far wall.' },
          { from: { p: [2.6, 1.6, 0.6], l: [-0.5, 2.5, WALL_Z] }, to: { p: [1.4, 2.0, 1.6], l: [0, 2.5, WALL_Z] }, dur: 5.5, line: 'And there, hanging in the dark, is the city of the third tower. Upside down.' }
        ];
      }
      function bindPointer() {
        const c = el.stage;
        if (!c || c.__cameraWheel) return;
        c.__cameraWheel = true;
        c.addEventListener('wheel', (e) => { if (!G || (el.howto && el.howto.contains(e.target))) return; e.preventDefault(); G.cam.tDist = clamp(G.cam.tDist * Math.exp(e.deltaY * 0.001), 0.7, 1); }, { passive: false });
      }

      // ---- The frame ----
      function drawFrame(now, dt) {
        if (!G) return;
        const t = now / 1000, rm = reduced(), done = isDone();
        const dev = deviation();
        // the lens: it turns with the ring; the sharper the picture, the brighter the wall
        G.lens.rotation.z = -angle * Math.PI / 180;
        const want = done ? 1 : Math.pow(1 - Math.min(1, dev / 180), 2.2) * (sharp() ? 1 : 0.85);
        G.sharpK += (want - G.sharpK) * Math.min(1, dt * 5);
        const flash = view.sharpT && !rm ? Math.max(0, 1 - (now - view.sharpT) / 900) : 0;
        // the signal mirror at the shutters: more sun through the hole for good, and a flare as it is first tilted
        G.sunK += ((sunlit() ? 1 : 0) - G.sunK) * Math.min(1, dt * 1.5);
        const sunFlash = view.sunT && !rm ? Math.max(0, 1 - (now - view.sunT) / 1600) : 0;
        // a cloud over the sun, or a narrow aperture, and the whole room dims with the wall
        G.lightK = (G.lightK == null ? 1 : G.lightK) + ((done || act() >= 3 ? 1 : Math.min(1, brightness())) - (G.lightK == null ? 1 : G.lightK)) * Math.min(1, dt * 2);
        G.beam.intensity = (0.3 + 0.45 * G.sharpK + 0.5 * flash + 0.3 * G.sunK + 0.6 * sunFlash) * (0.55 + 0.45 * G.lightK);
        G.wallGlow.material.opacity = 0.08 + 0.16 * G.sharpK + 0.18 * flash + 0.07 * G.sunK + 0.2 * sunFlash;
        G.holeGlow.material.opacity = 0.9 + (rm ? 0 : 0.1 * Math.sin(t * 3));
        const holeK = 0.5 * (1 + 0.3 * G.sunK + 0.7 * sunFlash);
        G.holeGlow.scale.set(holeK, holeK, 1);
        // the room answers the picture: the light it throws back, and the cone in the dust (only when the camera stands aside from it)
        G.bounce.intensity = 0.05 + 0.2 * G.sharpK + 0.15 * flash + 0.08 * G.sunK + 0.15 * sunFlash;
        // (and it fades where the camera grazes one of its sides, which would show as a sheet and not as light)
        const cp = G.camera.position, u = clamp((HOLE[2] - cp.z) / (HOLE[2] - WALL_Z), 0.02, 1);
        const d = Math.max(Math.abs(cp.x - HOLE[0]) / (PW / 2 * u), Math.abs(cp.y - (HOLE[1] + (PY - HOLE[1]) * u)) / (PH / 2 * u));
        const graze = ease(clamp((d - 0.75) / 0.2, 0, 1)) * (1 - ease(clamp((d - 1.05) / 0.3, 0, 1)));
        const aside = ((cine && cine.active) || view.phase !== 'wall') ? 1 - graze : 0;
        G.coneK += (aside - G.coneK) * Math.min(1, dt * 3);
        G.cone.material.uniforms.uK.value = G.coneK * (0.08 + 0.1 * G.sharpK);
        // the lamp left on the stair breathes
        const lamp = rm ? 1 : 0.88 + 0.08 * Math.sin(t * 7.3) + 0.05 * Math.sin(t * 17.1 + 1);
        G.doorLight.intensity = 0.3 * lamp; G.stairGlow.material.opacity = 0.7 * lamp;
        G.flame.scale.set(0.1, 0.2 * (rm ? 1 : 0.9 + 0.12 * Math.sin(t * 9)), 1);
        G.air.update(t, dt, rm);
        // the 3D city follows the ring too (it is seen whole when the camera is not square to the wall)
        G.cityTex.rotation = -angle * Math.PI / 180;
        const quake = !rm && endE(now) >= 1.6 ? Math.max(0, 1 - (endE(now) - 1.6) / 1.4) : 0;
        G.cityPlane.position.x = quake * 0.035 * Math.sin(t * 47);
        G.cityPlane.position.y = PY + quake * 0.025 * Math.sin(t * 61 + 1);
        // the two of them in the beam
        steer(false, now);
        if (G.hermes) {
          if (G.hMove) G.hMove = stepMv(G.hermes, G.hMove, dt);
          else G.hermes.rotation.y += shortTurn(G.hermes.rotation.y, view.phase === 'end' ? faceYaw(GLASS[0] - G.hermes.position.x, GLASS[2] - G.hermes.position.z) : 0.12) * Math.min(1, dt * 3);
          G.hermes.position.y = 0.02;
        }
        if (G.aurelia) {
          if (G.aMove) G.aMove = stepMv(G.aurelia, G.aMove, dt);
          else G.aurelia.rotation.y += shortTurn(G.aurelia.rotation.y, view.phase === 'end' ? faceYaw(GLASS[0] - G.aurelia.position.x, GLASS[2] - G.aurelia.position.z) : -0.1) * Math.min(1, dt * 3);
          G.aurelia.position.y = 0.02;
          if (G.aurelia.userData.update) G.aurelia.userData.update(t);
        }
        // the end: the Mirror Speaker in the dark glass, tilting her head, and the line she draws
        const e = endE(now);
        const ghost = e > 0 ? Math.max(0, Math.min(1, (e - 5) / 1.2, (12.5 - e) / 1.5)) : 0;
        if (G.speaker) {
          G.speaker.visible = ghost > 0.01;
          if (G.speaker.visible) {
            G.speaker.traverse((o) => { if (o.isMesh) o.material.opacity = 0.42 * ghost; });
            G.speaker.rotation.z = Math.sin(clamp((e - 5.5) / 1.5, 0, 1) * Math.PI) * 0.06;
            if (G.speaker.userData.update) G.speaker.userData.update(t);
          }
        }
        G.ghostLight.intensity = 0.9 * ghost;
        const line = e > 0 ? clamp((e - 7) / 1.3, 0, 1) : 0;
        G.signLine.scale.x = Math.max(0.001, ease(line));
        G.signLine.material.opacity = 0.9 * line * Math.max(0, Math.min(1, (13 - e) / 1.5));
        // dust turning slowly in the beam
        if (G.motes && !rm) {
          G.moteAcc += dt * (G.lowPower ? 8 : 16);
          const n = Math.floor(G.moteAcc); G.moteAcc -= n;
          for (let i = 0; i < n; i++) {
            const u = 0.42 + Math.random() * 0.55, tx = (Math.random() - 0.5) * PW, ty = PY + (Math.random() - 0.5) * PH;
            G.motes.emit({ x: HOLE[0] + (tx - HOLE[0]) * u, y: HOLE[1] + (ty - HOLE[1]) * u, z: HOLE[2] + (WALL_Z - HOLE[2]) * u }, 1, { color: 0xfff0d8, size: [0.012, 0.03], speed: [0, 0.03], up: [-0.02, 0.03], gravity: 0, drag: 0.2, life: [3, 6], alpha: 0.35 + 0.3 * G.sharpK, fadeIn: 0.5, spread: 0.05 });
          }
        }
        if (G.fx) G.fx.frame(dt, G.camera);
        if (G.motes) G.motes.update(dt, G.camera, G.renderer);
        placeCamera(dt, now, false);
        placePicture();
        if (G.fx) G.fx.render(G.scene, G.camera, dt); else G.renderer.render(G.scene, G.camera);
        if (G.adapt) G.adapt(dt); else if (P.fitSpeed) G.adapt = P.fitSpeed(G.renderer);
      }
      function frame(t) {
        if (!G || modal.style.display === 'none') return;
        const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0.016;   // real time down to 10 fps (springs below are substepped)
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
        view.rect = '';
      }

      // ---- The moments the scene acts out ----
      const react = (kind) => { if (G && G.fx && G.fx.gait) G.fx.gait.react(kind); };
      const aureliaDoes = (kind) => { if (G && G.aurelia && G.aurelia.userData.react) G.aurelia.userData.react(kind); };
      function sceneSharp(on) {
        if (!on || !G) return;
        view.sharpT = performance.now();
        react('wonder');
        if (!isDone()) subtitle('The city stands up on the wall, sharp to the last roof tile. Hermes holds his breath, as if it might fall over again.', 4.5, 'act');
      }
      function scenePick(id, kind) {
        if (!G) return;
        view.pickT = performance.now();
        const at = Array.isArray(id) ? wallPoint(id[0], id[1]) : placeAt(id);
        if (kind === 'blur') { react('worry'); return; }
        if (kind === 'change') {
          aureliaDoes('nod');
          if (G.fx) G.fx.sparks.emit({ x: at[0], y: at[1], z: at[2] + 0.05 }, 10, { color: 0xfff0c0, size: [0.015, 0.03], speed: [0.1, 0.4], up: [0.1, 0.3], life: [0.4, 0.9], alpha: 0.9, gravity: -0.4, spread: 0.3 });
        } else {
          aureliaDoes('shake');
          react('worry');
        }
      }
      function sceneFound() {
        // the room's own scene waits while the picture glides to the smoking chimney (finale); everything after is put back by it
        const lead = reduced() ? 0 : FINALE_MS, open = () => modal.style.display !== 'none';
        view.foundT = performance.now() + lead;
        react('wonder');
        view.endTimers.forEach(clearTimeout);
        view.endTimers = [
          setTimeout(() => {
            if (!G || !open()) return;
            aureliaDoes('offer');
            const at = placeAt(CITY.target);
            if (G.fx) { G.fx.triumph({ x: at[0], y: at[1], z: at[2] + 0.1 }, 0.6); G.fx.shake.add(0.02); }
          }, reduced() ? 0 : lead + 1600),
          setTimeout(() => {
            if (!open()) return;
            subtitle('Aurelia crosses the beam and lays her hand flat on the wall, over the narrow house. The whole picture trembles under her fingers.', 4.2, 'act');
            if (el.svg) el.svg.classList.remove('is-finale');
            viewTo(VB0, true);   // the picture is out of sight now; it comes back as the whole city
          }, lead),
          setTimeout(() => { if (open()) subtitle('Cold yesterday, smoking today. Under the house, the raiders\' fire is still warm, and on the hearth lies Fragment II.', 5, 'act'); }, reduced() ? 4500 : lead + 4600),
          setTimeout(() => { if (open()) subtitle('In the dark glass behind them, a woman in a grey gown tilts her head, and draws her straight line in the air.', 5.5, 'act'); }, reduced() ? 9500 : lead + 9600)
        ];
      }

      // ---- Open / close ----
      const pause = () => (window.EclipseStagePause ? window.EclipseStagePause.remaining(NODE) : 0);
      const sealFace = () => (window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(NODE) : '');
      const stageBefore = () => (window.EclipseStagePause && window.EclipseStagePause.before ? window.EclipseStagePause.before(NODE) : null);
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get('order_masks_gate_completed') === 'true' && !stageBefore() && !pause() && !sealFace();
      }
      // ---- How to play ----
      function showHowto(page) {
        if (!el.howto) return;
        if (gs.id != null && gs.release) { gs.release({ pointerId: gs.id }); stopCoast(); }   // the page covers the room: the lens is let go, not turned behind it
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const count = $('camera3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of ' + HOWTO_PAGES;
        const dots = $('camera3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-camera-howto-next'); if (next) next.textContent = howtoPage === HOWTO_PAGES - 1 ? 'Begin' : 'Next →';
      }
      const HOWTO_PAGES = el.howto ? el.howto.querySelectorAll('.chasm3d-howto-page').length : 5;
      const focusTarget = () => (isDone() ? el.done : act() >= 3 ? (el.hearths && el.hearths.querySelector('button')) : act() === 2 ? (deck.aimBtns[aim] || focusUi.el) : el.ring);
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
        teach();
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-camera-howto-back'), hn = $('btn-camera-howto-next'), hs = $('btn-camera-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= HOWTO_PAGES - 1) hideHowto(); else showHowto(howtoPage + 1); });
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
      function openCameraModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(NODE) : '';
          if (get('order_masks_gate_completed') !== 'true') toast('✦ THE DOOR IS SHUT ✦ The Camera Obscura opens after the Gate of a Thousand Masks (Station 20).');
          else if (wait) toast('The candles of Tower III are still burning down. The Camera Obscura opens in ' + wait + '.');
          else toast('The door of the Camera Obscura opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(NODE) : 'the page “The Camera Obscura”') + ': scan it with your camera.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        ensurePursuit();
        drawCity();
        unzoom(true); drawMarks();
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        if (!G && el.stage3d) G = buildWorld();
        bindPointer();
        if (G && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => { if (sh.line) subtitle(sh.line, sh.dur - 0.4); if (i === 0) cue('whoosh', { dur: 1.8 }); }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !G);
        if (G && 'ResizeObserver' in window && !el.stage.__cameraFit) { el.stage.__cameraFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        sunAsked = false; clearTimeout(sunAskT);   // a new visit: Hermes may offer the mirror once more
        view.snapNext = true; view.sharpT = 0; view.sunT = 0; view.pickT = 0; view.foundT = 0; view.phase = ''; view.rect = '';
        stopCoast(); gs.id = null; gs.openT = performance.now(); gs.box = null; gs.shown = true; lensShow(false);
        if (gs.el) gs.el.classList.remove('is-grabbed', 'is-ghost', 'is-teach');
        if (gs.tip) gs.tip.classList.remove('is-on');
        if (G) { G.cam.p = null; G.spot = null; G.hMove = null; G.aMove = null; G.sharpK = isDone() ? 1 : 0; G.sunK = sunlit() ? 1 : 0; }
        if (el.picture) el.picture.classList.remove('is-tremble');
        if (el.fade) el.fade.classList.remove('is-on');
        if (el.speaker && window.EclipseMirrorSpeaker) window.EclipseMirrorSpeaker.render(NODE, el.speaker);
        // the camera as she left it: the act, the zones set (the aim, the focus and the aperture start afresh each visit)
        const a0 = act();
        aim = 'sky'; ap = 1; caseSel.hearth = null; caseSel.clues = [];
        focus = a0 >= 2 ? ZONES[aim].focus : 50;
        revealed = a0 >= 2 || isDone() || zonesSet().length > 0;
        viewKey = ''; bandY = null; clearTimeout(zoneT); zoneT = 0;
        startCity();
        const hasHood = found().indexOf('hooded') >= 0;
        city.hoodEnter = null;
        city.hoodT0 = a0 === 2 && !hasHood ? cityTime() + HOOD.firstVisit : Infinity;
        city.lampT0 = a0 === 2 && hasHood ? cityTime() + 0.5 : Infinity;
        if (isDone()) { applyVictory(); setAngle(0); say("We rest tonight in the cellar of the narrow house, Silvia, by the hearth where the raiders left Fragment II. Nobody can say the dark room let us down: it showed us the smoke, and the smoke told the truth."); }
        else if (a0 === 3) {
          setAngle(0);
          say('Three chimneys smoke today, Silvia: the market lodge, the house with the shutters, and the narrow house by the market. Read “The Three Hearths” on your page again. Then choose the fire, and give me two things you saw that point to it alone.');
        } else if (a0 === 2) {
          setAngle(0);
          say('The camera is still set, Silvia, upright on the wall. Aim, focus, compare with the page “The Camera Obscura”: ' + found().length + ' of ' + TOTAL + ' changes found so far. Some are small and want full sun; some come and go.');
        } else {
          setAngle(START_DEG);
          say("Silvia, the Mirror Speaker's reflection led us down a stair and into a room with no windows. It is as black as the inside of a cupboard, and in one wall there is a hole no bigger than a coin. On the opposite wall, hanging in the dark, is the whole city of the third tower, upside down: roofs where the ground should be, smoke falling toward the sky. Aurelia says this is a camera obscura. Open the page “The Camera Obscura”, please. She says it shows the city as it was yesterday.");
        }
        render();
        syncWorld();
        seatCheck(false);
        flatLens();
        const finishOpen = () => {
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          teach();
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (G) raf = requestAnimationFrame(frame);
        if (G && cine && !reduced() && !isDone() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          cine.start(openingShots(), finishOpen);
        } else finishOpen();
      }
      function closeCameraModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        stopCoast(); clearTimeout(gs.ghostT);
        stopCity(); clearTimeout(zoneT); zoneT = 0; focusUi.drag = null;
        clearTimeout(sunAskT);
        if (sunTray && window.RelicUse && window.RelicUse.isOpen()) window.RelicUse.close();
        unzoom(true);
        if (el.svg) el.svg.classList.remove('is-finale');
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearTimeout(rewardTimer);
        if (window.EclipseS21Pursuit) { window.EclipseS21Pursuit.hideBridge(); window.EclipseS21Pursuit.close(); }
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
      // Path III on the Quest Map, with Fragment II flashing into its place
      function showMirror() {
        if (document.documentElement.dataset.mapPath !== 'stage' && typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
        else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
        const wrap = document.getElementById('stage-map-canvas-wrap');
        if (wrap && wrap.offsetParent) setTimeout(() => wrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
      }
      window.openCameraObscuraModal = openCameraModal;
      window.closeCameraObscuraModal = closeCameraModal;
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.STAGE_OPENERS[NODE] = openCameraModal;
      if (el.close) el.close.addEventListener('click', closeCameraModal);
      if (el.done) el.done.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeCameraModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        closeCameraModal();
      }, true);

      // ---- The card of the room on the Quest Map ----
      window.STAGE_CARDS = window.STAGE_CARDS || {};
      window.STAGE_CARDS[NODE] = () => {
        const thumb = './assets/thumbnails/camera_obscura_preview.webp';
        if (isDone()) {
          return {
            badge: 'STATION 21 // FRAGMENT II',
            status: 'THE HIDEOUT FOUND ✓',
            statusClass: 'status-done-badge',
            phase: 'done',
            title: 'The Camera Obscura',
            thumb,
            lore: 'Silvia studied the inverted skyline in the dark room and traced the raiders’ hideout among the rooftops, recovering the second glass shard.',
            rewardsTitle: 'REWARDS EARNED',
            rewards: [
              { icon: '🪞', label: 'Fragment II', desc: 'Second piece of the mirror' },
              { icon: '🏠', label: 'The Narrow House', desc: 'Raiders’ hideout located' }
            ],
            btnText: 'Revisit the dark room ➔',
            action: openCameraModal,
            hideReturnBtn: true
          };
        }
        return {
          badge: 'STATION 21 // STAGE PATH',
          status: 'THE DARK ROOM IS OPEN ✦',
          statusClass: 'status-live-badge',
          phase: 'open',
          title: 'The Camera Obscura',
          thumb,
          lore: 'Inside a lightless wooden chamber, a narrow brass aperture projects the twilight rooftops of the city across the wall. Step inside and look closely at the dark.',
          rewards: [],
          btnText: '✦ ENTER THE DARK ROOM ➔',
          action: openCameraModal,
          hideReturnBtn: true
        };
      };

      // For the smoke tests: the picture's angle, the places, and a way to point without the mouse; and the three acts
      window.__camera = {
        angle: () => angle, sharp, setAngle, pick, found, fails, target: CITY.target,
        act, total: TOTAL, order: CHANGE_ORDER.slice(), zones: zonesSet, clear, inFocus,
        aim: () => aim, setAim: (z) => setAim(z, true), focus: () => focus, setFocus, focusFor: (z) => ZONES[z || aim].focus,
        aperture: () => APERTURE[ap].name, setAperture: (i) => setAperture(i, true),
        light: () => ({ t: +cityTime().toFixed(2), sun: sunAt(cityTime()), b: +brightness().toFixed(3), lamp: lampWindow(cityTime()), hooded: hoodedAt(cityTime()) }),
        // the city clock: freeze it at t seconds (null lets it run again); the windows of the lamp and of the hooded figure
        freeze: (t) => { city.frozen = t == null ? null : +t; city.b = -1; drawCityLife(); return cityTime(); },
        sunnyAt: (t) => { for (let k = 0; k < 400; k++) { const u = (t || 0) + k * 0.25; if (sunAt(u) >= 1) return u; } return 0; },
        lampAt: () => Number.isFinite(city.lampT0) ? city.lampT0 + 0.5 : cityTime() + 1, hoodedAt: () => city.hoodT0 + 2, hoodT0: () => city.hoodT0, lampT0: () => city.lampT0,
        // where a change is (engraving units), its zone and kind; point there (engraving units) or find it on the screen
        changes: () => CHANGE_ORDER.map((c) => ({ id: c, zone: CHANGES[c].zone, kind: CHANGES[c].kind, mark: CHANGE_ART[c].mark.slice(), at: changeAt(c, cityTime()) })),
        zoneOf: (c) => CHANGES[c].zone,
        point: (x, y) => pointAt(x, y), screenAt: (x, y) => engToScreen(x, y), engAt: (x, y) => screenToEng(x, y),
        solveSetup: () => { setAngle(0); revealControls(false); ZONE_ORDER.forEach((z) => { if (zonesSet().indexOf(z) < 0) set(KEYS.zones, JSON.stringify(zonesSet().concat([z]))); }); enterAct(2); return act(); },
        findAll: () => { CHANGE_ORDER.forEach(remember); enterAct(3); return act(); },
        hearth: chooseHearth, clue: chooseClue, accuse, caseState: () => ({ hearth: caseSel.hearth, clues: caseSel.clues.slice() }),
        hints: () => ({ city: cityHints.level(), case: caseHints.level() }),
        sun: () => ({ key: get(KEYS.sun), sunlit: sunlit(), sharpDeg: sharpDeg(), sunK: G ? +G.sunK.toFixed(2) : null, beam: G ? +G.beam.intensity.toFixed(2) : null, filter: el.svg ? el.svg.style.filter : '' }),
        places: () => CITY.places.map((p) => ({ id: p.id, change: p.change, box: p.box })),
        gfx: () => G,
        camShots: () => ({ open: openingShots(), close: [], phases: { wall: shotFor('wall'), end: shotFor('end') } }),
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        pursuitBridgeOpen: () => !!(window.EclipseS21Pursuit && window.EclipseS21Pursuit.bridgeOpen && window.EclipseS21Pursuit.bridgeOpen()),
        skipPursuitBridge: () => { if (window.EclipseS21Pursuit) window.EclipseS21Pursuit.hideBridge(); showReward(); },
        world: () => {
          if (!G) return { gl: false };
          const r = el.picture ? el.picture.getBoundingClientRect() : null;
          return {
            gl: true, phase: view.phase, sharpK: +G.sharpK.toFixed(2), beam: +G.beam.intensity.toFixed(2), lens: +G.lens.rotation.z.toFixed(2),
            picture: !!(el.picture && !el.picture.classList.contains('is-away')), rect: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null,
            hermes: G.hermes ? [+G.hermes.position.x.toFixed(2), +G.hermes.position.z.toFixed(2)] : null,
            aurelia: G.aurelia ? [+G.aurelia.position.x.toFixed(2), +G.aurelia.position.z.toFixed(2)] : null,
            ghost: !!(G.speaker && G.speaker.visible), post: !!(G.fx && G.fx.post)
          };
        },
        // where the picture of the wall lies on the screen, from the 3D wall itself (to check the drawing sits on it)
        wallRect: () => {
          if (!G) return null;
          G.camera.updateMatrixWorld();
          const a = new G.T.Vector3(-PW / 2, PY + PH / 2, WALL_Z + 0.03).project(G.camera), b = new G.T.Vector3(PW / 2, PY - PH / 2, WALL_Z + 0.03).project(G.camera);
          const r = el.stage.getBoundingClientRect();
          return [Math.round(r.left + (a.x + 1) / 2 * r.width), Math.round(r.top + (1 - a.y) / 2 * r.height), Math.round((b.x - a.x) / 2 * r.width), Math.round((a.y - b.y) / 2 * r.height)];
        },
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        // the lens in the scene: where it is on the screen, and what her hand is doing to it
        lens: () => {
          const r = gs.el ? gs.el.getBoundingClientRect() : null;
          return {
            rect: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null,
            shown: !!gs.shown, held: gs.id != null, coasting: !!gs.raf, vel: +gs.vel.toFixed(1), seat: gs.seat < 0 ? null : DETENTS[gs.seat],
            seen: get(GESTURE_KEY) === 'true', teaching: !!(gs.el && gs.el.classList.contains('is-teach')), ghost: !!(gs.el && gs.el.classList.contains('is-ghost')), slides: gs.slides
          };
        },
        settle: () => { view.sharpT = 0; view.foundT = 0; view.snapNext = true; syncWorld(); }
      };
    })();
