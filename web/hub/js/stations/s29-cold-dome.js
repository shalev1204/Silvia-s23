    // =========================================================================
    // STATION 29 · THE COLD DOME (Tower I, the return · node 49)
    // The round observatory room at night, taken and left by the Ashes: seven brass mirrors on tripods turned to the wall
    // (the glass of Mirror III broken), three iron braziers still smoking, a ladder thrown down, the great telescope on
    // its pier, and in the south-east wall the chart shelf behind a short brass tube with a burning-glass.
    // Three acts (the longer room of 8-12-2026, scratch/verifications/longer_games/s29/DESIGN.md):
    // I · Silvia pushes the heavy dome round (a circular drag on the dome itself) until its slit faces north. Snow blows in at
    // the west door in squalls: through the snow no star shows, and the wind shoves the dome off whenever her hand leaves it.
    // In a clear spell, held over the north, Polaris stands in the slit and one thread of her light falls on Mirror I.
    // II (the room's own gesture): she turns each mirror with her hand, and the beam moves as she turns it. A mirror
    // gives back twice what it is turned; no stand catches the beam for her (a pull of one degree at most). The light chains
    // through every mirror it reaches; smoke, stone and iron stop it; in the broken glass of Mirror III it dies. When her light
    // first reaches Mirror VII, a gust bangs the west door and the observing ladder rolls on its wheels across the floor, between
    // Mirror IV and Mirror VII: she carries the light round it, by II or by VI.
    // III · The burning-glass looks at Mirror V only. Light kept in it for fifteen seconds heats the lock, while frost creeps back
    // over the glasses of the thread and puffs of brazier smoke drift across it; without light the ring cools slowly, never
    // below the last quarter it reached. Then the shelf opens on the chart case.
    // The room is the plan of the printed page “The Cold Dome”: the same paces, the same sight lines
    // (scratch/verifications/tower_build/tower_data.json → dome; design_data.py computes them with the rule used here).
    // Reward: the glyph A and the chart case. No Ledger line, no piece of mirror.
    // =========================================================================
    (function initColdDome() {
      const modal = document.getElementById('modal-cold-dome');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      // a recorded effect of this chapter (the lead's tower-frame.js); false while it is not there, so the synth cue follows it
      const towerSound = (name, o) => { try { return !!(window.TowerFrame && window.TowerFrame.sound && window.TowerFrame.sound(name, o)); } catch (e) { return false; } };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const NODE = 49;
      const KEYS = { done: 'order_cold_dome_completed', slit: 'order_cold_dome_slit', faces: 'order_cold_dome_mirrors', finds: 'order_cold_dome_finds', lamp: 'order_cold_dome_lamp', stats: 'order_cold_dome_stats',
        act: 'order_cold_dome_act', gust: 'order_cold_dome_gust', ring: 'order_cold_dome_ring', calm: 'order_cold_dome_calm' };
      const HOWTO_KEY = 'order_cold_dome_howto', CINE_INTRO = 'order_cold_dome_cine_intro';
      const GESTURE_KEY = 'order_cold_dome_gesture_seen';   // she has turned a mirror with her own hand: the ghost hand rests
      const DOME_KEY = 'order_cold_dome_dome_pushed';       // and the same for the push on the dome
      const PAGE_IMG = './assets/journal_pages/page_27a_cold_dome.webp', PAGE_BACK_IMG = './assets/journal_pages/page_27b_the_bridge.webp';
      const FROST_SRC = './assets/peaks/frost_glass.webp';   // hoarfrost on glass (Antigravity): the mirrors, and the eye of the dome
      const CASE = {
        id: 'chart_case', name: 'The Chart Case', category: 'Order Relic', image: 'assets/items/item_chart_case.png',
        origin: 'The chart shelf of the Alpine Observatory · Tower I · Station 29',
        summary: 'A cylindrical case of tin with brass caps and a leather strap, scorched along one side.',
        lore: 'Aurelia carried it out of the fire in 1971, with the charts of the Order inside. It stood in the shelf behind the burning-glass for fifty-five years, until Silvia carried one thread of starlight across the dome to open it.'
      };

      // ---- The room as the page draws it: paces, x east, y north; the round room has a radius of ten ----
      const D = {
        R: 10,
        mirrors: { I: [0, 8.2], II: [-7.2, 3.4], III: [6.6, 4.6], IV: [-5.6, -6.0], V: [1.2, -7.6], VI: [7.4, -1.4], VII: [-2.6, -2.9] },
        cracked: 'III',
        blocks: { pier: [0, 0.6, 2.1], brazier_west: [-3.6, 5.9, 0.9], brazier_south: [-2.2, -6.9, 0.9], brazier_east: [4.3, 1.9, 0.9], fallen_ladder: [4.4, -4.6, 0.9] },
        shelf: [8.4, -5.2],
        tube: 'V',                      // the burning-glass looks at this stand, and takes light from no other
        route: ['I', 'IV', 'VII', 'V']  // the shortest way (two longer ones go round by II or by VI)
      };
      const NAMES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
      const M = D.mirrors;
      const BLOCKS = Object.keys(D.blocks).map((k) => [k, D.blocks[k]]);
      const BLOCK_NAMES = { pier: 'the pier of the telescope', brazier_west: 'the smoke of the west brazier', brazier_south: 'the smoke of the south brazier', brazier_east: 'the smoke of the east brazier', fallen_ladder: 'the fallen ladder',
        rolling_ladder: 'the observing ladder', puff: 'a puff of smoke' };
      const STAND_R = 0.45;             // a stand stops (and takes) the light that passes within this of it
      const GLASS_R = 0.265;            // the mouth of the burning-glass: two degrees either side, seen from Mirror V
      const TUBE_R = 0.5;               // the brass of its tube
      const DETENT = 1;                 // degrees of a mirror's turn within which its beam is drawn onto a stand it can see (one at most: no catch does the aiming)
      const HEAT_S = 15;                // seconds of light the burning-glass needs (Part III)
      const COOL_S = 40;                // and how slowly its ring cools without light (never below the last quarter it reached)
      // (12-12, gameplay pass) Part III · the cold gusts: a creak and a white rim warn of one (WARN), then it blows (BLOW): the glasses it
      // marked rime over, and a hand on any glass while it blows only presses the ice in. A glass of the thread that goes fully white
      // freezes: the ice twists it off its stand and the ring drains to nothing (the fifteen seconds start again; never back to Part I).
      const GUST_WARN_S = 1.8, GUST_BLOW_S = 2.6, GUST_RATE = 0.08, GUST_AFTER = 0.1, GUST_PRESS = 0.2, FREEZE_SLIP = 12, DRAIN_S = 1.4;
      // Part I · the weather: snow squalls blow in at the west door and fill the slit; between them, a clear spell
      const SQUALL_S = 18, CLEAR_S = 12, CYCLE_S = SQUALL_S + CLEAR_S, RAMP_S = 2, WX_START = 3, STAR_HOLD_S = 1.2;
      // Part II · the observing ladder: on its wheels by the west door, until the gust rolls it between Mirror IV and Mirror VII
      // (it cuts that span and no other: scratch/verifications/longer_games/s29/geom.py)
      const LADDER_FROM = [-8.0, -3.0], LADDER_TO = [-3.7, -4.1], LADDER_R = 0.55, ROLL_S = 2.4, ROLL_AT = 0.7;
      // Part III · a puff of brazier smoke: its size, and how fast it drifts across the thread (paces)
      const PUFF_R = 0.75, PUFF_V = 0.85, PUFF_FROM = 2.2;
      const SLIT_START = -42;           // where the Ashes left the slit (degrees from north, west is negative)
      const RAD = Math.PI / 180;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const dirOf = (deg) => [Math.sin(deg * RAD), Math.cos(deg * RAD)];
      const norm360 = (a) => ((a % 360) + 360) % 360;
      const norm180 = (a) => { a = norm360(a); return a > 180 ? a - 360 : a; };
      const bearing = (dx, dy) => norm360(Math.atan2(dx, dy) / RAD);
      const angDiff = (to, from) => norm180(to - from);
      const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
      const unit = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
      const r1 = (v) => Math.round(v * 10) / 10;
      // the rule of design_data.py: a straight line is stopped by a block, or by another stand within 0.45 of a pace
      function segHitsCircle(p, q, c, r) {
        const dx = q[0] - p[0], dy = q[1] - p[1], L2 = dx * dx + dy * dy;
        const t = clamp(((c[0] - p[0]) * dx + (c[1] - p[1]) * dy) / L2, 0, 1);
        return Math.hypot(p[0] + t * dx - c[0], p[1] + t * dy - c[1]) < r;
      }
      function clearLine(a, b, skip, more) {
        const bl = more ? BLOCKS.concat(more) : BLOCKS;
        for (let i = 0; i < bl.length; i++) if (segHitsCircle(a, b, bl[i][1], bl[i][1][2])) return false;
        for (let i = 0; i < NAMES.length; i++) { const k = NAMES[i]; if (skip.indexOf(k) < 0 && segHitsCircle(a, b, M[k], STAND_R)) return false; }
        return true;
      }
      // what each stand can see: before the gust (the ladder by the door stops nothing) and after it (the ladder between IV and VII)
      const linksWith = (more) => { const o = {}; NAMES.forEach((a) => { o[a] = NAMES.filter((b) => b !== a && clearLine(M[a], M[b], [a, b], more)); }); return o; };
      const LINKS = linksWith([['rolling_ladder', LADDER_FROM.concat(LADDER_R)]]);
      const LINKS_CUT = linksWith([['rolling_ladder', LADDER_TO.concat(LADDER_R)]]);
      const SEES_SHELF = NAMES.filter((k) => k !== D.cracked && clearLine(M[k], D.shelf, [k]));
      // the turn a mirror needs (the bearing its glass must face) to send light arriving along `din` on to the point `to`
      function faceFor(name, din, to) {
        const v = unit(sub(to, M[name])), n = [v[0] - din[0], v[1] - din[1]];
        return Math.hypot(n[0], n[1]) < 0.05 ? null : bearing(n[0], n[1]);
      }
      const NORTH_IN = [0, -1];         // the thread of Polaris comes down the slit from the north
      const CHORD = [293.66, 587.33, 739.99, 880, 1108.73, 1174.66, 1479.98];   // D, and up its chord: one note for each glass the light reaches
      const solve = (route) => {
        const out = {}; let din = NORTH_IN;
        route.forEach((k, i) => { const to = i + 1 < route.length ? M[route[i + 1]] : D.shelf; out[k] = faceFor(k, din, to); din = unit(sub(to, M[k])); });
        return out;
      };
      const SOLUTION = solve(D.route);
      // once the ladder has rolled between IV and VII, the light goes round it by Mirror VI: the only way left (by II the light
      // would have to pass straight through Mirror VII, and a mirror cannot do that: scratch/verifications/longer_games/s29/geom.py)
      const DETOUR_WAY = ['I', 'IV', 'VI', 'VII', 'V'];
      const DETOURS = { VI: solve(DETOUR_WAY) };
      // the Ashes turned every mirror to the wall: each glass looks straight out, away from the middle of the room
      const START_FACES = {};
      NAMES.forEach((k) => { START_FACES[k] = r1(bearing(M[k][0], M[k][1])); });

      const el = {
        close: $('btn-close-colddome'), stage: $('colddome3d-stage'), stage3d: $('colddome3d-canvas'), subtitle: $('colddome3d-subtitle'), fade: $('colddome3d-fade'),
        status: $('colddome3d-status'), howto: $('colddome3d-howto'), help: $('btn-colddome-howto'), dispatch: $('colddome-dispatch-text'),
        domeStep: $('colddome-dome-step'), lightStep: $('colddome-light-step'), domeFeedback: $('colddome-dome-feedback'), lightFeedback: $('colddome-light-feedback'),
        domeLeft: $('btn-colddome-dome-left'), domeRight: $('btn-colddome-dome-right'), picks: $('colddome-picks'), chain: $('colddome-chain'),
        turnL: $('btn-colddome-turn-left'), turnR: $('btn-colddome-turn-right'), fineL: $('btn-colddome-fine-left'), fineR: $('btn-colddome-fine-right'),
        plan: $('btn-colddome-plan'), lamp: $('btn-colddome-lamp'), page: $('btn-colddome-page'), pageRow: $('colddome-page-row'),
        hint: $('colddome-hint'), victory: $('colddome-victory'), victoryText: $('colddome-victory-text'), relicImg: $('colddome-relic-img'), done: $('btn-colddome-reward'),
        domeHold: $('btn-colddome-dome-hold'), calm: $('btn-colddome-calm'), keepStep: $('colddome-keep-step'), keepFeedback: $('colddome-keep-feedback'),
        keepTools: $('colddome-keep-tools'), lightTools: $('colddome-light-tools')
      };

      // ---- State ----
      const isDone = () => get(KEYS.done) === 'true';
      const slitDone = () => isDone() || get(KEYS.slit) === 'true';
      const lampLit = () => get(KEYS.lamp) === 'lit';
      const finds = () => { try { const l = JSON.parse(get(KEYS.finds) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
      const stats = () => { try { const o = JSON.parse(get(KEYS.stats) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
      const bump = (k, n) => { const s = stats(); s[k] = (s[k] || 0) + (n == null ? 1 : n); set(KEYS.stats, JSON.stringify(s)); };
      // the act she is in: 1 the dome, 2 the mirrors, 3 the burning-glass, 4 won (a save from before the acts opens in Part II)
      const actNow = () => (isDone() ? 4 : !slitDone() ? 1 : get(KEYS.act) === '3' ? 3 : 2);
      const gustDone = () => get(KEYS.gust) === 'true';
      const calm = () => get(KEYS.calm) === 'true';   // play without the clock: no wind, no smoke, the ring never cools
      let slit = SLIT_START, slitVel = 0, slitMode = 'rest', slitTravel = 0, slitHold = 0, brake = false;
      const face = {}, aim = {};        // where each glass looks now, and where her hand (or a key) is taking it
      let sel = 'I', heat = 0, ringFloor = 0, L = null, lastSig = '', lastLit = '', planView = false, winning = false;
      // the night has laid rime on every glass the Ashes turned to the wall (1 white … 0 clear). A glass under rime holds the light
      // and sends none on; the warmth of her hand clears it. It is not kept apart: a mirror she has turned is a mirror she has touched.
      // In Part III (and after the gust) the rime creeps back: `grow` is how fast, per second, on each glass it is coming back to.
      const frost = {}, melting = {}, grow = {};
      const FROST_HOLDS = 0.35, MELT_S = 0.6;
      // the weather of Part I (seconds into its cycle), the gust of Part II (seconds since it began; -1 none), the ladder (paces)
      let wxT = WX_START, gustT = -1, ladder = LADDER_FROM.slice();
      // Part III: the clock of its events, what comes next, the puffs of smoke in the air
      // (gust: the cold gust now coming or blowing, or null; slipped: the glass the ice twisted off its stand; drain: the ring emptying)
      const keep = { t: 0, next: 3, n: 0, last: '', puffs: [], quarter: 0, lostBy: '', gust: null, slipped: '', drain: 0 };
      let playClock = 0;
      const KEEP_PATTERN = ['gust', 'frost', 'smoke', 'gust', 'frost', 'gust', 'smoke', 'frost'];
      // the way a won room shows: her own way (its stats), else the first way round the ladder
      const wonFaces = () => { const w = (stats().way || []).filter((k) => M[k]); const ok = w.length >= 4 && w[0] === 'I' && w[w.length - 1] === D.tube; return ok ? solve(w) : (gustDone() ? DETOURS.VI : SOLUTION); };
      function loadState() {
        let saved = null;
        try { saved = JSON.parse(get(KEYS.faces) || 'null'); } catch (e) { saved = null; }
        const won = isDone() ? wonFaces() : null;
        NAMES.forEach((k) => {
          const v = saved && typeof saved[k] === 'number' ? saved[k] : (won && won[k] != null ? won[k] : START_FACES[k]);
          face[k] = aim[k] = norm360(v);
          const turned = !!saved && typeof saved[k] === 'number' && Math.abs(angDiff(saved[k], START_FACES[k])) > 0.2;
          frost[k] = isDone() || turned ? 0 : 1; melting[k] = false; grow[k] = 0;
        });
        slit = slitDone() ? 0 : SLIT_START; slitVel = 0; slitMode = 'rest'; slitTravel = 0; slitHold = 0; brake = false;
        ringFloor = actNow() === 3 ? clamp(Math.floor((parseFloat(get(KEYS.ring) || '0') || 0) * 4 + 1e-6) / 4, 0, 0.75) : 0;
        heat = isDone() ? 1 : ringFloor; winning = false;
        wxT = WX_START; gustT = -1; ladder = (gustDone() ? LADDER_TO : LADDER_FROM).slice();
        Object.assign(keep, { t: 0, next: 3, n: 0, last: '', puffs: [], quarter: Math.round(ringFloor * 4), lostBy: '', gust: null, slipped: '', drain: 0 });
      }
      const saveFaces = () => { const o = {}; NAMES.forEach((k) => { o[k] = r1(norm360(aim[k])); }); set(KEYS.faces, JSON.stringify(o)); };

      // ---- The light: from the slit to Mirror I, and on from glass to glass for as long as something sends it on ----
      function rayCircle(p, d, c, r) {
        const mx = p[0] - c[0], my = p[1] - c[1], b = mx * d[0] + my * d[1], cc = mx * mx + my * my - r * r, disc = b * b - cc;
        if (disc < 0) return Infinity;
        const s = Math.sqrt(disc), t1 = -b - s, t2 = -b + s;
        return t1 > 1e-6 ? t1 : (t2 > 1e-6 ? t2 : Infinity);
      }
      // what stands in the room besides the page's blocks: the observing ladder (where it is now), and the puffs of smoke in the air
      const liveBlocks = () => { const o = BLOCKS.concat([['rolling_ladder', [ladder[0], ladder[1], LADDER_R]]]); keep.puffs.forEach((p) => { if (p.on) o.push(['puff', [p.x, p.y, PUFF_R]]); }); return o; };
      function cast(p, d, src) {
        let best = { type: 'wall', name: 'wall', t: rayCircle(p, d, [0, 0], D.R) };
        liveBlocks().forEach((b) => { const t = rayCircle(p, d, b[1], b[1][2]); if (t < best.t) best = { type: 'block', name: b[0], t }; });
        NAMES.forEach((n) => { if (n === src) return; const t = rayCircle(p, d, M[n], STAND_R); if (t < best.t) best = { type: 'stand', name: n, t }; });
        const ts = rayCircle(p, d, D.shelf, TUBE_R);
        if (ts < best.t) {
          const rel = sub(D.shelf, p), perp = Math.abs(rel[0] * d[1] - rel[1] * d[0]);
          best = { type: src === D.tube && perp <= GLASS_R ? 'glass' : 'tube', name: 'shelf', t: ts };
        }
        best.at = best.type === 'stand' ? M[best.name].slice() : best.type === 'glass' ? D.shelf.slice() : [p[0] + d[0] * best.t, p[1] + d[1] * best.t];
        return best;
      }
      function trace(faces) {
        const out = { segs: [], order: [], inc: {}, lit: {}, end: null, sig: '' };
        if (!slitDone()) return out;
        let cur = 'I', din = NORTH_IN, n = 0;
        out.inc.I = din; out.lit.I = true; out.order.push('I');
        while (n++ < 12) {
          if (frost[cur] > FROST_HOLDS) { out.end = { type: 'frost', name: cur }; break; }   // the rime holds it: a soft glow, and no beam
          if (cur === D.cracked) { out.end = { type: 'cracked', name: cur }; break; }
          const nr = dirOf(faces[cur]), dot = din[0] * nr[0] + din[1] * nr[1];
          if (dot > -0.04) { out.end = { type: 'back', name: cur }; break; }   // the light falls on the brass back of the glass
          const d = unit([din[0] - 2 * dot * nr[0], din[1] - 2 * dot * nr[1]]);
          const h = cast(M[cur], d, cur);
          out.segs.push({ from: cur, a: M[cur], b: h.at, hit: h });
          if (h.type !== 'stand') { out.end = h; break; }
          din = unit(sub(M[h.name], M[cur])); cur = h.name;
          if (!out.inc[cur]) out.inc[cur] = din;
          out.lit[cur] = true; out.order.push(cur);
        }
        if (!out.end) out.end = { type: 'lost', name: cur };
        out.sig = out.order.join('>') + '|' + out.end.type + ':' + out.end.name;
        return out;
      }
      // where a mirror's beam would rest exactly on something it can see, with the light it has now
      function detentsFor(name) {
        const din = L && L.inc[name];
        if (!din || name === D.cracked) return [];
        const out = [];
        (gustDone() && gustT < 0 ? LINKS_CUT : LINKS)[name].forEach((to) => { const f = faceFor(name, din, M[to]); if (f != null) out.push({ to, deg: f }); });
        if (SEES_SHELF.indexOf(name) >= 0) { const f = faceFor(name, din, D.shelf); if (f != null) out.push({ to: 'shelf', deg: f }); }
        return out.filter((d) => { const nr = dirOf(d.deg); return din[0] * nr[0] + din[1] * nr[1] < -0.04; });
      }
      const nearDetent = (name, deg, within) => {
        let best = null;
        detentsFor(name).forEach((d) => { const dl = Math.abs(angDiff(deg, d.deg)); if (dl < within && (!best || dl < best.dl)) best = { to: d.to, deg: d.deg, dl }; });
        return best;
      };
      function chainText() {
        if (!L || !L.order.length) return 'No light yet';
        const e = L.end, way = L.order.join(' → ');
        if (e.type === 'glass') return way + ' → the burning-glass';
        if (e.type === 'tube') return way + ' → the brass of the tube';
        if (e.type === 'frost') return way + ' · held in the frost';
        if (e.type === 'cracked') return way + ' · it dies in the broken glass';
        if (e.type === 'back') return way + ' · on the back of Mirror ' + e.name;
        if (e.type === 'block') return way + ' → ' + BLOCK_NAMES[e.name];
        return way + ' → the wall';
      }
      const compass = (deg) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(norm360(deg) / 45) % 8];

      // ---- Hints (hub/js/hint-ladder.js): one ladder for each part: the dome, the light, the burning-glass ----
      const NO_HINTS = { fail() {}, refresh() {}, level: () => 0 };
      // (11-12, clear game) the hint texts, short: 1 a nudge, 2 the method, 3 the near-answer
      const DOME_HINT_TEXTS = [
          // (15-12, clear instructions) the page “The Cold Dome” draws Polaris at the top, over the slit and Mirror I; the last hint makes the move certain
          'Your page “The Cold Dome” draws Polaris at the top, over the slit and Mirror I. Turn the slit to the gold N.',
          'No star shows through snow. Keep your finger on the dome, or press ✋ Hold it still, until the status says clear sky.',
          'Drag the slit onto the gold N and keep holding it there. When the snow stops, Polaris drops into the slit by itself.'
        ], LIGHT_HINT_TEXTS = [
          'Touch a white glass to clear it. Light that reaches broken Mirror III dies.',
          'The burning-glass takes light from Mirror V only. Your last mirror must be V.',
          'The way: Mirror I to IV, IV to VI, VI to VII, VII to V, and V into the burning-glass.'
        ], KEEP_HINT_TEXTS = [
          'A pale, pulsing numeral means frost is coming back on that mirror. Touch that mirror to wipe it.',
          'A creak and a white rim mean a gust. Hands off while it blows: a touched glass only freezes more.',
          'When the gust has passed, touch each rimmed mirror at once. Or press 🕰 Play without the clock: no gusts, no smoke.'
        ];
      const domeHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's29-dome', station: 'Station 29', title: 'the slit of the dome', group: 'peaks',
        anchor: el.domeFeedback, solved: slitDone,
        texts: DOME_HINT_TEXTS
      }) : NO_HINTS;
      const lightHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's29-light', station: 'Station 29', title: 'the thread of Polaris', group: 'peaks',
        anchor: el.lightFeedback, solved: () => actNow() !== 2, active: slitDone,
        texts: LIGHT_HINT_TEXTS
      }) : NO_HINTS;
      const keepHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's29-keep', station: 'Station 29', title: 'the burning-glass', group: 'peaks',
        anchor: () => el.keepFeedback, solved: isDone, active: () => actNow() === 3,
        texts: KEEP_HINT_TEXTS
      }) : NO_HINTS;

      // (11-12, clear game: clear-ui.js) the panel's line says what to do now (guideTick); a line worth hearing (`wire`) goes on the
      // Wire over the scene instead, and the rest is already said there by talk() or by the greeting
      const clearOn = () => !!(window.ClearUI && window.ClearUI.on(modal));
      function say(text, wire) {
        if (clearOn()) { if (wire) talk('Hermes', text); return; }
        if (el.dispatch) el.dispatch.textContent = '"' + text + '"';
      }
      function feedbackTo(node, text, kind, routine) {
        if (!node) return;
        // (12-12) every line written here goes into the Notes' log (and its count): in the clear game a routine line, one the
        // panel's own line already says, is not written (a plain one, or one marked routine); misses, milestones and costs are
        if (text && (routine || !kind) && clearOn()) return;
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      const domeFeedback = (t, k, r) => feedbackTo(el.domeFeedback, t, k, r);
      const lightFeedback = (t, k, r) => feedbackTo(actNow() === 3 && el.keepFeedback ? el.keepFeedback : el.lightFeedback, t, k, r);
      // ---- Live words from the two of them on the radio (game-radio.js), as in Stations 21 and 28: a key makes a line once a visit ----
      const saidLive = {};
      function talk(who, text, key) {
        if (modal.style.display === 'none' || (key && saidLive[key])) return;
        if (key) saidLive[key] = true;
        const entry = { who, text };
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat('s29-' + key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      // the sky in the slit (Part I): 1 snow, 0 clear, from the clock of the weather
      function squall(t) {
        if (slitDone()) return 0;
        const u = ((t % CYCLE_S) + CYCLE_S) % CYCLE_S;
        if (u < SQUALL_S) return u < RAMP_S ? u / RAMP_S : 1;
        return u < SQUALL_S + RAMP_S ? 1 - (u - SQUALL_S) / RAMP_S : 0;
      }
      const skyQ = () => squall(wxT);
      const starOK = () => skyQ() < 0.2;
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }
      // (15-12, clear instructions) the weather is no hidden clock: the status counts down to the next clear spell, and through it
      function skyClock() {
        if (calm() || slitDone()) return '';
        const u = ((wxT % CYCLE_S) + CYCLE_S) % CYCLE_S, clearAt = SQUALL_S + 0.8 * RAMP_S, endAt = 0.2 * RAMP_S;
        if (starOK()) return ' · ' + Math.max(1, Math.ceil((u < endAt ? endAt - u : CYCLE_S + endAt - u))) + ' s left';
        return ' · clears in ' + Math.max(1, Math.ceil(u < clearAt ? clearAt - u : CYCLE_S + clearAt - u)) + ' s';
      }
      function statusLine() {
        if (!el.status) return;
        const q = skyQ();
        const text = isDone() ? '✦ The shelf is open · the chart case'
          : !slitDone() ? 'The slit looks ' + compass(slit) + (Math.abs(slit) < 12 ? ' · almost' : '') + (q > 0.5 ? ' · ❄ snow in the slit' : q < 0.2 ? ' · ✦ clear sky' : ' · the snow thins') + skyClock()
          : view.homeT < HOME_S + 0.6 ? '✦ Polaris'
          : actNow() === 3 ? (keep.drain > 0 ? '❄ Frozen · the ring goes cold · ' : keep.gust && keep.gust.phase === 'warn' ? '❄ A gust is coming · ' : keep.gust ? '❄ The gust blows: hands off · '
            : L && L.end && L.end.type === 'glass' ? 'The glass is heating · ' : 'The glass is cooling · ') + Math.round(clamp(heat, 0, 1) * 100) + '%'
          : chainText();
        if (el.status.textContent !== text) el.status.textContent = text;   // written only when it changes: the frame of the chapter watches this modal
      }

      // ---- Part I · the dome ----
      let lastRumble = 0, lastTick = 0, lastNotch = null, starNear = false;
      const every = (last, ms) => performance.now() - last >= ms;
      const haptic = (ms) => { try { if (navigator.vibrate && !reduced()) navigator.vibrate(ms); } catch (e) {} };
      const hush = (on) => { try { const a = window.EclipseAmbience; if (a && a.hush) a.hush(!!on); } catch (e) {} };
      function pushDome(dir) {
        if (slitDone() || (cine && cine.active) || slitMode === 'settle') return;   // once the star is in the slit the dome finds its own place
        brake = false;
        if (reduced()) { slit = norm180(slit + dir * 6); slitVel = 0; slitMode = 'free'; slitTravel += 6; }
        else { slitVel = clamp(slitVel + dir * 26, -120, 120); slitMode = 'free'; }
        view.domeTouched = true;
        if (get(DOME_KEY) !== 'true') set(DOME_KEY, 'true');
        paintHold();
      }
      // ✋ Hold it still (and Space): her weight on the dome without a hand on the scene, for the keys and the panel. A push lets go.
      function holdDome() {
        if (slitDone() || (cine && cine.active) || slitMode === 'settle') return;
        brake = !brake; view.domeTouched = true;
        if (brake) { slitVel = 0; slitMode = 'rest'; slitTravel = 0; cue('stone', { dur: 0.35 }); haptic(10); }
        paintHold();
      }
      function paintHold() {
        if (!el.domeHold) return;
        el.domeHold.setAttribute('aria-pressed', String(brake));
        el.domeHold.textContent = brake ? '✋ Holding it · let go' : '✋ Hold it still';
      }
      // the wind of a squall on the dome (degrees per second, per second): it pushes the slit to the west, in gusts
      const windOn = () => !calm() && !slitDone() && skyQ() > 0.3 && !!view.domeTouched;   // (the dome waits for her first hand on it)
      const windAcc = () => -skyQ() * (4 + 2.5 * Math.sin(wxT * 1.7) + 1.5 * Math.sin(wxT * 0.53));
      function stepDome(dt) {
        if (slitDone()) { slit = 0; slitVel = 0; return; }
        if (paused() && !view.grab) return;   // (a page or a film in front of the room: the wind waits too)
        const g = view.grab && view.grab.kind === 'dome' ? view.grab : null;
        const before = slit, q = skyQ(), held = !!g || brake;
        const nearN = Math.abs(slit) < 6;
        if (g) {
          // her hand leads it, and it comes after her hand with the weight of four tons of brass on a ring of rollers
          const w = reduced() ? 30 : 5.5, d = angDiff(g.want, slit);
          slitVel += (d * w * w - 2 * w * slitVel) * dt;
          slitVel = clamp(slitVel, -160, 160);
          slit = norm180(slit + slitVel * dt);
          // (through the snow no star shows, and nothing settles: she holds it there until the sky clears)
          slitHold = Math.abs(slit) < 2.5 && Math.abs(slitVel) < 8 && starOK() ? slitHold + dt : 0;
          if (slitHold > STAR_HOLD_S) { dropGrab(); slitMode = 'settle'; }
        } else if (brake) {
          slitVel *= Math.exp(-8 * dt);
          slit = norm180(slit + slitVel * dt);
          if (Math.abs(slit) < 12 && starOK()) { brake = false; slitMode = 'settle'; paintHold(); }   // (held where the status says "almost", the star finds the slit)
        } else if (slitMode === 'free' || (slitMode === 'rest' && windOn())) {
          if (windOn()) { slitVel += windAcc() * dt; slitMode = 'free'; slitTravel = 0; }   // the wind moved it, not her: no miss when it rests
          slitVel *= Math.exp(-1.25 * dt);
          slit = norm180(slit + slitVel * dt);
          if (nearN && Math.abs(slitVel) < 34 && starOK()) slitMode = 'settle';
          else if (Math.abs(slitVel) < 1.6 && !windOn()) { slitVel = 0; slitMode = 'rest'; domeRests(); }
        }
        if (slitMode === 'settle') {
          // with the star in it the dome finds its own place, as a heavy door finds its latch
          const w = 3.4;
          slitVel += (-slit * w * w - 2 * w * slitVel) * dt;
          slit = norm180(slit + slitVel * dt);
          if (reduced() || (Math.abs(slit) < 0.12 && Math.abs(slitVel) < 0.6)) { slit = 0; slitVel = 0; slitMode = 'rest'; domeHome(); }
        }
        // what the sky does to her (each said once a visit): snow over the north, the wind taking the dome away from it
        if (!slitDone() && slitMode !== 'settle') {
          const still = held || slitMode === 'rest';
          if (q > 0.5 && nearN && still && !view.snowSaid) {
            view.snowSaid = true;
            domeFeedback('Snow fills the slit. Hold the dome over the north, and wait.', '');
            talk('Hermes', 'Snow in the slit. She is up there behind it. Hold the dome, and wait.', 'snow');
          }
          if (q < 0.2 && (view.lastQ == null || view.lastQ >= 0.2) && view.lastQ != null) {
            talk('Aurelia', 'The snow has stopped. Quick, Silvia, before the next squall.', 'clear');
            if (!view.clearSaid) { view.clearSaid = true; domeFeedback('Clear sky over the dome, for a little while.', 'ok', true); }
          }
          if (q > 0.5 && view.lastQ != null && view.lastQ <= 0.5 && view.clearSaid) talk('Hermes', 'Here comes the snow again. Hold on. It passes.', 'again');
          view.lastQ = q;
          if (nearN && held) view.heldNorth = true;
          if (view.heldNorth && !held && windOn() && Math.abs(slit) > 12) {
            view.heldNorth = false;
            talk('Hermes', 'The wind took it. Four tons of brass! Keep your hand on it.', 'wind');
          }
          // without the clock: kept over the north, the snow clears for her
          if (calm() && q > 0 && still && Math.abs(slit) < 3) {
            view.calmHold = (view.calmHold || 0) + dt;
            const u = ((wxT % CYCLE_S) + CYCLE_S) % CYCLE_S;
            if (view.calmHold > 1.5 && u < SQUALL_S) wxT += SQUALL_S - u;
          } else view.calmHold = 0;
        }
        const moved = Math.abs(angDiff(slit, before));
        slitTravel += moved;
        // the ring is toothed: a click for every five degrees, higher as the slit nears the north
        const notch = Math.floor((slit + 180) / 5);
        if (lastNotch != null && notch !== lastNotch && slitMode !== 'settle') {
          const k = clamp(1 - Math.abs(slit) / 60, 0, 1);
          cue('tick', { f: 900 + 1100 * k, v: 0.03 + 0.035 * k });
          view.notches++;
          if (g) haptic(4);
        }
        lastNotch = notch;
        // her star comes into the slit: one small bell says "almost"
        const nearNow = Math.abs(slit) < 7;
        if (nearNow && !starNear && moved > 0.01) { cue('bell', { f: 1567.98, v: 0.035, len: 1.4 }); haptic(8); }
        starNear = nearNow;
        if (moved > 0.01 && Math.abs(slitVel) > 5 && every(lastRumble, 520)) {
          lastRumble = performance.now();
          if (!towerSound('dome_turn_loop', { volume: clamp(Math.abs(slitVel) / 90, 0.25, 0.8) })) cue('stone', { dur: 0.7 });
        }
      }
      function domeRests() {
        if (slitTravel < 8) { slitTravel = 0; return; }
        slitTravel = 0;
        if (!towerSound('dome_stop', { volume: 0.5 })) cue('thud');
        const dir = compass(slit);   // 6°–22° off still rounds to «north»: say «almost», not «the north, not the north»
        domeFeedback(dir === 'north' ? (skyQ() > 0.5 ? 'Only snow. Almost the north: a little further.' : 'A few cold stars. Almost the north: a little further.')
          : (skyQ() > 0.5 ? 'Only snow. And this is the ' : 'A few cold stars. This is the ') + dir + ', not the north. Turn it to the gold N.', 'error');
        domeHints.fail();
        render();
      }
      function domeHome() {
        if (slitDone()) return;
        set(KEYS.slit, 'true');
        slitTravel = 0;
        if (!towerSound('dome_stop', { volume: 0.7 })) cue('thud');
        setTimeout(() => { if (!cue('reveal') && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }, 350);
        domeFeedback('Polaris stands in the slit.', 'ok');
        say('There she is. Polaris. Her thread is on Mirror I: carry it across the room, Silvia.');
        try { window.EclipseRadio && window.EclipseRadio.beat('s29-polaris', { who: 'Hermes', text: 'Polaris, in the slit! Clear the frost and carry her thread home.' }); } catch (e) {}
        // the moment of the room: the dome stops, the music steps out, and for a breath there is only the star and her thread coming down
        hush(true); haptic(22);
        clearTimeout(domeHome.t); domeHome.t = setTimeout(() => hush(false), 3200);
        if (modal.style.display !== 'none') subtitle('Hermes: “There she is.”', 3.2, 'act');
        view.threadT = 0; view.homeT = 0; view.fresh = true; view.starT = 0; view.ghostRuns = 0; view.ghostT = -1;
        if (W && W.fx) W.fx.shake.add(0.03);
        sel = 'I';
        render();
      }

      // ---- Part II · the mirrors ----
      // choosing a mirror (its button, or keys 1–7) is reaching for it: a glass under rime is wiped by that hand
      function select(name, quiet, byHand) {
        if (NAMES.indexOf(name) < 0) return;
        sel = name;
        if (byHand && slitDone() && !isDone() && (frost[name] > 0 || blowing())) wipe(name);   // (in a gust: a hand on it packs the ice)
        else if (!quiet) cue('click');
        paintPicks();
      }
      // a key or a button turns the chosen mirror by a step, and no stand catches it: only a step that ends within half a
      // degree of a place where its beam would rest settles there (the fine step finds it, the coarse one passes it)
      function turnBy(name, step) {
        if (!slitDone() || isDone() || winning || (cine && cine.active)) return false;
        if (NAMES.indexOf(name) < 0) return false;
        wipe(name);
        const to = norm360(aim[name] + step);
        const stop = nearDetent(name, to, DETENT / 2);
        aim[name] = stop ? stop.deg : to;
        if (reduced()) face[name] = aim[name];
        view.caught[name] = stop ? stop.to : null;
        nearOf(name, aim[name]);
        if (stop) catchSound(); else turnSound();
        clearTimeout(turnBy.t); turnBy.t = setTimeout(() => { if (!(view.grab && view.grab.kind === 'mirror')) view.near = null; }, 900);
        bump('turns');
        saveFaces();
        view.judgeT = 0.35;
        return true;
      }
      // how near its beam is to a stand it can see (0 far … 1 on it): that stand warms, and the clicks of the turn climb
      function nearOf(name, deg) {
        let k = 0, to = null;
        detentsFor(name).forEach((d) => { const q = clamp(1 - Math.abs(angDiff(deg, d.deg)) / 14, 0, 1); if (q > k) { k = q; to = d.to; } });
        view.near = k > 0 ? { from: name, to, k } : null;
        return k;
      }
      function selPan() {
        const s = W && W.stands ? W.stands[NAMES.indexOf(sel)] : null;
        return s ? Math.max(-0.7, Math.min(0.7, s.g.position.x / 5.5)) : 0;
      }
      function turnSound() {
        if (!every(lastTick, 110)) return;
        lastTick = performance.now();
        const k = view.near ? view.near.k : 0;
        if (!towerSound('mirror_turn', { volume: 0.22 + 0.12 * k, rate: 0.92 + 0.5 * k, pan: selPan() })) cue('brassTurn', { i: Math.floor(Math.random() * 5) });
        if (k > 0.45) cue('tick', { f: 1500 + 1400 * k, v: 0.02 + 0.03 * k });
      }
      function catchSound() { if (!towerSound('mirror_catch', { volume: 0.5, pan: selPan() })) cue('tick', { f: 1500, v: 0.07 }); haptic(8); }
      // her hand on a glass under rime: the frost gives way from the middle out, in the time of a breath (any turn of a mirror does it too)
      // (12-12) while a cold gust blows, no glass can be wiped: a hand on one only presses the ice in (a little, once a half-second)
      const blowing = () => !!(keep.gust && keep.gust.phase === 'blow') && actNow() === 3 && !calm() && !isDone();
      function pressIce(name) {
        const g = keep.gust, now = performance.now();
        if (name === D.cracked || now - (g.pressed[name] || 0) < 500) return;
        g.pressed[name] = now;
        const was = frost[name];
        melting[name] = false;
        frost[name] = Math.min(1, frost[name] + GUST_PRESS);
        if (!(grow[name] > 0) && frost[name] < 1) grow[name] = GUST_AFTER;
        bump('pressed');
        if (!towerSound('frost_creep', { volume: 0.45, rate: 1.3 })) cue('tick', { f: 2600, v: 0.05 });
        haptic([6, 30, 6]);
        view.flash[name] = Math.max(view.flash[name] || 0, 0.5); view.iceT = 0;
        if (!g.pressSaid) { g.pressSaid = true; subtitle('Hermes: “Not in the gust! It only packs the ice. Wait for it to pass.”', 3, 'act'); }
        if (was < 1 && frost[name] >= 1) whitened(name);
      }
      function wipe(name, atOnce) {
        if (!atOnce && blowing()) { pressIce(name); return false; }
        if (!(frost[name] > 0)) { if (grow[name] > 0) { grow[name] = 0; if (actNow() === 3) bump('wipes'); return true; } return false; }
        if (atOnce || reduced()) { if (actNow() === 3) bump('wipes'); grow[name] = 0; frost[name] = 0; melting[name] = false; view.judgeT = Math.max(view.judgeT, 0.1); return true; }
        if (melting[name]) return false;
        melting[name] = true;
        const s = W && W.stands ? W.stands[NAMES.indexOf(name)] : null;
        const pan = s ? Math.max(-0.7, Math.min(0.7, s.g.position.x / 5.5)) : 0;
        if (!towerSound('frost_clear', { volume: 0.5, rate: 0.94 + Math.random() * 0.14, pan })) cue('crack', { v: 0.05 });
        haptic(12);
        view.wiped = name; view.wipeT = 0;
        grow[name] = 0;
        if (actNow() === 3) bump('wipes');   // (any rime she wipes while the ring fills, early or late)
        return true;
      }
      function stepFrost(dt) {
        const slow = lampLit() ? 0.6 : 1;   // the founders' lamp warms the air of the room: the rime comes back more slowly
        for (let i = 0; i < NAMES.length; i++) {
          const k = NAMES[i];
          if (melting[k]) {
            grow[k] = 0;
            frost[k] = Math.max(0, frost[k] - dt / MELT_S);
            if (frost[k] <= 0) { melting[k] = false; if (k === 'I') { view.ghostRuns = 0; view.ghostT = -1; view.openT = performance.now() - 300; } view.flash[k] = Math.max(view.flash[k] || 0, 0.7); cue('bell', { f: 2349.32, v: 0.03, len: 0.7 }); view.judgeT = Math.max(view.judgeT, 0.15); }
          } else if (grow[k] > 0) {
            // the rime creeping back over a glass: from the rim in, until it holds the light (and on, to white)
            const was = frost[k];
            // (12-12) in Part III a glass that has lost the light's warmth (the rime holds it) whitens faster: a few seconds to wipe it
            const fast = was > FROST_HOLDS && actNow() === 3 ? 1.6 : 1;
            frost[k] = Math.min(1, frost[k] + dt * grow[k] * slow * fast);
            if (was <= FROST_HOLDS && frost[k] > FROST_HOLDS) { view.judgeT = Math.max(view.judgeT, 0.05); if (!towerSound('frost_creep', { volume: 0.3 })) cue('tick', { f: 3100, v: 0.02 }); }
            if (frost[k] >= 1) { grow[k] = 0; if (was < 1) whitened(k); }
          }
        }
      }
      // her hand on a mirror: its glass follows the hand round its own axis, one for one, and is drawn softly into the places
      // where its beam would rest on a stand it can see (never the answer: the broken mirror draws it too)
      // (`det`: how wide that pull is, in degrees: a hand close to the axis, as on a phone, gets a wider one, about a finger's width)
      function leadMirror(name, wantDeg, det) {
        let goal = norm360(wantDeg), caught = null, rest = null;
        detentsFor(name).forEach((d) => {
          const dl = angDiff(wantDeg, d.deg);
          if (Math.abs(dl) < det && (rest == null || Math.abs(dl) < Math.abs(angDiff(wantDeg, rest)))) { caught = d.to; rest = d.deg; goal = norm360(d.deg + dl * Math.pow(Math.abs(dl) / det, 2.4)); }
        });
        if (caught !== view.caught[name]) { view.caught[name] = caught; if (caught) catchSound(); }
        nearOf(name, goal);
        if (Math.abs(angDiff(goal, aim[name])) > 0.8) turnSound();
        aim[name] = goal;
        return rest;
      }
      function releaseMirror(name, turned, rest) {
        view.near = null;
        if (rest != null) aim[name] = rest;                       // let go while it is caught: it comes to rest exactly there
        else { const d = nearDetent(name, aim[name], DETENT); if (d) { aim[name] = d.deg; view.caught[name] = d.to; } }
        if (turned > 1) { bump('turns'); saveFaces(); view.judgeT = 0.45; }
        if (turned > 12 && get(GESTURE_KEY) !== 'true') set(GESTURE_KEY, 'true');
      }
      function stepMirrors(dt) {
        const k = reduced() ? 1 : Math.min(1, dt * 15);
        NAMES.forEach((n) => { const d = angDiff(aim[n], face[n]); face[n] = Math.abs(d) < 0.02 ? aim[n] : norm360(face[n] + d * k); });
      }
      // what the light does, said once each time it changes (while her hand is still on the glass only the good news is said)
      function judgeLight(settled) {
        if (!L || !slitDone() || isDone()) return;
        const litNow = L.order.join('>');
        if (litNow !== lastLit) {
          const fresh = L.order.filter((n) => lastLit.split('>').indexOf(n) < 0 && n !== 'I' && n !== D.cracked);
          if (fresh.length) {
            // each glass the light reaches adds its note: the further across the room, the higher
            const step = clamp(L.order.indexOf(fresh[fresh.length - 1]), 1, CHORD.length - 1);
            view.note = step;
            towerSound('mirror_catch', { volume: 0.55, rate: CHORD[step] / CHORD[1] });
            cue('bell', { f: CHORD[step], v: 0.075, len: 2.4 }); cue('bell', { f: CHORD[step] / 2, v: 0.035, len: 2 });
            haptic(14);
            fresh.forEach((n) => { view.flash[n] = 1; });
            if (actNow() === 2 && fresh.indexOf('IV') >= 0) talk('Aurelia', 'Mirror IV has it! The next stand warms as the beam comes near.', 'four');
            if (actNow() === 2 && gustDone() && gustT < 0 && fresh.indexOf('VII') >= 0) talk('Hermes', 'Round the ladder, on to Mirror VII. You were quicker than me.', 'detour');
            if (L.order.indexOf(D.tube) >= 0 && !view.cedar) { view.cedar = true; subtitle('Aurelia: “Cedar. Under the smoke, the shelf still smells of cedar.”', 4.2, 'act'); }
          }
          lastLit = litNow;
        }
        if (!settled || L.sig === lastSig || view.homeT < HOME_S + 0.6) return;   // nothing is said of the light while the eye is still on the star
        lastSig = L.sig;
        const e = L.end, last = L.order[L.order.length - 1];
        if (e.type === 'frost') {
          lightFeedback('Frost holds the light on Mirror ' + e.name + (W ? '. Touch the glass.' : '. Turn it, and it clears.'), '');
          if (!view.rimeSaid) { view.rimeSaid = true; say('Rime on every glass. Warm it with your hand, Silvia, and it will clear.'); }
        } else if (e.type === 'cracked') {
          if (!towerSound('light_dies', { volume: 0.6 })) cue('crack');
          bump('deaths');
          lightFeedback('The light dies in the cracks of Mirror III. Send it to another stand.', 'error');
          say('Mirror III. They put a hammer through it. I ground that glass myself.', true);
          lightHints.fail();
        } else if (e.type === 'tube') {
          lightFeedback('On the brass of the tube. The burning-glass takes light from Mirror V only.', 'error');
          say('On the side of the tube. That glass looks at one stand only.', true);
          lightHints.fail();
        } else if (e.type === 'block') {
          if (/brazier/.test(e.name) && !towerSound('brazier_hiss', { volume: 0.4 })) cue('flame', { dur: 0.5 });
          if (e.name === 'puff') { render(); return; }   // (a passing puff: Part III says it once, as it comes)
          const other = ' Turn Mirror ' + last + ' another way.';
          lightFeedback(e.name === 'pier' ? 'The beam breaks on the stone pier.' + other : e.name === 'fallen_ladder' ? 'The beam breaks on the fallen iron ladder.' + other : e.name === 'rolling_ladder' ? 'The beam breaks on the observing ladder. Carry the light round it.' : 'The smoke swallows the beam.' + other, '');
        } else if (e.type === 'back') {
          lightFeedback('Mirror ' + e.name + ' shows the light its brass back. Turn it round.', '');
        } else if (e.type === 'glass') {
          lightFeedback('Hold it there.', 'ok', true);
          say('It is in the glass. Hold it, Silvia. Do not breathe.');
        } else lightFeedback('', '');
        render();
      }
      // the room waits while a page, a film, the reward or the satchel is in front of it: no weather, no rime, no smoke, no cooling
      const paused = () => modal.style.display === 'none' || !!(cine && cine.active) || !!(el.howto && !el.howto.hidden) || lessonOpen() || !!(reward && reward.isOpen()) || !!pageView
        || !!(window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen());
      const inGlass = () => !!(L && L.end && L.end.type === 'glass');
      // ---- Part II, the gust: the first time her light reaches Mirror VII, the west door bangs and the observing ladder rolls ----
      function startGust() {
        set(KEYS.gust, 'true');
        gustT = 0; ladder = LADDER_FROM.slice();
        if (!towerSound('stone_break', { volume: 0.35, rate: 1.4 })) cue('thud');
        cue('whoosh', { dur: 1.6 });
        if (W && W.fx) W.fx.shake.add(0.035);
        haptic([14, 60, 10]);
        // the snow that comes in with it lays new rime on the two glasses nearest the door
        ['II', 'IV'].forEach((k) => { if (!melting[k]) grow[k] = 0.55; });
        view.gustWind = 1;
        subtitle('Hermes: “The door!”', 2.4, 'act');
        talk('Hermes', 'The west door! The ladder is on its wheels, Silvia. It is rolling!', 'gust');
        lightFeedback('The west door bangs open. The ladder rolls across the floor.', '');
      }
      function stepGust(dt) {
        if (actNow() !== 2) return;
        if (gustT < 0) {
          if (!gustDone() && L && L.lit.VII && (!W || view.phase === 'room') && view.homeT > HOME_S + 1 && !paused()) startGust();
          return;
        }
        gustT += dt;
        const u = reduced() ? 1 : clamp((gustT - ROLL_AT) / ROLL_S, 0, 1), k = ease(u);
        ladder = [LADDER_FROM[0] + (LADDER_TO[0] - LADDER_FROM[0]) * k, LADDER_FROM[1] + (LADDER_TO[1] - LADDER_FROM[1]) * k];
        if (u > 0 && u < 1 && every(lastRumble, 420)) { lastRumble = performance.now(); cue('stone', { dur: 0.5 }); }
        if (u >= 1 && gustT >= ROLL_AT) {
          gustT = -1; ladder = LADDER_TO.slice();
          cue('thud'); if (W && W.fx) W.fx.shake.add(0.02);
          view.judgeT = Math.max(view.judgeT, 0.2);
          const cut = L && L.order.join('>').indexOf('IV>VII') >= 0;   // (L is traced again this frame: the ladder now stands in that span)
          setTimeout(() => {
            if (modal.style.display === 'none' || actNow() !== 2) return;
            if (cut || (L && L.end && L.end.type === 'block' && L.end.name === 'rolling_ladder')) talk('Aurelia', 'It stopped between Mirror IV and Mirror VII. We cannot move it. Go round it.', 'ladder');
            else talk('Aurelia', 'It stopped between Mirror IV and Mirror VII. Your thread was not there. Lucky, or wise.', 'ladder');
          }, 900);
          render();
        }
      }
      // ---- Part III · keeping the light in the burning-glass ----
      function startKeep() {
        set(KEYS.act, '3'); set(KEYS.ring, '0');
        ringFloor = 0; heat = 0;
        Object.assign(keep, { t: 0, next: 3, n: 0, last: '', puffs: [], quarter: 0, lostBy: '', wasOn: true, lost: 0, calmQ: -1, gust: null, slipped: '', drain: 0 });
        if (!towerSound('brazier_hiss', { volume: 0.25, rate: 1.6 })) cue('flame', { dur: 1.8 });
        hush(true);
        subtitle('Aurelia: “Now the glass has to drink it. Keep it there.”', 4, 'act');
        talk('Aurelia', 'In the glass! Now it must drink the light, and the cold will fight it.', 'keep');
        lightFeedback('In the burning-glass! Keep it there until the ring is full.', 'ok');
        render();
      }
      function stepHeat(dt) {
        if (isDone() || winning) return;
        const on = inGlass();
        if (actNow() === 2) { if (on && gustDone() && gustT < 0 && !paused()) startKeep(); return; }
        if (actNow() !== 3 || paused()) return;
        // (12-12) a glass of the thread froze: the ring drains to nothing before it can fill again
        if (keep.drain > 0) { heat = Math.max(0, heat - dt * keep.drain / DRAIN_S); if (heat <= 0) keep.drain = 0; return; }
        const before = heat;
        // with light the ring fills; without it the glass cools, slowly, never below the last quarter it reached
        // (12-12) while a cold gust blows it steals the warmth: the ring holds where it is, and fills again once the gust has passed
        const stolen = !!(keep.gust && keep.gust.phase === 'blow');
        heat = on ? (stolen ? heat : Math.min(1, heat + dt / HEAT_S)) : calm() ? heat : Math.max(ringFloor, heat - dt / COOL_S);
        if (on && !keep.wasOn) hush(true);
        if (!on && keep.wasOn) hush(false);
        const q = Math.floor(heat * 4 + 1e-6);
        if (q > keep.quarter && q < 4) {
          keep.quarter = q; ringFloor = q / 4; set(KEYS.ring, String(ringFloor));
          cue('bell', { f: CHORD[q + 1], v: 0.06, len: 1.6 }); cue('bell', { f: CHORD[q + 1] / 2, v: 0.03, len: 1.6 }); haptic(8);
          view.ringFlash = 1;
          if (q === 2) talk('Hermes', 'Half the ring. The lock is warm. Keep the glasses clean, Silvia.', 'half');
          if (q === 3) talk('Aurelia', 'Three quarters. I can smell the cedar of the shelf again.', 'three');
        }
        if (heat >= 1 && before < 1) { winning = true; dropGrab(); completeStation(); }
      }
      // the cold and the smoke of Part III: every few seconds of light, rime creeps over a glass of the thread or a puff of brazier
      // smoke drifts across one of its spans. The rime is hers to wipe; the smoke she can only wait out.
      function threadGlasses() { return L ? L.order.filter((k) => k !== D.cracked && frost[k] <= 0.02 && !melting[k] && !(grow[k] > 0)) : []; }
      function frostOn(k) {
        grow[k] = FROST_HOLDS / Math.max(1.6, 2.6 - 0.8 * heat);
        if (!towerSound('breath', { volume: 0.25, rate: 0.8 })) cue('whoosh', { dur: 0.8 });
        if (!keep.frostSaid) { keep.frostSaid = true; talk('Hermes', 'The rime is coming back, on Mirror ' + k + '. Touch it before it whitens.', 'frost'); }
      }
      function puffOn(seg) {
        // it rises from the brazier nearest the span, and drifts across it from that side
        const a = seg.a, b = seg.b, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = unit(sub(b, a)), n = [-d[1], d[0]];
        let near = BLOCKS.filter((x) => /brazier/.test(x[0])).sort((x, y) => Math.hypot(x[1][0] - mid[0], x[1][1] - mid[1]) - Math.hypot(y[1][0] - mid[0], y[1][1] - mid[1]))[0];
        const side = near && ((near[1][0] - mid[0]) * n[0] + (near[1][1] - mid[1]) * n[1]) < 0 ? -1 : 1;
        const p = { x: mid[0] + n[0] * PUFF_FROM * side, y: mid[1] + n[1] * PUFF_FROM * side, vx: -n[0] * PUFF_V * side, vy: -n[1] * PUFF_V * side, age: 0, life: 2 * PUFF_FROM / PUFF_V, on: true, from: near ? near[0] : '' };
        keep.puffs.push(p);
        if (!towerSound('brazier_hiss', { volume: 0.45 })) cue('flame', { dur: 1.2 });
        if (W) view.flare = { name: p.from, t: 0 };
        if (!keep.smokeSaid) { keep.smokeSaid = true; talk('Aurelia', 'Smoke from the brazier. Just wait: the ring keeps what it has.', 'smoke'); }
      }
      // (12-12) the cold gust of Part III: it creaks and marks two glasses of the thread (three once the ring is half full) with a white
      // rim (WARN: the time to wipe what rime is already there), then blows (BLOW): the marked glasses rime over and no hand can clear
      // any glass. When it has passed she must wipe them quickly: rime left to go white freezes the glass (whitened, freeze).
      function startColdGust() {
        const g = L ? L.order.filter((k) => k !== D.cracked) : [];
        if (!g.length) return false;
        const pool = g.slice(), hit = [], n = Math.min(pool.length, heat >= 0.5 ? 3 : 2);
        while (hit.length < n) hit.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
        keep.gust = { phase: 'warn', t: 0, hit, pressed: {} };
        keep.gusts = (keep.gusts || 0) + 1;
        if (!towerSound('frost_creep', { volume: 0.55, rate: 0.7 })) cue('groan');
        cue('tick', { f: 1900, v: 0.04 });
        haptic(8);
        if (keep.gusts === 1) talk('Hermes', 'Hear that creak? A gust is coming. While it blows, keep your hands off the glass.', 'gust1');
        return true;
      }
      function stepColdGust(dt) {
        const g = keep.gust;
        if (!g) return;
        g.t += dt;
        if (g.phase === 'warn' && g.t >= GUST_WARN_S) {
          g.phase = 'blow'; g.t = 0;
          g.hit.forEach((k) => { if (!melting[k] && frost[k] < 1) grow[k] = Math.max(grow[k] || 0, GUST_RATE); });
          view.gustWind = Math.max(view.gustWind, 0.85);
          cue('whoosh', { dur: GUST_BLOW_S });
          if (!towerSound('breath', { volume: 0.4, rate: 0.7 })) cue('whoosh', { dur: 1.2 });
          haptic([10, 40, 10]);
        } else if (g.phase === 'blow' && g.t >= GUST_BLOW_S) {
          g.hit.forEach((k) => { if (grow[k] === GUST_RATE) grow[k] = GUST_AFTER; });   // (the rime it laid goes on creeping, now a hand can stop it)
          keep.gust = null; keep.t = 0; keep.next = 2.6;
          cue('bell', { f: 1760, v: 0.03, len: 0.6 });
          if (keep.gusts === 1) talk('Aurelia', 'It has passed. Now, quick: wipe the glasses it left white at the rim.', 'gust2');
        }
      }
      // a glass of the thread has gone fully white: it freezes, the ice twists it off its stand, and the ring drains to nothing.
      // Never back to Part I: she wipes it, turns it back onto its stand, and the fifteen seconds of light begin again.
      function whitened(k) {
        if (actNow() !== 3 || calm() || winning || isDone() || k === D.cracked || !(L && L.lit[k])) return;
        freeze(k);
      }
      function freeze(k) {
        keep.frozen = (keep.frozen || 0) + 1; bump('frozen'); keepHints.fail();
        keep.drain = heat > 0.001 ? heat : 0; ringFloor = 0; keep.quarter = 0; set(KEYS.ring, '0');
        if (reduced()) { heat = 0; keep.drain = 0; }
        let sgn = Math.random() < 0.5 ? -1 : 1, to = norm360(aim[k] + sgn * FREEZE_SLIP);
        if (nearDetent(k, to, 4)) { sgn = -sgn; to = norm360(aim[k] + sgn * FREEZE_SLIP); }
        aim[k] = to; if (reduced()) face[k] = to;
        view.caught[k] = null; saveFaces();
        keep.slipped = k; view.frozeT = 0; view.flash[k] = 1;
        if (!towerSound('light_dies', { volume: 0.6 })) cue('crack');
        cue('crack', { v: 0.06 }); haptic([20, 50, 20]);
        if (W && W.fx) W.fx.shake.add(0.025);
        lightFeedback('Mirror ' + k + ' froze white and twisted. The ring is cold again: wipe it, turn it back.', 'error');
        if (keep.frozen === 1) talk('Hermes', 'It froze, and the ice twisted the glass. The ring is cold. Wipe it, turn it back, and we begin again.', 'froze1');
        if (keep.frozen === 2) talk('Aurelia', 'Wipe the rims the moment the gust has passed. Not during it, and not too late.', 'froze2');
      }
      function stepKeep(dt) {
        if (actNow() !== 3 || winning) { keep.puffs.length = 0; keep.gust = null; return; }
        if (paused()) return;
        keep.puffs.forEach((p) => { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; });
        for (let i = keep.puffs.length - 1; i >= 0; i--) if (keep.puffs[i].age > keep.puffs[i].life) keep.puffs.splice(i, 1);
        if (calm() && keep.gust) keep.gust = null;   // (switched to play without the clock in the middle of a gust: it is gone)
        stepColdGust(dt);   // (a gust that has begun runs its course, light or none)
        const on = inGlass();
        // the light lost: to rime she let whiten (a miss), or to smoke (never a miss). Only the first is written in the panel:
        // after that its line, the status and the ring on the glass say it (12-12: the Notes' log is not flooded)
        if (keep.wasOn && !on && L && L.end) {
          if (L.end.type === 'frost') {
            keep.lost = (keep.lost || 0) + 1; bump('lost'); keepHints.fail();
            if (keep.lost === 1) lightFeedback('Frost took the light on Mirror ' + L.end.name + '. Touch the glass before it turns white.', 'error');
            if (keep.lost === 1) talk('Hermes', 'Mirror ' + L.end.name + ' has gone white at the rim. Wipe it, Silvia, before the whole glass freezes.', 'lost1');
            if (keep.lost === 3) talk('Aurelia', 'Watch the glasses, not the shelf. The rime always starts at the rim.', 'lost3');
          } else if (L.end.type === 'block' && L.end.name === 'puff') lightFeedback('A puff of smoke crosses the thread. Wait: it passes.', '');
        }
        if (on && !keep.wasOn) {
          if (keep.slipped) { keep.slipped = ''; lightFeedback('The light is back in the glass. The ring starts again.', 'ok'); }
          else if (keep.quarter > 0) lightFeedback('The light is back in the glass.', 'ok', true);
        }
        keep.wasOn = on;
        if (!on) return;   // the cold comes only while the light is in the glass: she is never pushed while she sets it again
        if (calm()) {
          // without the clock: one rime a quarter, and it waits for her (no smoke, no gusts, and a white glass never freezes)
          if (keep.calmQ !== keep.quarter && heat - keep.quarter / 4 > 0.08) { const g = threadGlasses(); if (g.length) { keep.calmQ = keep.quarter; frostOn(g[Math.floor(Math.random() * g.length)]); } }
          return;
        }
        if (keep.gust || keep.drain > 0) return;   // (nothing else comes while a gust does, or while the ring drains)
        keep.t += dt;
        if (keep.t < keep.next) return;
        keep.t = 0; keep.next = (3 + Math.random() * 1.5) * (1 - 0.3 * heat);
        let kind = KEEP_PATTERN[keep.n % KEEP_PATTERN.length]; keep.n++;
        if (kind === 'gust') { if (startColdGust()) return; kind = 'frost'; }
        const g = threadGlasses().filter((k) => k !== keep.last);
        if (kind === 'frost' && !g.length) kind = 'smoke';
        if (kind === 'frost') {
          const k = g[Math.floor(Math.random() * g.length)]; keep.last = k; frostOn(k);
          if (heat >= 0.75) { const g2 = g.filter((x) => x !== k); if (g2.length) frostOn(g2[Math.floor(Math.random() * g2.length)]); }
        } else if (L.segs.length) puffOn(L.segs[Math.floor(Math.random() * L.segs.length)]);
      }

      // ---- The founders' lamp (hub/js/relic-use.js): an advantage, never a door ----
      const RU = () => window.RelicUse;
      const hasLamp = () => !!(RU() && RU().has('founders_lamp')) && !lampLit();
      function lightLamp() {
        set(KEYS.lamp, 'lit');
        if (!towerSound('brazier_hiss', { volume: 0.3 })) cue('flame', { dur: 1.4 });
        say('The founders’ lamp. Look, Silvia: every mote of dust is a small star.', true);
        lightFeedback('🪔 The lamp shows the whole beam, and its warmth slows the rime.', 'ok');
        render();
      }
      function askLamp() {
        const ru = RU();
        if (!ru || ru.isOpen() || !slitDone() || isDone() || lampLit()) return;
        ru.ask({
          ask: 'The thread is thin. Something that shows the dust would show the light. What do we have, Silvia?',
          want: 'founders_lamp',
          wrong: {
            signal_mirror: 'One more mirror? The room has seven, and six of them are sound.',
            servant_spectacles: 'His spectacles show everything twice. One thread is hard enough to follow.',
            spyglass_lens: 'A lens gathers light. I need to see where it already is.',
            flint_tinder: 'A spark lasts a blink. I need a flame that stays.'
          },
          cancel: 'We can follow it without',
          onRight: () => {
            ru.spend('founders_lamp', { tag: 'LEFT BURNING IN THE COLD DOME', lore: 'Aurelia filled it from the oil the Ashes left by their braziers, and Hermes set it on the floor by the pier of the telescope. Its low flame showed the dust in the air, and the thread of Polaris with it, and kept the rime slow on the glasses.' }, lightLamp);
          }
        });
      }
      if (window.RelicUse) window.RelicUse.register('founders_lamp', () => { if (modal.style.display === 'none' || !slitDone() || isDone() || lampLit()) return false; RU().spend('founders_lamp', { tag: 'LEFT BURNING IN THE COLD DOME' }, lightLamp); return true; });

      // ---- What the Ashes and the years left behind (optional; each is one line, and is kept) ----
      const FINDS = {
        walnut: { name: 'A cracked walnut', label: 'Look by the east brazier', who: 'Hermes', line: 'A walnut, cracked cleanly in two, the halves side by side. Someone was eating here, not burning.' },
        lapis: { name: 'A blue thumbprint', label: 'Look at the edge of the shelf', who: 'Aurelia', line: 'That is my thumb. Lapis lazuli. I opened this shelf with wet paint on my hand, the day of the fire.' },
        // (13-12, Pope-E) his note on the shelf, and his seal of soot on the back of every mirror the Ashes turned to the wall
        ashnote: { name: 'A note sealed with ash', label: 'Look at the note on the shelf', who: 'Hermes', line: 'A note on the shelf, sealed ⊖ in soot: “Bring the light. The key reads by it.” The mirrors’ backs wear the same seal.' }
      };
      function find(id) {
        const f = FINDS[id];
        if (!f || (cine && cine.active)) return;
        const l = finds(), first = l.indexOf(id) < 0;
        if (first) { l.push(id); set(KEYS.finds, JSON.stringify(l)); cue('paper'); }
        if (id === 'ashnote' && window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('dome_note');
        subtitle(f.who + ': “' + f.line + '”', 6, 'act');
        if (id === 'walnut' || id === 'ashnote') say(f.line); else say('Aurelia has her hand on the edge of the shelf. She does not take it away.');
        if (W) view.findFlash[id] = 1;
        paintFinds();
      }

      // ---- The end ----
      let justWon = false, rewardTimer = 0;
      function completeStation() {
        set(KEYS.done, 'true');
        saveFaces();
        const s = stats(); if (!s.wonAt) { s.wonAt = Date.now(); s.way = L ? L.order.slice() : D.route.slice(); set(KEYS.stats, JSON.stringify(s)); }
        justWon = true;
        if (!towerSound('shelf_unlock', { volume: 0.8 })) { cue('tick', { f: 820, v: 0.12 }); setTimeout(() => cue('tick', { f: 640, v: 0.1 }), 260); setTimeout(() => cue('stone', { dur: 1.5 }), 520); }
        setTimeout(() => { if (!towerSound('case_open', { volume: 0.7 }) && !cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }, 1700);
        lightFeedback('The lock ticks twice. The shelf is open.', 'ok'); feedbackTo(el.keepFeedback, 'The lock ticks twice. The shelf is open.', 'ok');
        say('Fifty-five years, and it ticked like a watch. Aurelia has her chart case in both hands.');
        haptic([18, 240, 18]);
        if (el.subtitle) { clearTimeout(subtitle.t); el.subtitle.classList.remove('is-on'); }   // nothing is said over the lock
        clearTimeout(completeStation.t); completeStation.t = setTimeout(() => hush(false), 1700);   // the music comes back as the door swings
        sceneWin();
        applyVictory();
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        if (modal.style.display !== 'none') {
          clearTimeout(rewardTimer);
          if (reduced() || !W || !cine) rewardTimer = setTimeout(rewardOrBonus, 2600);
        }
      }
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Cold Dome', className: 'colddome-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 21 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      // the room from above, as the page draws it, with the way her light went
      function rewardMap() {
        const way = (stats().way || D.route).filter((k) => M[k]);
        const X = (x) => (60 + x * 5).toFixed(1), Y = (y) => (60 - y * 5).toFixed(1);
        const pts = [[0, 9.6]].concat(way.map((k) => M[k])).concat([D.shelf]);
        let s = '<svg viewBox="0 0 120 120" style="width:100%;max-width:300px;display:block;margin:0 auto" role="img" aria-label="The room from above. The light went from the slit to Mirror ' + way.join(', then Mirror ') + ', and into the burning-glass.">';
        s += '<circle cx="60" cy="60" r="51" fill="#0b1226" stroke="#c9a24a" stroke-width="1.4"/><path d="M57 9.500h6" stroke="#dbeafe" stroke-width="2.4"/>';
        BLOCKS.forEach((b) => { s += '<circle cx="' + X(b[1][0]) + '" cy="' + Y(b[1][1]) + '" r="' + (b[1][2] * 5).toFixed(1) + '" fill="' + (b[0] === 'pier' ? '#39415c' : '#3a2a22') + '" stroke="#6b7394" stroke-width="0.6"/>'; });
        if (gustDone()) s += '<rect x="' + (parseFloat(X(LADDER_TO[0])) - 3.6) + '" y="' + (parseFloat(Y(LADDER_TO[1])) - 1.4) + '" width="7.2" height="2.8" rx="0.6" fill="#5a3d22" stroke="#c9a24a" stroke-width="0.5" transform="rotate(44 ' + X(LADDER_TO[0]) + ' ' + Y(LADDER_TO[1]) + ')"/>';   // the observing ladder, where the gust left it
        s += '<path class="colddome-rw-way" pathLength="1" d="' + pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1])).join(' ') + '" fill="none" stroke="#dbeafe" stroke-width="1.6" stroke-linejoin="round"/>';
        NAMES.forEach((k) => {
          const on = way.indexOf(k) >= 0;
          s += '<circle cx="' + X(M[k][0]) + '" cy="' + Y(M[k][1]) + '" r="3.4" fill="' + (on ? '#fde68a' : '#232a44') + '" stroke="' + (k === D.cracked ? '#8a93b0' : '#c9a24a') + '" stroke-width="0.8"' + (k === D.cracked ? ' stroke-dasharray="1.2 1"' : '') + '/>'
            + '<text x="' + X(M[k][0]) + '" y="' + (parseFloat(Y(M[k][1])) - 5).toFixed(1) + '" text-anchor="middle" font-size="5.4" font-family="Cinzel, serif" fill="' + (on ? '#fde68a' : '#8a93b0') + '">' + k + '</text>';
        });
        s += '<rect x="' + (parseFloat(X(D.shelf[0])) - 3) + '" y="' + (parseFloat(Y(D.shelf[1])) - 3) + '" width="6" height="6" fill="#fde68a" stroke="#7a5a1c" stroke-width="0.8"/>';
        s += '<text x="60" y="6.500" text-anchor="middle" font-size="5" font-family="Cinzel, serif" fill="#dbeafe">N</text></svg>';
        return s;
      }
      // after the win: the bonus game of the QR on the page “The Cold Dome” (a card in the window; the reward waits behind it)
      function rewardOrBonus() {
        const go = () => {
          if (modal.style.display === 'none') return;
          const api = window.EclipseS29Descent;
          if (!api || api.isDone()) { showReward(); return; }
          api.showBridge({ modal, onSkip: showReward, onDone: showReward });
        };
        if (window.EclipseS29Descent) { go(); return; }
        const sc = document.createElement('script');
        sc.src = './hub/js/stations/s29-frozen-descent.js';
        sc.onload = go; sc.onerror = showReward;
        (document.body || document.head).appendChild(sc);
      }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none') return;
        const num = (k) => parseInt(get(k) || '0', 10) || 0;
        const s = stats(), turns = s.turns || 0, deaths = s.deaths || 0, lost = s.lost || 0, wipes = s.wipes || 0, notes = domeHints.level() + lightHints.level() + keepHints.level(), way = (s.way || D.route);
        const got = finds();
        if (window.EclipseGlyphCard) window.EclipseGlyphCard.grant('A', 's29');
        const blocks = [{ label: 'In the shelf', lines: ['A case of tin with brass caps and a leather strap, scorched along one side.', 'Aurelia carried it out of the fire in 1971. Nobody has opened it since.'] }];
        if (got.length) blocks.push({ label: 'What the room kept', lines: got.map((id) => (id === 'walnut' ? 'By the east brazier: a walnut cracked cleanly in two, the halves side by side.' : id === 'ashnote' ? 'On the shelf, sealed ⊖ in soot: “Bring the light. The key reads by it.”' : 'On the edge of the shelf: a thumbprint in lapis lazuli. Aurelia’s, from 1971.')) });
        if (lampLit()) blocks.push({ label: 'The satchel gave', lines: ['The Founders’ Lamp burns on by the pier of the telescope. It stays in the dome.'] });
        blocks.push({ label: 'Up the terrace stair', lines: ['A lamp is burning. Someone waits there with the Astrolabe, and has not moved.'] });
        reward.show({
          kicker: 'Station 29 · The Cold Dome', title: 'The Shelf Is Open',
          sub: 'One thread of starlight, carried across a dark room from glass to glass.',
          mapLabel: 'The way of the light', map: rewardMap(),
          stats: [[way.length, 'mirror carried the light', 'mirrors carried the light'], [turns, 'turn of a mirror', 'turns of the mirrors'], [wipes, 'glass wiped of rime while the ring filled', 'glasses wiped of rime while the ring filled'], [notes, 'note from Hermes', 'notes from Hermes']],
          flawless: deaths === 0 && lost === 0 && notes === 0 && num('order_hint_s29-light_fails') === 0 ? '✦ Not one thread of light lost on the way ✦' : '',
          glyph: window.EclipseGlyphCard && window.EclipseGlyphCard.html && window.EclipseGlyphCard.html('A') ? 'A' : '',
          relics: [{ id: CASE.id, img: relicImgOk ? './' + CASE.image : BLANK_IMG, name: 'The Chart Case', desc: 'Tin and brass, scorched along one side', isNew: justWon }]
            .concat(localStorage.getItem('order_s29_descent_completed') === 'true' ? [{ id: 'courier_sled_bell', img: './assets/items/item_courier_sled_bell.svg', name: 'The Courier’s Silver Sled-Bell', desc: 'Bonus relic · won in The Frozen Descent', isNew: justWon }] : []),
          blocks,
          next: 'Next · Hermes on the Field Wire', stay: 'Stay in the dome'
        });
      }
      function leaveForWire() {
        closeDomeModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') { try { window.switchMapPath('peaks', true); } catch (e) {} }
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ The chart case is in your satchel ✦ Hermes is waiting for you on the Field Wire.');
        };
        const relic = (window.SATCHEL_RELICS && window.SATCHEL_RELICS[CASE.id]) || (typeof window.getRelicCard === 'function' && window.getRelicCard(CASE.id)) || null;
        // the card of the case opens only once its definition (and its photograph) are in the satchel's list
        if (justWon && relic && typeof window.openItemAcquiredModal === 'function') { justWon = false; setTimeout(() => window.openItemAcquiredModal(relic, go), 260); }
        else { justWon = false; go(); }
      }
      function applyVictory() {
        if (el.victoryText) el.victoryText.textContent = 'Polaris caught between two squalls, her thread carried round the ladder and held in the burning-glass. The shelf he shut in 1971 is open.';
      }

      // ---- The printed page, and the photograph of the case: both arrive later, and the room does without them until then ----
      const BLANK_IMG = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
      let relicImgOk = false, pageOk = false, artAsked = false;
      function askArt() {
        if (artAsked) return;
        artAsked = true;
        const a = new Image();
        a.onload = () => { relicImgOk = true; if (el.relicImg) { el.relicImg.src = a.src; el.relicImg.hidden = false; } };
        a.src = './' + CASE.image;
        const b = new Image();
        b.onload = () => { pageOk = true; if (el.pageRow) el.pageRow.hidden = false; };
        if (window.TowerDome && window.TowerDome.art && window.TowerDome.art.pages) b.src = PAGE_IMG;   // asked for only once the page is in the Hub
      }
      // the printed sheet on the screen (hub/js/page-viewer.js): the face of the room, and its back, Aurelia's "The Bridge"
      let pageView = null;
      function closePage() { if (pageView && window.JournalPageViewer) window.JournalPageViewer.close(); }
      function openPage() {
        if (!pageOk || pageView || !window.JournalPageViewer) return;
        cue('paper');
        pageView = window.JournalPageViewer.open({ faces: [{ src: PAGE_IMG, title: 'The Cold Dome', label: 'Front' }, { src: PAGE_BACK_IMG, title: 'The Bridge', label: 'Back' }],
          onClose: () => { pageView = null; } });
      }
      if (el.page) el.page.addEventListener('click', openPage);

      // ---- The panel ----
      function paintPicks() {
        if (!el.picks) return;
        Array.prototype.forEach.call(el.picks.children, (b) => {
          const k = b.getAttribute('data-mirror'), on = k === sel;
          b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on));
          b.classList.toggle('is-lit', !!(L && L.lit[k]));
          const white = slitDone() && !isDone() && frost[k] > FROST_HOLDS, creeping = slitDone() && !isDone() && grow[k] > 0 && !white;
          b.classList.toggle('is-frost', white); b.classList.toggle('is-rime', creeping);
          b.classList.toggle('is-gust', !!(keep.gust && keep.gust.hit.indexOf(k) >= 0) && !isDone());   // (12-12) marked by the coming gust
          b.setAttribute('aria-label', 'Mirror ' + k + (k === D.cracked ? ', its glass is broken' : white ? ', white with frost: press to wipe it' : creeping ? ', frost is creeping over it: press to wipe it' : '') + ' (key ' + (NAMES.indexOf(k) + 1) + ')');
        });
        if (marks) marks.stands.forEach((m) => { m.node.classList.toggle('is-sel', m.name === sel && slitDone() && !isDone()); });
      }
      function paintFinds() {
        if (!marks) return;
        const got = finds();
        marks.finds.forEach((f) => f.node.classList.toggle('is-found', got.indexOf(f.id) >= 0));
      }
      function render() {
        const done = isDone(), lightOn = slitDone(), act = actNow();
        domeHints.refresh(); lightHints.refresh(); keepHints.refresh();
        // the three steps of the panel: each stays (done) once the next is shown; Part III takes the mirrors' tools with it
        if (el.domeStep) el.domeStep.style.display = done ? 'none' : '';
        if (el.lightStep) el.lightStep.style.display = lightOn && !done ? '' : 'none';
        if (el.keepStep) el.keepStep.style.display = act === 3 ? '' : 'none';
        if (el.lightTools && el.keepTools) {
          const home = act === 3 ? el.keepTools : el.lightStep;
          if (el.lightTools.parentNode !== home) { const before = act === 3 ? null : el.lightFeedback; home.insertBefore(el.lightTools, before && before.parentNode === home ? before : null); }
        }
        [el.domeLeft, el.domeRight, el.domeHold].forEach((b) => { if (b) b.disabled = lightOn; });
        paintHold(); paintCalm();
        if (el.calm) el.calm.hidden = done;
        [el.turnL, el.turnR, el.fineL, el.fineR].forEach((b) => { if (b) b.disabled = done || !lightOn; });
        if (el.lamp) el.lamp.hidden = !(lightOn && !done && hasLamp());
        if (el.plan) { el.plan.hidden = !lightOn; el.plan.setAttribute('aria-pressed', String(planView)); el.plan.textContent = planView ? '◪ Back into the room' : '▽ Look from above'; }
        if (el.chain) el.chain.textContent = lightOn ? chainText() : '';
        if (el.hint) {
          const hint = done ? '' : act === 3 ? (keepHints.level() >= 2 ? '✦ Aurelia: he kept a cloth for the glasses, and never watched the shelf.' : '')
            : lightOn && lightHints.level() >= 2 ? '✦ Aurelia: he set the burning-glass on Mirror V. It looks nowhere else.'
            : !lightOn && domeHints.level() >= 2 ? '✦ Aurelia: every night the slit stood over the first mirror.' : '';
          el.hint.style.display = hint ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        paintPicks(); paintFinds(); statusLine();
        guideKey = ''; guideTick();
      }

      // ---- (11-12, clear game: clear-ui.js) what to do now: one line in the panel and in Notes, the hints unlocked so far, and a
      //      coach mark on the real thing to touch while that is what she has to do (or after a while with nothing done). The ghost
      //      hand keeps its first turn: no coach mark while it shows. ----
      const GOAL = 'Turn the dome to Polaris, carry her light from mirror to mirror into the burning-glass, and keep it there.';
      const lastGlass = () => { if (!L || !L.order.length) return 'I'; const o = L.order.filter((k) => k !== D.cracked); return o[o.length - 1] || 'I'; };
      // a glass of the thread the rime is coming back to (or has taken): the one to touch now
      const rimeGlass = () => { if (!L) return ''; const o = L.order.filter((k) => k !== D.cracked); for (let i = 0; i < o.length; i++) if (frost[o[i]] > FROST_HOLDS || grow[o[i]] > 0) return o[i]; return ''; };
      function nowLine() {
        if (isDone()) return 'Done! The shelf is open: the chart case is yours.';
        const a = actNow();
        if (a === 1) {
          if (get(DOME_KEY) !== 'true') return 'Press on the dome and drag it sideways: turn its slit to the gold N.';
          if (Math.abs(slit) < 12) return skyQ() > 0.5 ? 'Snow in the slit. Keep holding the dome on the N until the sky clears.' : 'Clear sky! Hold the slit on the N: Polaris drops in.';
          return 'Drag the dome round until its slit is on the gold N.';
        }
        const e = L && L.end, k = lastGlass();
        if (a === 3) {
          // (12-12) one steady line while the light is in the glass: the rime and the gusts that come and go are shown on the scene
          // (the rims, the ring, the status, the coach mark), not written into the Notes' log each time
          const r = rimeGlass(), sl = keep.slipped;
          if (inGlass()) return 'Keep the light in the glass until the ring is full. Wipe the frost, but never during a gust.';
          if (sl && !(L && L.end && L.end.type === 'frost' && L.end.name !== sl)) return 'Mirror ' + sl + ' froze and twisted. Wipe it, then turn it back onto its stand.';
          if (e && e.type === 'block' && e.name === 'puff') return 'Smoke crosses the thread. Wait: it passes.';
          if (r) return 'Touch Mirror ' + r + ' to wipe the frost' + (keep.gust && keep.gust.phase === 'blow' ? ', once the gust has passed.' : '.');
          return 'Bring the light back into the burning-glass.';
        }
        if (!e) return 'Turn Mirror I to send the light on.';
        if (e.type === 'frost') return 'Touch Mirror ' + e.name + ' to clear its frost.';
        if (e.type === 'cracked') return 'Mirror III is broken. Send the light another way.';
        if (e.type === 'back') return 'Turn Mirror ' + e.name + ' round: the light hits its back.';
        if (e.type === 'tube') return 'The burning-glass takes light from Mirror V only. Bring the light to V, then turn V to it.';
        if (e.type === 'glass') return 'Hold it there.';
        if (e.type === 'block' && e.name === 'rolling_ladder') return 'The ladder blocks the light. Go round it.';
        if (e.type === 'block') return (e.name === 'puff' ? 'Smoke' : BLOCK_NAMES[e.name] ? BLOCK_NAMES[e.name].charAt(0).toUpperCase() + BLOCK_NAMES[e.name].slice(1) : 'Something') + ' blocks the beam. Turn Mirror ' + k + ' another way.';
        return 'Turn Mirror ' + k + ' until the next stand warms.';
      }
      function hintsNow() {
        const take = (h, t) => t.slice(0, h.level());
        return take(domeHints, DOME_HINT_TEXTS).concat(take(lightHints, LIGHT_HINT_TEXTS), take(keepHints, KEEP_HINT_TEXTS));
      }
      // a point of the room on the screen (viewport px), or null when it is off the stage
      const spotAt = (x, y, z, r) => { if (!W) return null; const p = stagePoint(x, y, z); return p[3] ? { x: p[2].left + p[0], y: p[2].top + p[1], r } : null; };
      const mirrorSpot = (k) => () => { const s = W && W.stands[NAMES.indexOf(k)]; return s ? spotAt(s.g.position.x, HM, s.g.position.z, 32) : null; };
      const domeSpot = () => { const a = 34 * RAD, b = slit * RAD; return spotAt(Math.sin(b) * Math.cos(a) * R, WH + Math.sin(a) * R, -Math.cos(b) * Math.cos(a) * R, 46); };
      let guideKey = '', idleSince = performance.now(), guideTimer = 0, guidePend = '', guidePendAt = 0, guideAct = 0;
      function guideTick() {
        const CU = window.ClearUI;
        if (!CU || !CU.on(modal) || modal.style.display === 'none') return;
        const line = nowLine(), hints = hintsNow(), key = line + '|' + actNow() + '|' + hints.length;
        if (key !== guideKey) {
          // (12-12) each line written in the panel goes into the Notes' log (and its count): a line is written once it has held for a
          // moment, so the light flickering through two or three states under a turning hand writes one line, not three. A new part,
          // the end, or an empty panel are written at once.
          const now = performance.now(), act = actNow();
          if (key !== guidePend) { guidePend = key; guidePendAt = now; }
          if (act !== guideAct || isDone() || !(el.dispatch && el.dispatch.textContent) || now - guidePendAt >= 900) {
            guideKey = key; guideAct = act;
            if (el.dispatch) el.dispatch.textContent = line;
            CU.notes(modal, { goal: GOAL, now: line, hints });
          }
        }
        const idle = performance.now() - idleSince, a = actNow();
        let c = null;
        if (isDone() || winning || paused() || view.ghostOn || view.grab || view.phase === 'shelf') c = null;
        else if (a === 1) {
          const pushed = get(DOME_KEY) === 'true';
          if (!W) { if (!pushed) c = { id: 'dome-btn', text: 'Push the dome round', side: 'top', target: el.domeRight }; }
          else if (!pushed) { if (view.ghostRuns >= 1 || idle > 12000) c = { id: 'dome-push', text: 'Press on the dome and push it round', side: 'bottom', target: domeSpot }; }
          else if (Math.abs(slit) < 12 && skyQ() > 0.5 && !brake) c = { id: 'dome-hold', text: 'Hold it here until the snow passes', side: 'bottom', target: domeSpot };
          else if (Math.abs(slit) >= 12 && idle > 12000 && marks) c = { id: 'dome-north', text: 'Bring the slit round to N', side: 'bottom', target: marks.north };
        } else if (W && view.phase === 'room' && view.homeT > HOME_S + 2.2) {
          const e = L && L.end, k = lastGlass();
          if (a === 3) {
            const r = rimeGlass(), g = keep.gust, sl = keep.slipped;
            if (g && g.phase === 'blow') c = { id: 'gust-blow', text: 'A gust! Hands off until it passes', side: 'top', target: mirrorSpot(g.hit[0]) };
            else if (g) c = { id: 'gust-warn' + (r || ''), text: r ? 'A gust is coming: wipe it now' : 'A gust is coming', side: 'top', target: mirrorSpot(r || g.hit[0]) };
            else if (sl && !inGlass() && L && L.lit[sl] && !(L.end && L.end.type === 'frost' && L.end.name !== sl)) c = { id: 'slip' + sl + (frost[sl] > FROST_HOLDS ? 'w' : 't'), text: frost[sl] > FROST_HOLDS ? 'Wipe it, then turn it back' : 'Turn it back onto its stand', side: 'top', target: mirrorSpot(sl) };
            else if (r) c = { id: 'rime' + r, text: frost[r] > FROST_HOLDS ? 'Touch it to wipe the frost' : 'Touch it before it whitens', side: 'top', target: mirrorSpot(r) };
            else if (!inGlass() && !(e && e.type === 'block' && e.name === 'puff') && idle > 8000) c = { id: 'back' + k, text: 'Turn it back to the burning-glass', side: 'top', target: mirrorSpot(k) };
          } else if (e && e.type === 'frost') {
            // the ghost hand shows the first touch on Mirror I three times before the ring takes over
            if (e.name !== 'I' || view.ghostRuns >= 3 || idle > 12000) c = { id: 'frost' + e.name, text: 'Touch the glass to clear the frost', side: 'top', target: mirrorSpot(e.name) };
          } else if (get(GESTURE_KEY) !== 'true' && k === 'I') {
            if (view.ghostRuns >= 3 || idle > 12000) c = { id: 'turnI', text: 'Press on the mirror and turn it', side: 'top', target: mirrorSpot('I') };
          } else if (e && e.type !== 'glass' && (idle > 12000 || (e.type !== 'stand' && e.type !== 'lost' && idle > 8000))) {
            c = { id: 'turn' + k, text: e.type === 'block' && e.name === 'rolling_ladder' ? 'Send the light round the ladder' : 'Turn Mirror ' + k + ': the next stand warms', side: 'top', target: mirrorSpot(k) };
          }
        }
        if (c) CU.coach(modal, c); else if (CU.coachId(modal)) CU.uncoach(modal);
      }
      ['pointerdown', 'keydown', 'wheel'].forEach((ev) => modal.addEventListener(ev, () => { idleSince = performance.now(); }, { passive: true }));
      if (el.picks) NAMES.forEach((k, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'colddome-pick'; b.setAttribute('data-mirror', k); b.textContent = k;
        b.setAttribute('aria-label', 'Mirror ' + k + (k === D.cracked ? ', its glass is broken' : '') + ' (key ' + (i + 1) + ')');
        b.addEventListener('click', () => select(k, false, true));
        el.picks.appendChild(b);
      });
      const hold = (btn, fn) => {   // a press turns once; a press that is held keeps turning
        if (!btn) return;
        let t = 0, r = 0;
        const stop = () => { clearTimeout(t); clearInterval(r); };
        btn.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; stop(); t = setTimeout(() => { r = setInterval(fn, 90); }, 380); });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((ev) => btn.addEventListener(ev, stop));
        btn.addEventListener('click', fn);
      };
      hold(el.turnL, () => turnBy(sel, -2)); hold(el.turnR, () => turnBy(sel, 2));
      hold(el.fineL, () => turnBy(sel, -0.5)); hold(el.fineR, () => turnBy(sel, 0.5));
      hold(el.domeLeft, () => pushDome(-1)); hold(el.domeRight, () => pushDome(1));
      if (el.domeHold) el.domeHold.addEventListener('click', holdDome);
      // 🕰 Play without the clock: no wind on the dome (the snow clears for her over the north), no smoke, and a ring that never cools
      function paintCalm() {
        if (!el.calm) return;
        el.calm.setAttribute('aria-pressed', String(calm()));
        el.calm.textContent = calm() ? '🕰 Without the clock · on' : '🕰 Play without the clock';
      }
      if (el.calm) el.calm.addEventListener('click', () => {
        set(KEYS.calm, calm() ? 'false' : 'true');
        cue('click');
        if (calm()) keep.puffs.length = 0;
        paintCalm(); render();
      });
      if (el.lamp) el.lamp.addEventListener('click', askLamp);
      const homePitch = () => (W && W.camera.aspect < 1 ? 62 : 48);   // a tall stage looks down more steeply, so the round fills it
      function setPlan(on) {
        planView = !!on && slitDone();
        if (W) { W.cam.tPitch = planView ? 89.2 : homePitch(); W.cam.tYaw = 0; }
        cue('click');
        render();
      }
      if (el.plan) el.plan.addEventListener('click', () => setPlan(!planView));

      // ---- The room in 3D. One pace is U metres; the page's x (east) is the world's x, its y (north) is -z ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const U = 0.7, R = D.R * U, WH = 2.6, HM = 1.25, ALT = 50 * RAD;
      const wx = (x) => x * U, wz = (y) => -y * U;
      const SHELF_N = unit(sub(M[D.tube], D.shelf));                 // the way the burning-glass looks (page)
      const STAR = [0, Math.sin(ALT), -Math.cos(ALT)];               // toward Polaris (world)
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0, marks = null, ghost = null;
      let stillRun = null;   // reduced motion: a film's lines over a still frame (EclipsePaint.still)
      const view = { grab: null, hover: null, caught: {}, flash: {}, findFlash: {}, judgeT: 0, threadT: 9, homeT: 9, winT: -1, phase: '', openT: 0,
        ghostT: -1, ghostRuns: 0, ghostOn: false, outside: false, endTimers: [], domeYaw: 0, swayT: 0, near: null, starT: 99, wiped: null, wipeT: 99, cedar: false, rimeSaid: false, notches: 0, note: 0 };

      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.stage3d) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.stage3d, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.06; }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene();
        scene.background = new T.Color(0x03050c);
        scene.fog = new T.Fog(0x070b18, 60, 260);
        const camera = new T.PerspectiveCamera(45, 16 / 10, 0.08, 260);
        const paint = SC.paint();
        const rnd = P.rng ? P.rng(2929) : Math.random;
        const TAU = Math.PI * 2;
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const starTex = P.canvasTex(128, 128, (g, w) => {
          const c = w / 2, gr = g.createRadialGradient(c, c, 0, c, c, c);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
          g.globalCompositeOperation = 'lighter';
          [[1, 0], [0, 1], [0.7, 0.7], [-0.7, 0.7]].forEach(([dx, dy], i) => {
            const lg = g.createLinearGradient(c - dx * c, c - dy * c, c + dx * c, c + dy * c);
            lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,' + (i < 2 ? 0.9 : 0.35) + ')'); lg.addColorStop(1, 'rgba(255,255,255,0)');
            g.strokeStyle = lg; g.lineWidth = i < 2 ? 2.2 : 1.2; g.beginPath(); g.moveTo(c - dx * c, c - dy * c); g.lineTo(c + dx * c, c + dy * c); g.stroke();
          });
        });
        const glow = (color, op, tex) => new T.Sprite(new T.SpriteMaterial({ map: tex || glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false }));
        const solid = (geo, mat, x, y, z, parent, noShadow) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !noShadow; m.receiveShadow = true; (parent || scene).add(m); return m; };
        const rep = (t, rx, ry) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t; };

        // ---- Night: the blue of the snow outside, a little moon through the slit, the embers of the Ashes ----
        const hemi = new T.HemisphereLight(0x6078c0, 0x100c0a, 0.4); scene.add(hemi);
        const moon = new T.DirectionalLight(0x9fb4ee, 0.5);
        moon.position.set(-5, 15, 7); moon.target.position.set(0, 0, 0);
        moon.castShadow = true; moon.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
        Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
        moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
        scene.add(moon); scene.add(moon.target);

        // ---- The sky the slit opens on: a deep blue going to the last ember of dusk at the rim of the world, and the stars ----
        const skyTex = P.canvasTex(8, 256, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, 0, h);
          gr.addColorStop(0, '#02040c'); gr.addColorStop(0.3, '#060d24'); gr.addColorStop(0.44, '#122250'); gr.addColorStop(0.49, '#3a3f6a'); gr.addColorStop(0.505, '#6b4a52'); gr.addColorStop(0.53, '#141a30'); gr.addColorStop(1, '#05070e');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
        });
        const sky = new T.Mesh(new T.SphereGeometry(180, 24, 24), new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false }));
        sky.renderOrder = -10; scene.add(sky);
        const starAt = (bearDeg, altDeg, r) => { const a = altDeg * RAD, b = bearDeg * RAD; return [Math.sin(b) * Math.cos(a) * r, Math.sin(a) * r, -Math.cos(b) * Math.cos(a) * r]; };
        const starSets = [[lowPower ? 500 : 900, 1.6, 0.75], [lowPower ? 80 : 150, 2.8, 0.95]].map(([n, size, op]) => {
          const pos = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) {
            let b, a;
            do { b = rnd() * 360; a = Math.asin(rnd()) / RAD; } while (Math.hypot(norm180(b) * Math.cos(a * RAD), a - 50) < 13 || a < 3);   // nothing near Polaris: she stands alone
            const p = starAt(b, a, 150); pos[i * 3] = p[0]; pos[i * 3 + 1] = p[1]; pos[i * 3 + 2] = p[2];
          }
          const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
          const pts = new T.Points(geo, new T.PointsMaterial({ map: glowTex, color: 0xdfe8ff, size, sizeAttenuation: false, transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false }));
          pts.frustumCulled = false; scene.add(pts);
          return pts;
        });
        const polaris = glow(0xdcebff, 1, starTex);
        polaris.position.set(STAR[0] * 150, STAR[1] * 150, STAR[2] * 150); polaris.scale.set(13, 13, 1); polaris.material.depthTest = true;
        scene.add(polaris);

        // ---- Textures of the room: cut stone with frost and carved mortar relief, honed alpine flagstones with brass rose, hammered brass & patinated copper ----
        const masonryKit = SC.tex.masonry(29, 8, 6);
        const brassKit = SC.tex.metal('brass', 29);
        const bronzeKit = SC.tex.metal('bronze', 31);
        const ironKit = SC.tex.metal('iron', 29);
        const copperKit = SC.tex.patinatedCopper(29);
        const snowTex = SC.tex.snow(29);
        const alpineTex = SC.tex.alpineRock(29);
        const walnutTex = SC.tex.wood(0x4a3524, 29);
        const cedarTex = SC.tex.wood(0x3a2012, 31);
        const leatherTex = SC.tex.leather(0x3a2416, 29);

        const stoneTex = P.canvasTex(512, 512, (g, w) => {
          const rows = 8, per = 6, bh = w / rows, bw = w / per;
          g.fillStyle = '#252a3a'; g.fillRect(0, 0, w, w);
          for (let row = 0; row < rows; row++) for (let k = -1; k <= per; k++) {
            const x = k * bw + (row & 1) * bw / 2, y = row * bh, t = rnd();
            g.fillStyle = 'rgb(' + Math.round(64 + t * 28) + ',' + Math.round(70 + t * 28) + ',' + Math.round(92 + t * 30) + ')';
            g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
            g.fillStyle = 'rgba(225,235,255,0.22)'; g.fillRect(x + 2, y + 2, bw - 4, 3);
            g.fillStyle = 'rgba(10,12,24,0.34)'; g.fillRect(x + 2, y + bh - 6, bw - 4, 4);
          }
          for (let i = 0; i < 2800; i++) { g.fillStyle = (rnd() < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.03 + rnd() * 0.06) + ')'; g.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 2, 1 + rnd() * 2); }
          for (let i = 0; i < 16; i++) {   // rime in the joints and on the cold faces
            const x = rnd() * w, y = rnd() * w, rad = 30 + rnd() * 70, gr = g.createRadialGradient(x, y, 2, x, y, rad);
            gr.addColorStop(0, 'rgba(220,232,255,0.22)'); gr.addColorStop(1, 'rgba(220,232,255,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          }
        });
        const stoneBump = masonryKit.bump.clone(); stoneBump.needsUpdate = true; rep(stoneBump, 9, 1.1);
        const stoneOutBump = masonryKit.bump.clone(); stoneOutBump.needsUpdate = true; rep(stoneOutBump, 7, 2.2);

        const floorTex = P.canvasTex(1024, 1024, (g, w) => {
          const c = w / 2, k = c / (R + 0.3);   // pixels per metre
          g.fillStyle = '#20242e'; g.fillRect(0, 0, w, w);
          // rings of honed alpine flagstones round the pier
          for (let ring = 0; ring < 9; ring++) {
            const r0 = ring * 0.82 * k, r1 = (ring + 1) * 0.82 * k, n = Math.max(6, Math.round(ring * 6.2 + 5)), off = rnd() * TAU;
            for (let i = 0; i < n; i++) {
              const a0 = off + i * TAU / n, a1 = off + (i + 1) * TAU / n, t = rnd();
              g.fillStyle = 'rgb(' + Math.round(52 + t * 24) + ',' + Math.round(58 + t * 24) + ',' + Math.round(76 + t * 26) + ')';
              g.beginPath(); g.arc(c, c, r1 - 1.6, a0 + 0.006, a1 - 0.006); g.arc(c, c, r0 + 1.6, a1 - 0.006, a0 + 0.006, true); g.closePath(); g.fill();
              g.strokeStyle = 'rgba(210,224,250,0.12)'; g.lineWidth = 1.2; g.stroke();
            }
          }
          for (let i = 0; i < 5500; i++) { g.fillStyle = (rnd() < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.03 + rnd() * 0.05) + ')'; g.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 2, 1 + rnd() * 2); }
          // the brass rose inlaid in the stone floor: N marks true north
          g.strokeStyle = 'rgba(220,178,88,0.88)'; g.lineWidth = 4.5;
          g.beginPath(); g.arc(c, c, 9.25 * U * k, 0, TAU); g.stroke();
          g.lineWidth = 1.8; g.beginPath(); g.arc(c, c, 9.0 * U * k, 0, TAU); g.stroke();
          for (let i = 0; i < 72; i++) { const a = i * TAU / 72, r0 = (i % 9 === 0 ? 8.55 : i % 3 === 0 ? 8.75 : 8.88) * U * k; g.lineWidth = i % 9 === 0 ? 3 : 1.4; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * 9.0 * U * k, c - Math.cos(a) * 9.0 * U * k); g.stroke(); }
          for (let i = 0; i < 8; i++) {
            const a = i * TAU / 8, r0 = 2.5 * U * k, r1 = (i % 2 ? 5.2 : 8.4) * U * k;
            g.strokeStyle = 'rgba(220,178,88,' + (i % 2 ? 0.34 : 0.56) + ')'; g.lineWidth = i % 2 ? 1.6 : 2.8;
            g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); g.stroke();
          }
          g.fillStyle = 'rgba(245,208,118,0.96)'; g.font = '600 ' + Math.round(0.8 * k) + 'px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('N', c, c - 9.72 * U * k + 0.42 * k);
          g.font = '600 ' + Math.round(0.5 * k) + 'px Cinzel, Georgia, serif'; g.fillStyle = 'rgba(220,178,88,0.74)';
          g.fillText('S', c, c + 9.4 * U * k - 0.3 * k); g.fillText('E', c + 9.4 * U * k - 0.3 * k, c); g.fillText('W', c - 9.4 * U * k + 0.3 * k, c);
          // snow blown in through the slit and west threshold
          const snow = (bx, by, rad, op) => { const x = c + bx * U * k, y = c - by * U * k, gr = g.createRadialGradient(x, y, 1, x, y, rad * U * k); gr.addColorStop(0, 'rgba(232,240,255,' + op + ')'); gr.addColorStop(0.6, 'rgba(225,235,255,' + op * 0.5 + ')'); gr.addColorStop(1, 'rgba(225,235,255,0)'); g.fillStyle = gr; g.fillRect(x - rad * U * k, y - rad * U * k, rad * 2 * U * k, rad * 2 * U * k); };
          for (let i = 0; i < 26; i++) { const a = (SLIT_START + (rnd() - 0.5) * 34) * RAD, rr = 3.5 + rnd() * 6; snow(Math.sin(a) * rr, Math.cos(a) * rr, 0.5 + rnd() * 1.3, 0.16 + rnd() * 0.3); }
          for (let i = 0; i < 8; i++) snow(-9.3 + rnd() * 1.6, -0.9 + (rnd() - 0.5) * 2.2, 0.5 + rnd() * 1.0, 0.25 + rnd() * 0.3);
          for (let i = 0; i < 5; i++) snow((rnd() - 0.5) * 1.6, 8.6 + rnd() * 1.0, 0.5 + rnd() * 0.8, 0.3 + rnd() * 0.3);
          // soot round the three braziers
          BLOCKS.filter((b) => /brazier/.test(b[0])).forEach((b) => { const x = c + b[1][0] * U * k, y = c - b[1][1] * U * k, gr = g.createRadialGradient(x, y, 4, x, y, 1.5 * U * k); gr.addColorStop(0, 'rgba(8,6,6,0.75)'); gr.addColorStop(1, 'rgba(8,6,6,0)'); g.fillStyle = gr; g.fillRect(x - 2 * k, y - 2 * k, 4 * k, 4 * k); });
        });
        const floorBump = P.canvasTex(512, 512, (g, w) => {
          const c = w / 2, k = c / (R + 0.3);
          g.fillStyle = '#383838'; g.fillRect(0, 0, w, w);
          for (let ring = 0; ring < 9; ring++) {
            const r0 = ring * 0.82 * k, r1 = (ring + 1) * 0.82 * k, n = Math.max(6, Math.round(ring * 6.2 + 5)), off = ring * 1.3;
            for (let i = 0; i < n; i++) {
              const a0 = off + i * TAU / n, a1 = off + (i + 1) * TAU / n;
              g.fillStyle = '#d4d4d4';
              g.beginPath(); g.arc(c, c, r1 - 1.2, a0 + 0.008, a1 - 0.008); g.arc(c, c, r0 + 1.2, a1 - 0.008, a0 + 0.008, true); g.closePath(); g.fill();
            }
          }
        });
        const floorRough = P.canvasTex(512, 512, (g, w) => {
          const c = w / 2, k = c / (R + 0.3);
          g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, w, w);
          g.strokeStyle = '#484848'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, 9.25 * U * k, 0, TAU); g.stroke();
        });

        const domeTex = P.canvasTex(1024, 512, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, 0, h);
          gr.addColorStop(0, '#5a4826'); gr.addColorStop(0.5, '#6e5a2e'); gr.addColorStop(1, '#4a3c22');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          const nu = 18, nv = 9, pw = w / nu, ph = h / nv;
          for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
            const t = rnd();
            g.fillStyle = 'rgba(' + (t < 0.5 ? '20,14,6,' : '255,220,150,') + (0.04 + rnd() * 0.1) + ')'; g.fillRect(i * pw + 1, j * ph + 1, pw - 2, ph - 2);
            g.fillStyle = 'rgba(255,230,170,0.22)'; g.fillRect(i * pw + 1, j * ph + 1, pw - 2, 2);
            g.fillStyle = 'rgba(12,8,4,0.5)'; g.fillRect(i * pw, j * ph, pw, 1.5); g.fillRect(i * pw, j * ph, 1.5, ph);
            g.fillStyle = 'rgba(255,225,160,0.6)';
            for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(i * pw + 6 + q * (pw - 12) / 5, j * ph + 6, 1.5, 0, TAU); g.fill(); }
          }
          for (let i = 0; i < 40; i++) {
            const x = rnd() * w, y = rnd() * h, len = 20 + rnd() * 90, lg = g.createLinearGradient(x, y, x, y + len);
            lg.addColorStop(0, 'rgba(70,150,130,0.3)'); lg.addColorStop(1, 'rgba(70,150,130,0)'); g.fillStyle = lg; g.fillRect(x, y, 3 + rnd() * 8, len);
          }
          const fr = g.createLinearGradient(w / 2 - 70, 0, w / 2 + 70, 0);
          fr.addColorStop(0, 'rgba(220,232,255,0)'); fr.addColorStop(0.5, 'rgba(220,232,255,0.42)'); fr.addColorStop(1, 'rgba(220,232,255,0)');
          g.fillStyle = fr; g.fillRect(w / 2 - 70, 0, 140, h * 0.6);
          g.fillStyle = 'rgba(255,225,150,0.75)'; g.fillRect(w / 2 - 33, 0, 5, h * 0.6); g.fillRect(w / 2 + 28, 0, 5, h * 0.6);
        });
        domeTex.wrapS = domeTex.wrapT = T.ClampToEdgeWrapping;
        const stone = paint({ color: 0xffffff, map: rep(stoneTex, 9, 1.1), bumpMap: stoneBump, bumpScale: 0.9, roughness: 0.86, side: T.BackSide }, 0x7088c8, 0.14);
        const stoneOut = paint({ color: 0x9aa4c2, map: rep(stoneTex.clone(), 7, 2.2), bumpMap: stoneOutBump, bumpScale: 1.15, roughness: 0.84 }, 0x8098d8, 0.12); stoneOut.map.needsUpdate = true;
        const stoneDark = paint({ map: rep(alpineTex.clone(), 3, 2), color: 0x626c88, roughness: 0.88 }, 0x8ea8e8, 0.14); stoneDark.map.needsUpdate = true;
        const stonePale = paint({ map: rep(masonryKit.map.clone(), 2, 2), color: 0x8a92ae, roughness: 0.78 }, 0x9ab2ec, 0.14); stonePale.map.needsUpdate = true;
        const brass = paint({ map: rep(brassKit.map.clone(), 2, 2), color: 0xcaa456, metalness: 0.88, roughness: 0.28, emissive: 0x160f03 }, 0xffd890, 0.28); brass.map.needsUpdate = true;
        const brassDark = paint({ map: rep(bronzeKit.map.clone(), 2, 2), color: 0x886c3a, metalness: 0.82, roughness: 0.36, emissive: 0x0c0702 }, 0xc8a468, 0.22); brassDark.map.needsUpdate = true;
        const iron = paint({ map: rep(ironKit.map.clone(), 2, 2), color: 0x4c5264, metalness: 0.82, roughness: 0.44 }, 0x8ea2d6, 0.2); iron.map.needsUpdate = true;
        const copperOutMat = paint({ map: rep(copperKit.map.clone(), 6, 3), color: 0x96b8ad, metalness: 0.74, roughness: 0.42, emissive: 0x040808 }, 0x9cc0ff, 0.28); copperOutMat.map.needsUpdate = true;
        const wood = paint({ map: rep(walnutTex.clone(), 2, 2), color: 0x8a6448, roughness: 0.68 }, 0xb89268, 0.14); wood.map.needsUpdate = true;
        const cedar = paint({ map: rep(cedarTex.clone(), 2, 2), color: 0x8a5234, roughness: 0.58, emissive: 0x080302 }, 0xd4a472, 0.14); cedar.map.needsUpdate = true;
        const snowMat = paint({ map: rep(snowTex.clone(), 4, 4), color: 0xe6eeff, roughness: 0.56, emissive: 0x141e2e }, 0xbcd0ff, 0.28); snowMat.map.needsUpdate = true;
        const tin = paint({ map: rep(ironKit.map.clone(), 1, 2), color: 0xa6aeb8, metalness: 0.86, roughness: 0.28, emissive: 0x0c0e12 }, 0xe0f0ff, 0.36); tin.map.needsUpdate = true;
        const latheGeo = (pts, segs) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), segs || 24);

        // ---- The floor, the wall and what stands on it. The wall is drawn from inside only, and what hangs on it belongs to a
        // slice of the round: a slice the camera stands behind is not drawn, so nothing ever stands between her and the mirrors ----
        const floor = new T.Mesh(new T.CircleGeometry(R + 0.3, 72), paint({ color: 0xffffff, map: floorTex, bumpMap: floorBump, bumpScale: 0.55, roughnessMap: floorRough, roughness: 0.82 }));
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
        // (the wall is open where the chart shelf is let into it: the press stands in that gap, a hand's depth behind the face of the stone)
        const SHELF_B = bearing(D.shelf[0], D.shelf[1]), GAP = 12.5;
        const wall = new T.Mesh(new T.CylinderGeometry(R, R, WH, 96, 1, true, (180 - SHELF_B + GAP) * RAD, (360 - 2 * GAP) * RAD), stone);
        wall.position.y = WH / 2; wall.receiveShadow = true; scene.add(wall);
        const NSEC = 16, sectors = [];
        for (let k = 0; k < NSEC; k++) {
          const b = (k + 0.5) * 360 / NSEC, d = dirOf(b), g = new T.Group();
          scene.add(g);
          sectors.push({ g, p: [d[0] * R, -d[1] * R], n: [-d[0], d[1]] });
        }
        // a frame on the wall at a bearing: x along the wall, y up, z out into the room
        const onWall = (bear, sector) => {
          const d = dirOf(bear), g = new T.Group();
          g.position.set(d[0] * R, 0, -d[1] * R); g.rotation.y = -bear * RAD;
          sectors[sector == null ? Math.floor(norm360(bear) / (360 / NSEC)) % NSEC : sector].g.add(g);
          return g;
        };
        for (let k = 0; k < NSEC; k++) {
          // the toothed brass ring the dome runs on, stepped stone plinth, fluted pilaster & carved corbel at each joint
          const a0 = k * TAU / NSEC - Math.PI / 2;
          const railGeo = new T.TorusGeometry(R - 0.06, 0.075, 8, 12, TAU / NSEC); railGeo.rotateX(Math.PI / 2); railGeo.rotateY(-a0);
          const rail = new T.Mesh(railGeo, brass); rail.position.y = WH - 0.02; sectors[k].g.add(rail);
          const trackGeo = new T.TorusGeometry(R - 0.14, 0.028, 6, 12, TAU / NSEC); trackGeo.rotateX(Math.PI / 2); trackGeo.rotateY(-a0);
          const track = new T.Mesh(trackGeo, iron); track.position.y = WH - 0.09; sectors[k].g.add(track);
          const plGeo = new T.TorusGeometry(R - 0.1, 0.16, 5, 8, TAU / NSEC); plGeo.rotateX(Math.PI / 2); plGeo.rotateY(-a0);
          const pl = new T.Mesh(plGeo, stoneDark); pl.position.y = 0.1; pl.scale.y = 1.6; sectors[k].g.add(pl);
          const f = onWall(k * 360 / NSEC + 0.01, k);
          if (Math.abs(angDiff(k * 360 / NSEC + 2, SHELF_B)) > GAP + 1) {   // none before the chart shelf
            solid(new T.BoxGeometry(0.46, WH, 0.18), stonePale, 0.23, WH / 2, 0.07, f, true);
            [-0.14, 0, 0.14].forEach((fx) => solid(new T.BoxGeometry(0.055, WH - 0.44, 0.05), stoneDark, 0.23 + fx, WH / 2, 0.165, f, true));
            solid(new T.BoxGeometry(0.58, 0.22, 0.28), stoneDark, 0.23, 0.11, 0.11, f, true);
            solid(new T.BoxGeometry(0.62, 0.14, 0.3), stonePale, 0.23, WH - 0.22, 0.11, f, true);
            solid(new T.BoxGeometry(0.48, 0.1, 0.36), brassDark, 0.23, WH - 0.12, 0.14, f, true);
          }
          // toothed brass gear lugs & bogie rollers along the ring (three pairs per slice)
          for (let q = 0; q < 3; q++) {
            const fr = onWall((k + (q + 0.5) / 3) * 360 / NSEC, k);
            const rl = solid(new T.CylinderGeometry(0.072, 0.072, 0.11, 14), brassDark, 0, WH - 0.14, 0.12, fr, true); rl.rotation.z = Math.PI / 2;
            solid(new T.TorusGeometry(0.074, 0.014, 6, 14), brass, 0, WH - 0.14, 0.12, fr, true).rotation.y = Math.PI / 2;
            solid(new T.BoxGeometry(0.09, 0.06, 0.16), iron, 0, WH - 0.22, 0.08, fr, true);
            solid(new T.BoxGeometry(0.09, 0.045, 0.055), brass, 0, WH - 0.05, 0.17, fr, true);
          }
        }

        // the door they came in by, in the west: panelled oak, forged iron hinge straps & cold drifted snow
        const door = onWall(265);
        solid(new T.BoxGeometry(1.56, 2.34, 0.24), stoneDark, 0, 1.17, 0.0, door, true);
        solid(new T.BoxGeometry(1.74, 0.22, 0.32), stonePale, 0, 2.38, 0.04, door, true);
        solid(new T.BoxGeometry(1.1, 2.0, 0.06), new T.MeshBasicMaterial({ color: 0x05080f }), 0, 1.0, 0.115, door, true);
        const leaf = new T.Group(); leaf.position.set(-0.55, 0, 0.14); leaf.rotation.y = 1.15; door.add(leaf);
        solid(new T.BoxGeometry(1.1, 2.0, 0.08), wood, 0.55, 1.0, 0, leaf);
        [-0.36, 0.36].forEach((dx) => solid(new T.BoxGeometry(0.14, 1.92, 0.105), cedar, 0.55 + dx, 1.0, 0, leaf, true));
        [0.4, 1.0, 1.6].forEach((y) => solid(new T.BoxGeometry(1.06, 0.07, 0.11), iron, 0.55, y, 0, leaf, true));
        solid(new T.TorusGeometry(0.055, 0.011, 6, 14), brass, 0.92, 1.0, 0.065, leaf, true);
        const drift = solid(new T.SphereGeometry(1, 16, 10), snowMat, 0.1, 0, 0.75, door, true); drift.scale.set(1.2, 0.2, 0.9);
        const doorCold = glow(0x90a8ff, 0.22); doorCold.scale.set(2.6, 2.6, 1); doorCold.position.set(0, 1.0, 0.3); door.add(doorCold);

        // the stair to the terrace, in the east-north-east: a carved stone arch, iron grille and a warm brass sconce burning above
        const gate = onWall(78);
        solid(new T.BoxGeometry(1.64, 2.48, 0.26), stoneDark, 0, 1.24, 0.0, gate, true);
        solid(new T.BoxGeometry(1.82, 0.24, 0.34), stonePale, 0, 2.52, 0.05, gate, true);
        solid(new T.BoxGeometry(1.14, 2.05, 0.05), new T.MeshBasicMaterial({ color: 0x120a05 }), 0, 1.02, 0.125, gate, true);
        for (let s = 0; s < 4; s++) solid(new T.BoxGeometry(1.1, 0.2, 0.3), stonePale, 0, 0.1 + s * 0.2, 0.02 - s * 0.02, gate, true).scale.set(1, 1, 1 - s * 0.2);
        for (let b = 0; b < 7; b++) solid(new T.CylinderGeometry(0.018, 0.018, 2.05, 8), iron, -0.48 + b * 0.16, 1.02, 0.17, gate, true);
        [0.5, 1.2, 1.9].forEach((y) => solid(new T.BoxGeometry(1.14, 0.045, 0.03), iron, 0, y, 0.17, gate, true));
        solid(new T.BoxGeometry(0.14, 0.2, 0.08), iron, 0.4, 1.05, 0.2, gate, true);
        solid(new T.CylinderGeometry(0.05, 0.06, 0.14, 10), brass, 0.64, 1.72, 0.22, gate, true);
        const stairGlow = glow(0xffb05a, 0.58); stairGlow.scale.set(1.9, 2.6, 1); stairGlow.position.set(0, 1.45, 0.16); gate.add(stairGlow);
        const stairLight = new T.PointLight(0xffa850, 1.05, 6.2, 1.7); stairLight.position.set(0, 1.7, 0.5); gate.add(stairLight);

        // ---- The dome: keep the interior photograph of assets/peaks/dome_inside.webp intact, and enrich the 3D shutter slit rails ----
        const PHOTO = { src: './assets/peaks/dome_inside.webp', S: 0.985, cx: 0.4983, lip: 0.129, end: 0.206, eye: 0.108 };
        const SLIT_HALF = Math.asin(0.6 / R), SLIT_END = (1 - PHOTO.end) * Math.PI / 2;   // the slit stops at the brass ring of the crown, as in the photograph
        const planOf = (la, lon) => {
          const x = Math.sin(la), n = Math.cos(la) * Math.cos(lon), tz = Math.acos(clamp(Math.cos(la) * Math.sin(lon), -1, 1)), r = tz / (Math.PI / 2), h = Math.hypot(x, n) || 1;
          return [r * x / h, r * n / h];
        };
        const lipCache = {};
        const lipFor = (lon) => {
          const key = lon.toFixed(4);
          if (lipCache[key] != null) return lipCache[key];
          let a = 0.001, b = 1.3;
          for (let i = 0; i < 28; i++) { const m = (a + b) / 2; if (planOf(m, lon)[0] < PHOTO.lip) a = m; else b = m; }
          const k = clamp((lon - SLIT_END - 0.15) / 0.85, 0, 1), e = k * k * (3 - 2 * k);
          return (lipCache[key] = a + (SLIT_HALF - a) * e);
        };
        function photoUv(lat, lon) {
          const s = lat < 0 ? -1 : 1, al = Math.abs(lat), lip = lipFor(lon);
          const la = al <= SLIT_HALF ? al / SLIT_HALF * lip : lip + (al - SLIT_HALF) / (Math.PI / 2 - SLIT_HALF) * (Math.PI / 2 - lip);
          const p = planOf(la, lon);
          return [PHOTO.cx - s * p[0] * PHOTO.S / 2, 0.5 + p[1] * PHOTO.S / 2];
        }
        function domeGeo(Rd, cut) {
          const lats = [], lons = [], NLAT = lowPower ? 36 : 54, NLON = lowPower ? 26 : 40;
          for (let i = 0; i <= NLAT; i++) lats.push(-Math.PI / 2 + 0.015 + (Math.PI - 0.03) * i / NLAT);
          for (let j = 0; j <= NLON; j++) lons.push(Math.PI * j / NLON);
          if (cut) { lats.push(-SLIT_HALF, SLIT_HALF); lons.push(SLIT_END); }
          const uniq = (a) => a.sort((x, y) => x - y).filter((v, i, l) => !i || v - l[i - 1] > 1e-5);
          const la = uniq(lats), lo = uniq(lons), pos = [], nor = [], uv = [], uvp = [], idx = [];
          la.forEach((lat) => lo.forEach((lon) => {
            const x = Math.sin(lat), y = Math.cos(lat) * Math.sin(lon), z = -Math.cos(lat) * Math.cos(lon);
            pos.push(x * Rd, y * Rd, z * Rd); nor.push(x, y, z); uv.push((lat + Math.PI / 2) / Math.PI, 1 - lon / Math.PI);
            const q = photoUv(lat, lon); uvp.push(q[0], q[1]);
          }));
          for (let i = 0; i < la.length - 1; i++) for (let j = 0; j < lo.length - 1; j++) {
            const ml = (la[i] + la[i + 1]) / 2, mo = (lo[j] + lo[j + 1]) / 2;
            if (cut && Math.abs(ml) < SLIT_HALF && mo < SLIT_END) continue;
            const a = i * lo.length + j, b = a + lo.length, c = a + 1, d = b + 1;
            idx.push(a, c, b, b, c, d);
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
          g.userData.photoUv = uvp;
          return g;
        }
        const dome = new T.Group(); dome.position.y = WH; scene.add(dome);
        const domeIn = new T.Mesh(domeGeo(R, true), paint({ color: 0xffffff, map: domeTex, side: T.BackSide, emissive: 0x0a0804, roughness: 0.5, metalness: 0.35 }, 0xffd890, 0.1));
        domeIn.receiveShadow = false; dome.add(domeIn);
        // 3D shutter cheek rails on the inside slit edges (kept flush outside the slit opening so Polaris & dome_inside.webp stay unobstructed)
        [-1, 1].forEach((s) => {
          const pts = [];
          for (let q = 0; q <= 12; q++) {
            const lon = (q / 12) * SLIT_END, xl = Math.sin(s * SLIT_HALF) * (R - 0.03);
            const yl = Math.cos(SLIT_HALF) * Math.sin(lon) * (R - 0.03), zl = -Math.cos(SLIT_HALF) * Math.cos(lon) * (R - 0.03);
            pts.push(new T.Vector3(xl, yl, zl));
          }
          const lip = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, 0.038, 7, false), brassDark);
          dome.add(lip);
        });
        const frostImg = new Image();
        let frostTex = null;
        const frostWaits = [];
        const withFrost = (fn) => { if (frostTex) fn(frostTex); else frostWaits.push(fn); };
        frostImg.onload = () => {
          frostTex = P.canvasTex(512, 512, (g, w) => { g.drawImage(frostImg, 0, 0, frostImg.naturalHeight, frostImg.naturalHeight, 0, 0, w, w); });
          frostWaits.splice(0).forEach((fn) => { try { fn(frostTex); } catch (e) {} });
          domeImg.src = PHOTO.src;
        };
        const domeImg = new Image();
        frostImg.onerror = () => { domeImg.src = PHOTO.src; };
        frostImg.src = FROST_SRC;
        domeImg.onload = () => {
          try {
            const N = lowPower ? 1024 : 1200;
            const tex = P.canvasTex(N, N, (g, w) => {
              g.drawImage(domeImg, 0, 0, w, w);
              const cx = PHOTO.cx * w, cy = w / 2;
              if (frostImg.complete && frostImg.naturalWidth) {
                g.save(); g.beginPath(); g.arc(cx, cy, PHOTO.eye * w / 2 * 1.02, 0, TAU); g.clip();
                g.globalAlpha = 0.94; g.drawImage(frostImg, 300, 200, 420, 420, cx - 0.06 * w, cy - 0.06 * w, 0.12 * w, 0.12 * w);
                g.globalAlpha = 1; const eg = g.createRadialGradient(cx, cy, 0, cx, cy, PHOTO.eye * w / 2); eg.addColorStop(0, 'rgba(214,230,255,0.28)'); eg.addColorStop(1, 'rgba(10,16,34,0.45)'); g.fillStyle = eg; g.fillRect(cx - 0.07 * w, cy - 0.07 * w, 0.14 * w, 0.14 * w);
                g.restore();
              }
              [-1, 1].forEach((s) => {
                const x0 = cx + s * PHOTO.lip * PHOTO.S * w / 2, lg = g.createLinearGradient(x0, 0, x0 + s * 0.085 * w, 0);
                lg.addColorStop(0, 'rgba(226,238,255,0.34)'); lg.addColorStop(0.3, 'rgba(214,230,255,0.12)'); lg.addColorStop(1, 'rgba(214,230,255,0)');
                g.fillStyle = lg; g.fillRect(Math.min(x0, x0 + s * 0.085 * w), 0, 0.085 * w, cy * (1 - PHOTO.end));
              });
            });
            tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
            domeIn.geometry.setAttribute('uv', new T.Float32BufferAttribute(domeIn.geometry.userData.photoUv, 2));
            const m = domeIn.material;
            m.map = tex; m.emissiveMap = tex; m.emissive.setHex(0x565a66); m.needsUpdate = true;
            domeIn.userData.photo = true;
          } catch (e) {}
        };
        const lugMat = new T.MeshBasicMaterial({ color: 0xffe2a0, toneMapped: false });
        const lugs = [-1, 1].map((s) => { const m = new T.Mesh(new T.BoxGeometry(0.1, 0.34, 0.3), lugMat); m.position.set(s * 0.66, 0.1, -(R - 0.2)); dome.add(m); return m; });
        const slitMark = new T.Mesh(new T.PlaneGeometry(1.2, 0.9), new T.MeshBasicMaterial({ map: glowTex, color: 0xbfd4ff, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        slitMark.rotation.x = -Math.PI / 2; slitMark.position.set(0, -WH + 0.03, -(R - 0.75)); dome.add(slitMark);

        // ---- Outside (opening film): Renaissance-Alpine ashlar Observatory with buttresses, patinated copper ribs & alpine massif ----
        const outside = new T.Group(); outside.visible = false; scene.add(outside);
        solid(new T.CylinderGeometry(R + 0.85, R + 1.15, WH + 7.2, 48, 1, true), stoneOut, 0, (WH - 7.2) / 2 + 0.05, 0, outside, true);
        solid(new T.CylinderGeometry(R + 1.25, R + 1.45, 0.9, 48), stoneDark, 0, -0.35, 0, outside, true);
        // 12 vertical ashlar stone buttresses & stepped corbel brackets (skipping the west doorway opening around -X / PI*1.5)
        for (let b = 0; b < 12; b++) {
          const a = b * TAU / 12;
          if (Math.cos(a) < -0.82 && Math.abs(Math.sin(a)) < 0.55) continue;
          const bx = Math.cos(a) * (R + 1.05), bz = Math.sin(a) * (R + 1.05);
          const but = solid(new T.BoxGeometry(0.56, WH + 6.4, 0.52), stonePale, bx, (WH - 6.4) / 2, bz, outside, true);
          but.rotation.y = -a;
          const cor = solid(new T.BoxGeometry(0.68, 0.38, 0.72), stoneDark, Math.cos(a) * (R + 1.28), WH - 0.48, Math.sin(a) * (R + 1.28), outside, true);
          cor.rotation.y = -a;
        }
        const gallery = solid(new T.CylinderGeometry(R + 2.05, R + 1.72, 0.34, 48), stoneDark, 0, WH - 0.1, 0, outside, true);
        gallery.receiveShadow = false;
        const corniceTrim = solid(new T.TorusGeometry(R + 2.06, 0.08, 8, 56), stonePale, 0, WH + 0.06, 0, outside, true); corniceTrim.rotation.x = Math.PI / 2;
        for (let i = 0; i < 36; i++) {
          const a = i * TAU / 36, px = Math.sin(a) * (R + 1.92), pz = Math.cos(a) * (R + 1.92);
          solid(new T.CylinderGeometry(0.028, 0.034, 1.02, 6), iron, px, WH + 0.51, pz, outside, true);
          if (i % 3 === 0) solid(new T.SphereGeometry(0.055, 8, 6), brass, px, WH + 1.06, pz, outside, true);
        }
        const galRail = solid(new T.TorusGeometry(R + 1.92, 0.042, 8, 64), iron, 0, WH + 1.0, 0, outside, true); galRail.rotation.x = Math.PI / 2;
        const midRail = solid(new T.TorusGeometry(R + 1.92, 0.024, 6, 64), iron, 0, WH + 0.52, 0, outside, true); midRail.rotation.x = Math.PI / 2;

        // Exterior patinated copper dome + 16 standing-seam ribs + shutter tracks + finial eye collar
        const domeOut = new T.Mesh(domeGeo(R + 0.52, true), copperOutMat);
        domeOut.visible = false; dome.add(domeOut);
        for (let r = 0; r < 16; r++) {
          const b = r * TAU / 16;
          if (Math.abs(Math.sin(b)) < 0.16 && Math.cos(b) > 0.2) continue;
          const pts = [];
          for (let q = 0; q <= 10; q++) {
            const lat = (q / 10) * (Math.PI * 0.45), rad = (R + 0.55) * Math.cos(lat);
            pts.push(new T.Vector3(Math.sin(b) * rad, Math.sin(lat) * (R + 0.55), -Math.cos(b) * rad));
          }
          domeOut.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 14, 0.042, 6, false), brassDark));
        }
        [-1, 1].forEach((s) => {
          const pts = [];
          for (let q = 0; q <= 10; q++) {
            const lon = (q / 10) * SLIT_END;
            pts.push(new T.Vector3(Math.sin(s * SLIT_HALF) * (R + 0.56), Math.cos(SLIT_HALF) * Math.sin(lon) * (R + 0.56), -Math.cos(SLIT_HALF) * Math.cos(lon) * (R + 0.56)));
          }
          domeOut.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 14, 0.055, 6, false), iron));
        });
        const crownCollar = new T.Mesh(new T.TorusGeometry(0.95, 0.075, 8, 28), brass); crownCollar.rotation.x = Math.PI / 2; crownCollar.position.y = R + 0.44; domeOut.add(crownCollar);
        const cap = new T.Mesh(new T.SphereGeometry(R + 0.59, 40, 12, 0, TAU, 0, 0.62), snowMat); cap.visible = false; dome.add(cap);

        // Warm exterior wall lantern + forged iron bracket on terrace cornice (cold/warm contrast)
        const lo = dirOf(168), lPos = [lo[0] * (R + 1.5), WH + 1.3, -lo[1] * (R + 1.5)];
        const wallLantern = new T.Group(); wallLantern.position.set(lPos[0], lPos[1], lPos[2]); wallLantern.rotation.y = -168 * RAD; outside.add(wallLantern);
        solid(new T.BoxGeometry(0.06, 0.06, 0.45), iron, 0, 0.18, 0.15, wallLantern, true);
        solid(new T.ConeGeometry(0.16, 0.14, 6), brassDark, 0, 0.08, 0.36, wallLantern, true);
        solid(new T.CylinderGeometry(0.11, 0.09, 0.24, 6), new T.MeshPhysicalMaterial({ color: 0xffd288, emissive: 0xff9a38, emissiveIntensity: 0.7, roughness: 0.15, transparent: true, opacity: 0.78 }), 0, -0.08, 0.36, wallLantern, true);
        const lampOut = glow(0xffb45a, 0.95); lampOut.scale.set(2.4, 2.4, 1); lampOut.position.set(lPos[0], lPos[1] - 0.06, lPos[2]); outside.add(lampOut);
        const lampCore = glow(0xfff0d0, 1); lampCore.scale.set(0.55, 0.55, 1); lampCore.position.copy(lampOut.position); outside.add(lampCore);

        // Carved stone arched exterior portal & panelled oak door
        const doorOut = new T.Group(); doorOut.position.set(-(R + 1.02), 0, -dirOf(265)[1] * R); doorOut.rotation.y = -Math.PI / 2; outside.add(doorOut);
        solid(new T.BoxGeometry(1.78, 2.58, 0.36), stoneDark, 0, 1.29, 0, doorOut, true);
        solid(new T.BoxGeometry(1.1, 2.0, 0.1), new T.MeshBasicMaterial({ color: 0x020308 }), 0, 1.0, 0.14, doorOut, true);
        const leafOut = solid(new T.BoxGeometry(1.1, 2.0, 0.08), wood, -0.95, 1.0, 0.5, doorOut, true); leafOut.rotation.y = -1.2;
        [0.4, 1.0, 1.6].forEach((y) => solid(new T.BoxGeometry(1.06, 0.07, 0.11), iron, 0, y - 1.0, 0, leafOut, true));
        solid(new T.BoxGeometry(2.05, 0.3, 0.48), stonePale, 0, 2.66, 0.04, doorOut, true);
        solid(new T.BoxGeometry(1.65, 0.14, 0.52), stoneDark, 0, 2.86, 0.05, doorOut, true);
        const driftOut = solid(new T.SphereGeometry(1, 16, 10), snowMat, 0.2, -0.12, 0.45, doorOut, true); driftOut.scale.set(1.2, 0.2, 0.7);
        const driftIn = solid(new T.SphereGeometry(1, 12, 8), snowMat, -0.2, -0.02, 0.1, doorOut, true); driftIn.scale.set(0.7, 0.16, 0.6);

        // Sculpted alpine crag & multi-layered snowy massif around the observatory peak
        (function () {
          const rings = 34, seg = 96, pos = [], uv = [], col = [], idx = [];
          for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
            const rr = (R + 1.0) + Math.pow(i / rings, 1.65) * 145, a = j * TAU / seg, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
            const n = Math.sin(a * 3 + 1.3) * 0.5 + Math.sin(a * 7 + i * 0.6) * 0.3 + Math.sin(a * 13 + i * 1.7) * 0.2;
            const ridge = Math.pow(1 - Math.abs(Math.sin(a * 5 + i * 0.22)), 1.8) * 1.3;
            const fall = (rr - R - 1) * (0.42 + 0.2 * n) + Math.max(0, x - 9) * 0.9 * clamp((rr - R) / 12, 0, 1);
            const y = -0.05 - fall + (n + (ridge - 0.5) * 0.45) * Math.min(2.8, (rr - R) * 0.14);
            pos.push(x, y, z); uv.push(x * 0.08, z * 0.08);
            const rock = clamp(0.48 + n * 0.85 + (x > 12 ? 0.5 : 0) + (ridge - 0.5) * 0.4, 0, 1) > 0.72 ? 1 : 0, sh = 0.76 + 0.24 * rnd();
            col.push(rock ? 0.18 * sh : 0.68 * sh, rock ? 0.21 * sh : 0.76 * sh, rock ? 0.30 * sh : 0.96 * sh);
            if (i < rings && j < seg) { const p0 = i * (seg + 1) + j, p1 = p0 + seg + 1; idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1); }
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
          g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
          const peakMat = paint({ map: alpineTex.clone(), vertexColors: true, roughness: 0.82 }, 0x8fa8e8, 0.24);
          peakMat.map.repeat.set(1, 1); peakMat.map.needsUpdate = true;
          const m = new T.Mesh(g, peakMat); m.receiveShadow = false; outside.add(m);
          const apron = new T.Mesh(new T.RingGeometry(R + 0.6, R + 3.4, 56), snowMat); apron.rotation.x = -Math.PI / 2; apron.position.y = -0.04; outside.add(apron);
        })();
        // sculpted alpine ridge ranges (multi-tiered facets with moonlight rim on upper snowfields)
        if (SC.ridges) {
          SC.ridges(outside, {
            night: true, horizon: 0x242c4c,
            rings: [
              { R: 118, h: 32, seed: 29, col: SC.util.hex(0x28345c), haze: 0.35 },
              { R: 168, h: 48, seed: 53, col: SC.util.hex(0x182242), haze: 0.62 }
            ]
          });
        }

        // ---- The pier and the great equatorial refractor: ashlar stone drum, cast-iron mount, brass tube & finder ----
        const pier = new T.Group(); pier.position.set(wx(D.blocks.pier[0]), 0, wz(D.blocks.pier[1])); scene.add(pier);
        const PR = D.blocks.pier[2] * U;
        solid(new T.CylinderGeometry(PR, PR * 1.04, 0.2, 40), stoneDark, 0, 0.1, 0, pier);
        const drumTex = stoneTex.clone(); drumTex.needsUpdate = true; rep(drumTex, 2.4, 0.42);
        const drumBump = masonryKit.bump.clone(); drumBump.needsUpdate = true; rep(drumBump, 2.4, 0.42);
        solid(new T.CylinderGeometry(PR * 0.84, PR * 0.9, 0.85, 40), paint({ color: 0xd8dcec, map: drumTex, bumpMap: drumBump, bumpScale: 0.9, roughness: 0.84 }), 0, 0.6, 0, pier);
        solid(new T.CylinderGeometry(PR * 0.92, PR * 0.84, 0.12, 40), stoneDark, 0, 1.08, 0, pier);
        solid(new T.CylinderGeometry(0.18, 0.34, 1.35, 20), iron, 0, 1.78, 0, pier);
        solid(new T.TorusGeometry(0.32, 0.04, 8, 24), iron, 0, 1.15, 0, pier).rotation.x = Math.PI / 2;
        const hourCircle = solid(new T.CylinderGeometry(0.46, 0.46, 0.05, 32), brass, 0, 1.2, 0, pier);
        solid(new T.TorusGeometry(0.46, 0.018, 8, 32), brassDark, 0, 1.225, 0, pier).rotation.x = Math.PI / 2;
        const SCOPE_B = 264;
        const scope = new T.Group(); scope.position.set(0, 2.5, 0); scope.rotation.order = 'YXZ';
        scope.rotation.y = -SCOPE_B * RAD; scope.rotation.x = -(Math.PI / 2 - 12 * RAD); pier.add(scope);
        solid(latheGeo([[0.12, -1.92], [0.16, -1.5], [0.215, 0], [0.245, 2.05], [0.25, 2.15]], 28), brass, 0, 0, 0, scope);
        solid(latheGeo([[0.252, 2.05], [0.268, 2.1], [0.268, 2.56], [0.242, 2.56]], 28), brassDark, 0, 0, 0, scope);   // dew cap
        solid(latheGeo([[0.055, -2.42], [0.068, -2.36], [0.082, -2.18], [0.135, -1.92]], 18), brassDark, 0, 0, 0, scope);   // eyepiece drawtube
        solid(new T.CylinderGeometry(0.052, 0.058, 1.15, 14), brass, 0.3, -1.0, 0, scope);   // finder tube
        [-1.35, -0.65].forEach((fy) => { const br = solid(new T.TorusGeometry(0.064, 0.014, 6, 16), brassDark, 0.3, fy, 0, scope); br.rotation.x = Math.PI / 2; });
        [-0.9, 0.2, 1.3].forEach((y) => { const b = solid(new T.TorusGeometry(0.245, 0.028, 8, 28), brassDark, 0, y, 0, scope); b.rotation.x = Math.PI / 2; });
        const fork = solid(new T.BoxGeometry(0.74, 0.16, 0.22), iron, 0, 2.48, 0, pier); fork.rotation.y = -SCOPE_B * RAD;
        const decCircle = solid(new T.CylinderGeometry(0.28, 0.28, 0.04, 24), brass, 0.39, 2.48, 0, pier); decCircle.rotation.z = Math.PI / 2; decCircle.rotation.y = -SCOPE_B * RAD;
        const cw = solid(latheGeo([[0.02, -0.18], [0.2, -0.1], [0.22, 0], [0.18, 0.12], [0.02, 0.18]], 18), iron, 0, 2.1, 0.5, pier); cw.scale.y = 1.2;
        // broken object glass glints on the stone floor
        const shardMat = new T.MeshPhysicalMaterial({ color: 0xaad0ff, roughness: 0.06, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.7, side: T.DoubleSide });
        for (let i = 0; i < 9; i++) { const a = rnd() * TAU, rr = PR + 0.15 + rnd() * 0.7, s = new T.Mesh(new T.CircleGeometry(0.05 + rnd() * 0.07, 3), shardMat); s.position.set(pier.position.x + Math.sin(a) * rr, 0.014, pier.position.z + Math.cos(a) * rr); s.rotation.set(-Math.PI / 2, 0, rnd() * 6); scene.add(s); }

        // ---- The three braziers of the Ashes: iron, low, their embers nearly out, and a column of smoke over each ----
        const braziers = BLOCKS.filter((b) => /brazier/.test(b[0])).map((b, i) => {
          let g = null;
          try { g = SC.props.brazier(paint, { height: 0.62, intensity: 0.95, range: 6.8 }); } catch (e) { g = new T.Group(); }
          g.scale.setScalar(1.15);
          g.position.set(wx(b[1][0]), 0, wz(b[1][1])); g.rotation.y = i * 2.1;
          g.traverse((o) => {
            if (o.isMesh && o.geometry && o.geometry.type !== 'CircleGeometry') { o.material = iron; o.castShadow = true; }
            else if (o.isMesh) o.material.color.setHex(0xb8360e);
            else if (o.isSprite) { o.material.color.setHex(0xff5a1c); o.material.opacity *= 0.5; }
            else if (o.isPointLight) o.color.setHex(0xff6a30);
          });
          scene.add(g);
          return { g, name: b[0], at: [g.position.x, g.position.z], ph: i * 2.3, lit: 0 };
        });
        // beside the east brazier: two halves of a walnut
        const nutAt = [wx(D.blocks.brazier_east[0] + 1.05), wz(D.blocks.brazier_east[1] - 0.75)];
        const nutMat = paint({ map: walnutTex, color: 0x9c6b3a, roughness: 0.62, emissive: 0x140a04 }, 0xffc080, 0.25);
        [-0.045, 0.045].forEach((dx) => { const h = solid(new T.SphereGeometry(0.04, 12, 8, 0, TAU, 0, Math.PI / 2), nutMat, nutAt[0] + dx, 0.004, nutAt[1], scene, true); h.scale.y = 0.8; });

        // ---- The ladder, overturned chart bench, and scattered Renaissance star charts ----
        const lad = new T.Group(); lad.position.set(wx(D.blocks.fallen_ladder[0]), 0, wz(D.blocks.fallen_ladder[1])); lad.rotation.y = 0.7; scene.add(lad);
        const bench = solid(new T.BoxGeometry(0.75, 0.48, 0.42), wood, 0.12, 0.24, 0.05, lad); bench.rotation.z = 0.12;
        solid(new T.BoxGeometry(0.79, 0.06, 0.46), cedar, 0.12, 0.49, 0.05, lad).rotation.z = 0.12;
        const lg = new T.Group(); lg.position.set(-0.46, 0.04, 0); lg.rotation.z = -1.05; lad.add(lg);
        [-0.2, 0.2].forEach((z) => {
          solid(new T.BoxGeometry(0.06, 2.1, 0.05), wood, 0, 1.05, z, lg);
          [0.12, 1.98].forEach((y) => solid(new T.BoxGeometry(0.07, 0.12, 0.06), iron, 0, y, z, lg, true));
        });
        for (let i = 0; i < 6; i++) solid(new T.CylinderGeometry(0.02, 0.02, 0.42, 8), wood, 0, 0.25 + i * 0.32, 0, lg).rotation.x = Math.PI / 2;
        const chartPaperTex = P.canvasTex(128, 160, (g, w, h) => {
          g.fillStyle = '#d4c8aa'; g.fillRect(0, 0, w, h);
          g.strokeStyle = 'rgba(42,32,22,0.55)'; g.lineWidth = 1.5; g.strokeRect(8, 8, w - 16, h - 16);
          g.beginPath(); g.arc(w / 2, h / 2, 34, 0, TAU); g.stroke();
          g.beginPath(); g.moveTo(22, h * 0.3); g.lineTo(w * 0.65, h * 0.55); g.lineTo(w * 0.45, h * 0.8); g.stroke();
        });
        const chartPaperMat = paint({ map: chartPaperTex, color: 0xddd2b8, roughness: 0.88, side: T.DoubleSide });
        for (let i = 0; i < 4; i++) { const pp = solid(new T.PlaneGeometry(0.32, 0.44), chartPaperMat, lad.position.x + (rnd() - 0.5) * 1.6, 0.014 + i * 0.002, lad.position.z + (rnd() - 0.5) * 1.6, scene, true); pp.rotation.set(-Math.PI / 2, 0, rnd() * 6); }

        // ---- The observing ladder: a tall library ladder of walnut on an iron carriage with four wheels, that stood by the west
        // door for the telescope's eyepiece. The gust of Part II rolls it across the floor, between Mirror IV and Mirror VII ----
        const obs = new T.Group(); obs.rotation.y = -Math.PI / 4; scene.add(obs);
        const obsBody = new T.Group(); obs.add(obsBody);
        solid(new T.BoxGeometry(0.86, 0.07, 0.66), iron, 0, 0.17, -0.02, obsBody);
        [[-0.38, -0.28], [0.38, -0.28], [-0.38, 0.24], [0.38, 0.24]].forEach(([x, z]) => {
          solid(new T.CylinderGeometry(0.085, 0.085, 0.05, 16), iron, x, 0.086, z, obsBody).rotation.z = Math.PI / 2;
          solid(new T.CylinderGeometry(0.03, 0.03, 0.064, 8), brass, x, 0.086, z, obsBody, true).rotation.z = Math.PI / 2;
        });
        [-0.34, 0.34].forEach((x) => {
          solid(new T.BoxGeometry(0.065, 2.32, 0.075), wood, x, 1.36, 0.12, obsBody).rotation.x = -0.12;
          solid(new T.BoxGeometry(0.055, 2.32, 0.06), wood, x, 1.36, -0.16, obsBody).rotation.x = 0.12;
          solid(new T.CylinderGeometry(0.016, 0.016, 0.42, 8), brass, x, 2.74, -0.1, obsBody, true);
        });
        for (let i = 0; i < 7; i++) { const y = 0.44 + i * 0.29; solid(new T.BoxGeometry(0.66, 0.035, 0.13), cedar, 0, y, 0.12 - (y - 1.36) * 0.12, obsBody); }
        solid(new T.BoxGeometry(0.76, 0.05, 0.32), cedar, 0, 2.5, -0.03, obsBody);
        solid(new T.BoxGeometry(0.72, 0.03, 0.03), brass, 0, 2.95, -0.1, obsBody, true);
        [0.7, 1.4].forEach((y) => solid(new T.BoxGeometry(0.62, 0.025, 0.025), iron, 0, y, -0.16 - (y - 1.36) * 0.12, obsBody, true));
        obs.position.set(wx(LADDER_FROM[0]), 0, wz(LADDER_FROM[1]));

        // ---- The squalls of Part I: snow driven across the slit (a veil just outside the dome, seen only through the slit) ----
        const squallTex = P.canvasTex(256, 256, (g, w) => {
          g.fillStyle = 'rgba(150,166,204,0.5)'; g.fillRect(0, 0, w, w);
          for (let i = 0; i < 900; i++) { const x = rnd() * w, y = rnd() * w, l = 4 + rnd() * 14; g.strokeStyle = 'rgba(240,246,255,' + (0.25 + rnd() * 0.6) + ')'; g.lineWidth = 0.8 + rnd() * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.6, y + l); g.stroke(); }
        });
        squallTex.wrapS = squallTex.wrapT = T.RepeatWrapping; squallTex.repeat.set(7, 3);
        const squall = new T.Mesh(new T.SphereGeometry(R + 0.22, 48, 16, 0, TAU, 0, Math.PI / 2), new T.MeshBasicMaterial({ map: squallTex, color: 0xdfe6f6, transparent: true, opacity: 0, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false }));
        squall.position.y = WH; squall.renderOrder = 2; squall.visible = false; scene.add(squall);
        // a puff of brazier smoke drifting across the thread (Part III): a soft grey cloud, drawn even without motion
        const puffMat = () => new T.SpriteMaterial({ map: glowTex, color: 0x8d93a6, transparent: true, opacity: 0, depthWrite: false, fog: false });
        const puffs = [0, 1].map(() => { const s = new T.Sprite(puffMat()); s.scale.set(PUFF_R * U * 3.2, PUFF_R * U * 2.6, 1); s.visible = false; scene.add(s); return s; });

        // ---- The seven mirrors: turned Da Vinci brass tripod, yoke cradle, and gleaming physical mirror glass ----
        const mirrorTex = P.canvasTex(128, 128, (g, w) => {
          const gr = g.createLinearGradient(0, 0, w, w);
          gr.addColorStop(0, '#64799e'); gr.addColorStop(0.45, '#cfe0f8'); gr.addColorStop(0.55, '#8a9ebe'); gr.addColorStop(1, '#445372');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
          g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(18, 96); g.lineTo(96, 18); g.stroke();
        });
        const crackTex = P.canvasTex(128, 128, (g, w) => {
          g.fillStyle = '#3a4258'; g.fillRect(0, 0, w, w);
          g.strokeStyle = 'rgba(200,214,240,0.85)'; g.lineWidth = 1.6;
          for (let i = 0; i < 11; i++) { const a = i * 0.6 + rnd() * 0.3; g.beginPath(); g.moveTo(58, 66); let x = 58, y = 66; for (let s = 0; s < 4; s++) { x += Math.cos(a + (rnd() - 0.5) * 0.7) * 17; y += Math.sin(a + (rnd() - 0.5) * 0.7) * 17; g.lineTo(x, y); } g.stroke(); }
          g.fillStyle = '#080a12'; g.beginPath(); g.moveTo(58, 66); g.lineTo(84, 50); g.lineTo(92, 78); g.closePath(); g.fill();
          g.beginPath(); g.moveTo(58, 66); g.lineTo(34, 88); g.lineTo(52, 100); g.closePath(); g.fill();
        });
        const MR = 0.44;
        // (13-12, Pope-E) his seal of soot on the brass back of each glass: a circle cut by one stroke (⊖)
        const sealTex = P.canvasTex(64, 64, (g, w) => {
          g.clearRect(0, 0, w, w); g.strokeStyle = 'rgba(18,12,8,0.82)'; g.lineCap = 'round';
          g.lineWidth = 5; g.beginPath(); g.arc(w / 2, w / 2, w * 0.3, 0, TAU); g.stroke();
          g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.12, w / 2 + 1); g.lineTo(w * 0.88, w / 2 - 1); g.stroke();
        });
        const sealMat = new T.MeshBasicMaterial({ map: sealTex, transparent: true, depthWrite: false, toneMapped: false });
        const sealGeo = new T.CircleGeometry(MR * 0.36, 24);
        const rimeTex = P.canvasTex(64, 64, (g, w) => { g.fillStyle = '#7f95bd'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(235,244,255,' + (0.15 + rnd() * 0.5) + ')'; g.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 3, 1); } });
        rimeTex.wrapS = rimeTex.wrapT = T.RepeatWrapping;
        const rimeMats = [];
        const rimeMat = () => {
          const m = new T.ShaderMaterial({
            uniforms: { map: { value: rimeTex }, melt: { value: 0 }, lit: { value: 0 }, off: { value: new T.Vector2(rnd() * 0.5, rnd() * 0.5) } },
            vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: 'uniform sampler2D map; uniform float melt; uniform float lit; uniform vec2 off; varying vec2 vUv;'
              + 'void main() { vec3 t = texture2D(map, vUv * 0.46 + off).rgb; float lum = dot(t, vec3(0.3333)); float r = length(vUv - 0.5) * 2.0;'
              + ' float edge = melt * 1.5; float a = smoothstep(edge - 0.3, edge, r + (lum - 0.42) * 0.7);'
              + ' vec3 col = mix(vec3(0.40, 0.53, 0.80), vec3(0.96, 0.98, 1.0), smoothstep(0.2, 0.66, lum)) * (0.72 + 0.9 * lit);'
              + ' gl_FragColor = vec4(col, a * 0.97); }',
            transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false
          });
          rimeMats.push(m);
          return m;
        };
        withFrost((tex) => { const t2 = tex.clone(); t2.wrapS = t2.wrapT = T.RepeatWrapping; t2.needsUpdate = true; rimeMats.forEach((m) => { m.uniforms.map.value = t2; }); });
        const discGeo = new T.CylinderGeometry(MR, MR, 0.032, 44); discGeo.rotateX(Math.PI / 2);
        const backMedGeo = new T.CylinderGeometry(MR * 0.42, MR * 0.46, 0.022, 24); backMedGeo.rotateX(Math.PI / 2);
        const faceGeo = new T.CircleGeometry(MR - 0.035, 44);
        const rimGeo = new T.TorusGeometry(MR, 0.034, 10, 44);
        const legGeo = latheGeo([[0.042, -0.5], [0.022, -0.46], [0.02, 0.25], [0.032, 0.46], [0.022, 0.5]], 10);
        const hubColGeo = latheGeo([[0.068, 0], [0.082, 0.03], [0.048, 0.08], [0.062, 0.13], [0.042, 0.18]], 16);
        const stands = NAMES.map((name) => {
          const g = new T.Group(); g.position.set(wx(M[name][0]), 0, wz(M[name][1])); scene.add(g);
          for (let i = 0; i < 3; i++) {
            const a = i * TAU / 3 + 0.5, leg = solid(legGeo, brassDark, Math.sin(a) * 0.19, 0.42, Math.cos(a) * 0.19, g);
            leg.rotation.set(Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42);
            solid(new T.SphereGeometry(0.034, 10, 8), brass, Math.sin(a) * 0.37, 0.022, Math.cos(a) * 0.37, g);
          }
          solid(hubColGeo, brass, 0, 0.68, 0, g);
          solid(new T.TorusGeometry(0.14, 0.014, 6, 20), brassDark, 0, 0.34, 0, g).rotation.x = Math.PI / 2;
          const dial = solid(new T.CylinderGeometry(0.21, 0.21, 0.022, 32), brass, 0, 0.78, 0, g);
          solid(new T.TorusGeometry(0.21, 0.012, 6, 32), brassDark, 0, 0.785, 0, g).rotation.x = Math.PI / 2;
          const head = new T.Group(); head.position.y = HM; g.add(head);
          const yoke = solid(new T.TorusGeometry(MR + 0.075, 0.022, 8, 28, Math.PI), brassDark, 0, 0, 0, head); yoke.rotation.z = Math.PI;
          [-1, 1].forEach((s) => solid(new T.CylinderGeometry(0.034, 0.034, 0.065, 12), brass, s * (MR + 0.075), 0, 0, head).rotation.z = Math.PI / 2);
          solid(new T.CylinderGeometry(0.024, 0.03, 0.4, 10), brassDark, 0, -MR - 0.23, 0, head);
          solid(discGeo, brassDark, 0, 0, 0.018, head);
          solid(backMedGeo, brass, 0, 0, 0.036, head);
          solid(rimGeo, brass, 0, 0, 0, head);
          const glass = new T.Mesh(faceGeo, new T.MeshPhysicalMaterial({ map: name === D.cracked ? crackTex : mirrorTex, color: name === D.cracked ? 0x8a94aa : 0x9fb0cc, metalness: 0.42, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06, emissive: name === D.cracked ? 0x101420 : 0x222c42, envMapIntensity: 1.5 }));
          glass.rotation.y = Math.PI; glass.position.z = -0.005; head.add(glass);
          const rime = new T.Mesh(faceGeo, rimeMat()); rime.rotation.y = Math.PI; rime.position.z = -0.012; rime.renderOrder = 3; head.add(rime);
          const rimeBack = new T.Mesh(faceGeo, rime.material); rimeBack.position.z = 0.036; rimeBack.scale.setScalar(MR / (MR - 0.035)); rimeBack.renderOrder = 3; head.add(rimeBack);
          const seal = new T.Mesh(sealGeo, sealMat); seal.position.z = 0.049; seal.renderOrder = 4; head.add(seal);
          const pointer = solid(new T.BoxGeometry(0.03, 0.012, 0.19), lugMat, 0, 0.79 - HM, -0.1, head, true);
          const halo = glow(0xcfe2ff, 0); halo.scale.set(1.9, 1.9, 1); halo.position.z = -0.05; head.add(halo);
          const ringM = new T.Mesh(new T.RingGeometry(0.56, 0.62, 48), new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide }));
          ringM.rotation.x = -Math.PI / 2; ringM.position.y = 0.03; g.add(ringM);
          return { name, g, head, glass, halo, hold: ringM, dial, pointer, rime, k: 0, litK: 0, nearK: 0 };
        });

        // ---- The chart shelf: carved stone arch, panelled cedar press, forged riveted hinges, biconvex lens & real lapis smudge ----
        const shelf = new T.Group();
        const SB = bearing(SHELF_N[0], SHELF_N[1]);
        shelf.position.set(wx(D.shelf[0]), 0, wz(D.shelf[1])); shelf.rotation.y = -SB * RAD;
        scene.add(shelf);
        const TUBE = 0.42, DEPTH = 0.75;
        const pierTex = stoneTex.clone(); pierTex.needsUpdate = true; rep(pierTex, 0.5, 1.1);
        const pierBump = masonryKit.bump.clone(); pierBump.needsUpdate = true; rep(pierBump, 0.5, 1.1);
        const pierMat = paint({ color: 0xffffff, map: pierTex, bumpMap: pierBump, bumpScale: 0.9, roughness: 0.84 }), PZ = TUBE + DEPTH / 2 + 0.2, PD = DEPTH + 0.3;
        [-1.1, 1.1].forEach((x) => solid(new T.BoxGeometry(1.0, WH, PD), pierMat, x, WH / 2, PZ, shelf));
        solid(new T.BoxGeometry(1.2, WH - 2.05, PD), pierMat, 0, (WH + 2.05) / 2, PZ, shelf);
        solid(new T.BoxGeometry(1.2, 0.35, PD), pierMat, 0, 0.175, PZ, shelf);
        solid(new T.BoxGeometry(1.2, 1.7, 0.3), pierMat, 0, 1.2, TUBE + DEPTH + 0.2, shelf, true);
        solid(new T.BoxGeometry(0.7, WH, 2.3), pierMat, -1.45, WH / 2, -0.35, shelf);
        // carved stone architrave jambs & lintel framing the press recess
        [-0.64, 0.64].forEach((x) => solid(new T.BoxGeometry(0.14, 1.82, 0.16), stonePale, x, 1.2, TUBE + 0.08, shelf));
        solid(new T.BoxGeometry(1.48, 0.16, 0.2), stonePale, 0, 2.11, TUBE + 0.06, shelf);
        solid(new T.BoxGeometry(1.48, 0.12, 0.2), stoneDark, 0, 0.32, TUBE + 0.06, shelf);

        solid(new T.BoxGeometry(1.2, 1.7, 0.06), paint({ map: cedarTex, color: 0x422616, roughness: 0.72 }), 0, 1.2, TUBE + DEPTH - 0.03, shelf, true);
        [-0.56, 0.56].forEach((x) => solid(new T.BoxGeometry(0.08, 1.7, DEPTH), cedar, x, 1.2, TUBE + DEPTH / 2, shelf));
        [0.39, 2.01].forEach((y) => solid(new T.BoxGeometry(1.2, 0.08, DEPTH), cedar, 0, y, TUBE + DEPTH / 2, shelf));
        [0.8, 1.25, 1.7].forEach((y) => solid(new T.BoxGeometry(1.04, 0.03, DEPTH - 0.1), cedar, 0, y, TUBE + DEPTH / 2, shelf, true));
        // rolled charts on the shelves + chartCase in pewter/brass/leather
        const rollMat = paint({ map: chartPaperTex, color: 0xc2b290, roughness: 0.85, emissive: 0x0c0804 });
        [[-0.3, 0.86], [-0.14, 0.86], [0.26, 0.86], [-0.34, 1.76], [0.1, 1.76], [0.3, 1.76]].forEach(([x, y]) => {
          const r = solid(new T.CylinderGeometry(0.045, 0.045, 0.5, 12), rollMat, x, y, TUBE + DEPTH / 2, shelf, true); r.rotation.x = Math.PI / 2;
          solid(new T.CylinderGeometry(0.047, 0.047, 0.025, 12), brassDark, x, y, TUBE + DEPTH / 2, shelf, true).rotation.x = Math.PI / 2;
        });
        const chartCase = new T.Group(); chartCase.position.set(0.02, 1.35, TUBE + 0.34); chartCase.rotation.z = Math.PI / 2 - 0.12; shelf.add(chartCase);
        solid(new T.CylinderGeometry(0.075, 0.075, 0.66, 20), tin, 0, 0, 0, chartCase, true);
        [-0.33, 0.33].forEach((y) => solid(new T.CylinderGeometry(0.082, 0.082, 0.07, 20), brass, 0, y, 0, chartCase, true));
        [-0.14, 0.14].forEach((y) => solid(new T.TorusGeometry(0.077, 0.008, 6, 20), brassDark, 0, y, 0, chartCase, true).rotation.x = Math.PI / 2);
        solid(new T.BoxGeometry(0.03, 0.5, 0.012), paint({ map: leatherTex, color: 0x623c24, roughness: 0.65 }), 0, 0, 0.078, chartCase, true);
        solid(new T.CylinderGeometry(0.0765, 0.0765, 0.3, 18, 1, true, 2.4, 1.5), new T.MeshStandardMaterial({ color: 0x16100e, roughness: 0.94 }), 0, -0.1, 0, chartCase, true);
        const caseGlow = glow(0xffe6b0, 0); caseGlow.scale.set(0.9, 0.7, 1); caseGlow.position.set(0, 1.35, TUBE + 0.2); shelf.add(caseGlow);
        const caseLight = new T.PointLight(0xffd9a0, 0, 7, 1.5); caseLight.position.set(0, 1.5, -0.5); shelf.add(caseLight);

        const hinge = new T.Group(); hinge.position.set(-0.52, 0, TUBE); shelf.add(hinge);
        solid(new T.BoxGeometry(1.04, 1.46, 0.07), cedar, 0.52, 1.2, -0.035, hinge);
        // carved panelled door rails & sunken stiles on cedar press
        [0.54, 1.86].forEach((y) => solid(new T.BoxGeometry(0.98, 0.1, 0.024), wood, 0.52, y, -0.072, hinge, true));
        [0.12, 0.92].forEach((x) => solid(new T.BoxGeometry(0.1, 1.38, 0.024), wood, x, 1.2, -0.072, hinge, true));
        // forged riveted iron strap hinges
        [0.68, 1.2, 1.72].forEach((y) => {
          solid(new T.BoxGeometry(0.96, 0.068, 0.088), iron, 0.48, y, -0.036, hinge, true);
          for (let q = 0; q < 4; q++) solid(new T.SphereGeometry(0.012, 6, 5), brassDark, 0.14 + q * 0.24, y, -0.082, hinge, true);
        });
        solid(new T.CylinderGeometry(0.2, 0.2, 0.032, 28), brass, 0.52, HM, -0.082, hinge, true).rotation.x = Math.PI / 2;
        solid(new T.TorusGeometry(0.205, 0.016, 8, 28), brassDark, 0.52, HM, -0.095, hinge, true);
        // turned Da Vinci stepped optical barrel & biconvex crystal burning-glass lens
        const tube = solid(latheGeo([[0.12, 0], [0.115, 0.08], [0.092, 0.12], [0.09, TUBE - 0.12], [0.105, TUBE - 0.04], [0.098, TUBE - 0.01]], 24), brass, 0.52, HM, -0.04, hinge); tube.rotation.x = -Math.PI / 2;
        solid(new T.TorusGeometry(0.104, 0.02, 10, 28), brass, 0.52, HM, -TUBE, hinge, true);
        solid(new T.TorusGeometry(0.095, 0.014, 8, 24), brassDark, 0.52, HM, -TUBE * 0.55, hinge, true);
        const lensGeo = new T.SphereGeometry(0.084, 24, 18); lensGeo.scale(1, 1, 0.24);
        const lens = new T.Mesh(lensGeo, new T.MeshPhysicalMaterial({ color: 0x4a6490, roughness: 0.06, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.78, envMapIntensity: 1.8 }));
        lens.position.set(0.52, HM, -TUBE - 0.008); hinge.add(lens);
        const lensGlow = glow(0xfff0c8, 0); lensGlow.scale.set(0.9, 0.9, 1); lensGlow.position.set(0.52, HM, -TUBE - 0.03); hinge.add(lensGlow);

        // Realistic crushed ultramarine mineral lapis lazuli thumbprint smudge on the edge of the press
        const lapisTex = P.canvasTex(128, 128, (g, w) => {
          g.clearRect(0, 0, w, w);
          const cx = w / 2, cy = w / 2;
          const base = g.createRadialGradient(cx, cy, 4, cx + 2, cy - 2, 52);
          base.addColorStop(0, 'rgba(30,64,146,0.92)'); base.addColorStop(0.55, 'rgba(42,84,176,0.72)'); base.addColorStop(0.85, 'rgba(20,42,102,0.28)'); base.addColorStop(1, 'rgba(14,28,68,0)');
          g.fillStyle = base;
          g.beginPath(); g.ellipse(cx, cy, 42, 54, -0.18, 0, TAU); g.fill();
          // concentric organic fingerprint whorl ridges
          g.strokeStyle = 'rgba(18,38,94,0.68)'; g.lineWidth = 2.0;
          for (let r = 8; r <= 40; r += 5.5) {
            g.beginPath(); g.ellipse(cx - 2, cy + 2, r * 0.78, r, -0.18, 0.2, TAU - 0.4); g.stroke();
          }
          g.strokeStyle = 'rgba(116,154,232,0.34)'; g.lineWidth = 1.4;
          for (let r = 10; r <= 38; r += 5.5) {
            g.beginPath(); g.ellipse(cx + 1, cy - 1, r * 0.76, r * 0.96, -0.18, 0.6, TAU - 0.9); g.stroke();
          }
          // microscopic mineral pyrite specks inside the lapis powder
          g.fillStyle = 'rgba(232,202,126,0.75)';
          for (let i = 0; i < 18; i++) { const a = rnd() * TAU, rr = rnd() * 34; g.fillRect(cx + Math.cos(a) * rr * 0.75, cy + Math.sin(a) * rr, 1.5, 1.5); }
        });
        const lapis = new T.Mesh(new T.PlaneGeometry(0.068, 0.088), new T.MeshStandardMaterial({ map: lapisTex, transparent: true, opacity: 1, roughness: 0.92, metalness: 0.04, alphaTest: 0.04, depthWrite: false }));
        lapis.position.set(0.56, 1.42, TUBE - 0.004); lapis.rotation.y = Math.PI; shelf.add(lapis);
        // (13-12, Pope-E) his note, propped at the foot of the left jamb, its seal of soot outward
        const noteTex = P.canvasTex(96, 64, (g, w, h) => {
          h = h || 64; g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,60,40,0.5)'; g.lineWidth = 1;
          [52, 61, 47, 58, 40].forEach((len, i) => { g.beginPath(); g.moveTo(10, 14 + i * 7); g.lineTo(10 + len, 14 + i * 7); g.stroke(); });   // (no rnd: the room's seeded scenery stays as it was)
          g.strokeStyle = 'rgba(20,14,10,0.85)'; g.lineWidth = 3; g.beginPath(); g.arc(w - 20, h - 18, 9, 0, TAU); g.stroke();
          g.beginPath(); g.moveTo(w - 32, h - 18); g.lineTo(w - 8, h - 19); g.stroke();
        });
        const ashNote = new T.Mesh(new T.PlaneGeometry(0.16, 0.107), new T.MeshStandardMaterial({ map: noteTex, roughness: 0.95, metalness: 0, side: T.DoubleSide }));
        ashNote.position.set(-0.5, 1.02, TUBE - 0.03); ashNote.rotation.set(-0.12, Math.PI, 0.06); shelf.add(ashNote);
        const shelfPoint = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(shelf.matrixWorld);

        // ---- The light itself: the thread from the slit, a bright core and a soft sleeve for each leg of its way, motes of dust
        // that it catches, and what it does where it ends (a patch on the wall, a dull star in the broken glass) ----
        const beamGeo = new T.CylinderGeometry(1, 1, 1, 10, 1, true);
        const beamMat = (op) => new T.MeshBasicMaterial({ color: 0xd4e6ff, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide, fog: false });
        const NSEG = 14, up = new T.Vector3(0, 1, 0), tv = new T.Vector3();
        const legs = [];
        for (let i = 0; i < NSEG; i++) {
          const core = new T.Mesh(beamGeo, beamMat(1)), sleeve = new T.Mesh(beamGeo, beamMat(0.2)), haze = new T.Mesh(beamGeo, beamMat(0.06));
          [core, sleeve, haze].forEach((m) => { m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m); });
          const end = glow(0xd4e6ff, 0); end.renderOrder = 6; scene.add(end);
          legs.push({ core, sleeve, haze, end });
        }
        const lay = (m, ax, ay, az, bx, by, bz, rad) => {
          tv.set(bx - ax, by - ay, bz - az); const len = tv.length();
          m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); m.scale.set(rad, len, rad);
          m.quaternion.setFromUnitVectors(up, tv.normalize()); m.visible = len > 0.01;
        };
        const thread = { core: new T.Mesh(beamGeo, beamMat(1)), sleeve: new T.Mesh(beamGeo, beamMat(0.2)) };
        [thread.core, thread.sleeve].forEach((m) => { m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); });
        const NT = lowPower ? 40 : 70, threadPos = new Float32Array(NT * 3), threadMotes = [];
        for (let i = 0; i < NT; i++) threadMotes.push({ u: rnd(), a: rnd() * TAU, r: 0.015 + rnd() * 0.09, sp: 0.012 + rnd() * 0.03 });
        const threadGeo = new T.BufferGeometry(); threadGeo.setAttribute('position', new T.BufferAttribute(threadPos, 3));
        const threadMat = new T.PointsMaterial({ map: glowTex, color: 0xe6f0ff, size: 0.06, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false });
        const threadPts = new T.Points(threadGeo, threadMat); threadPts.frustumCulled = false; threadPts.renderOrder = 6; scene.add(threadPts);
        const deadStar = glow(0xaab8d8, 0, starTex); deadStar.scale.set(2.3, 2.3, 1); deadStar.renderOrder = 7; scene.add(deadStar);
        const NM = lowPower ? 140 : 260, motePos = new Float32Array(NM * 3), motes = [];
        for (let i = 0; i < NM; i++) motes.push({ u: rnd(), a: rnd() * TAU, r: 0.02 + rnd() * 0.1, sp: 0.01 + rnd() * 0.02, ph: rnd() * TAU });
        const moteGeo = new T.BufferGeometry(); moteGeo.setAttribute('position', new T.BufferAttribute(motePos, 3));
        const moteMat = new T.PointsMaterial({ map: glowTex, color: 0xe6f0ff, size: 0.07, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false });
        const motePts = new T.Points(moteGeo, moteMat); motePts.frustumCulled = false; motePts.renderOrder = 6; scene.add(motePts);
        const beamLight = new T.PointLight(0xbcd4ff, 0, 5, 1.6); scene.add(beamLight);
        const firstLight = new T.PointLight(0xbcd4ff, 0, 4.5, 1.6); firstLight.position.set(wx(M.I[0]), HM + 0.2, wz(M.I[1]) + 0.3); scene.add(firstLight);
        // the founders' lamp, once she has handed it over: low on the floor by the pier
        const lampG = new T.Group(); lampG.position.set(wx(1.9), 0, wz(-2.1)); lampG.visible = false; scene.add(lampG);
        solid(new T.CylinderGeometry(0.07, 0.1, 0.09, 12), brass, 0, 0.045, 0, lampG);
        const lampFlame = glow(0xffc070, 0.9); lampFlame.scale.set(0.34, 0.42, 1); lampFlame.position.y = 0.2; lampG.add(lampFlame);
        const lampLight = new T.PointLight(0xffb868, 0, 7, 1.5); lampLight.position.y = 0.35; lampG.add(lampLight);

        // ---- Hermes by the door with his lantern, ashamed of his own floor; Aurelia by the shelf he shut ----
        let HMn = null;
        try { HMn = P.buildHermes(T, glowTex); HMn.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(HMn.hermes); } catch (e) { HMn = null; }
        const HERMES_AT = [-8.3, -1.0], AURELIA_AT = [5.0, -8.2];
        const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
        if (HMn) { HMn.hermes.position.set(wx(HERMES_AT[0]), 0.02, wz(HERMES_AT[1])); HMn.hermes.rotation.y = faceYaw(-wx(HERMES_AT[0]), -wz(HERMES_AT[1])); }
        const hermesLight = new T.PointLight(0xffc27a, 0.9, 5, 1.6); hermesLight.position.set(wx(HERMES_AT[0]) + 0.4, 1.2, wz(HERMES_AT[1])); scene.add(hermesLight);
        let aurelia = null;
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.1 });
          if (aurelia.userData.lift) aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          aurelia.position.set(wx(AURELIA_AT[0]), 0.02, wz(AURELIA_AT[1]));
          aurelia.rotation.y = faceYaw(wx(D.shelf[0]) - wx(AURELIA_AT[0]), wz(D.shelf[1]) - wz(AURELIA_AT[1]));
          scene.add(aurelia);
        } catch (e) { aurelia = null; }

        if (SC.env) SC.env(renderer, scene, { mode: 'alpine' });
        let fx = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HMn, {
              env: { mode: 'alpine' },
              look: { bloom: 0.95, threshold: 0.72, knee: 0.22, vignette: 0.5, grain: 0.04, ca: 0.08, sat: 1.0, contrast: 1.05, gain: [0.97, 1.0, 1.06], shade: 0.32, shadeColor: [0.26, 0.32, 0.56] },
              sandColor: 0x8a8e9c, printsOn: false, scale: 1, wind: [0.02, 0, 0.01], ambient: null, sparkColor: 0xd4e6ff, stepDust: false
            });
          }
        } catch (e) { fx = null; }

        const starShows = () => {
          const o = camera.position, mx = o.x, my = o.y - WH, mz = o.z, b = mx * STAR[0] + my * STAR[1] + mz * STAR[2], cc = mx * mx + my * my + mz * mz - R * R, t = -b + Math.sqrt(Math.max(0, b * b - cc));
          const hx = mx + STAR[0] * t, hy = my + STAR[1] * t, hz = mz + STAR[2] * t, a = -dome.rotation.y, lx = hx * Math.cos(a) + hz * Math.sin(a), lz = -hx * Math.sin(a) + hz * Math.cos(a);
          return Math.abs(lx) < R * Math.sin(SLIT_HALF) && Math.atan2(hy, -lz) < SLIT_END - 0.03 && hy > 0;
        };
        return { T, renderer, scene, camera, lowPower, fx, hemi, moon, starShows, threadMotes, threadPos, threadGeo, threadMat, sectors, dome, domeIn, domeOut, cap, lugs, slitMark, outside, sky, starSets, polaris, stands, braziers, shelf, hinge, lens, lensGlow, lapis, chartCase, caseGlow, caseLight,
          legs, lay, thread, deadStar, motes, motePos, moteGeo, moteMat, beamLight, firstLight, lampG, lampFlame, lampLight, stairGlow, stairLight, hermes: HMn && HMn.hermes, H: HMn, aurelia, hermesLight,
          nutAt, shelfPoint, white: new T.Color(0xffffff), warm: new T.Color(0xfff2d0), pin: null, smokeAcc: 0, breathT: 0, doorOpen: 0, threadK: 0, beamK: 0, lampK: 0,
          obs, obsBody, squall, squallTex, puffs, leaf, westDoor: [dirOf(265)[0] * R * 0.94, -dirOf(265)[1] * R * 0.94], snowAcc: 0, leafK: 0,
          cam: { p: null, l: null, yaw: 0, pitch: 48, tYaw: 0, tPitch: 48, dist: 1, tDist: 1, fov: 45 } };
      }

      // ---- The camera: inside, looking up at the dome, while she turns it; the whole room from the south once the light is in ----
      function cameraPhase() {
        if (view.winT >= 0 && view.winT < 7) return 'shelf';
        return slitDone() && view.homeT > HOME_S ? 'room' : 'dome';
      }
      function shotFor(ph) {
        const c = W.cam, asp = W.camera.aspect || 1.6;
        if (ph === 'dome') {
          // from the south side of the room, at a man's height: the north wall low in the frame, the dome and its slit above.
          // The eye turns a little toward the slit, but never while her hand is on the dome: the brass must stay under her hand
          if (!(view.grab && view.grab.kind === 'dome')) view.domeYaw = clamp(slit * 0.5, -30, 30);
          const yaw = view.domeYaw * RAD, pit = (asp < 1 ? 47 : 44) * RAD, eye = [0, 2.3, 2.4];   // from the step of the pier, over the tube of the telescope: from here her star shows in the slit, under the brass ring of the crown
          return { p: eye, l: [eye[0] + Math.sin(yaw) * Math.cos(pit) * 10, eye[1] + Math.sin(pit) * 10, eye[2] - Math.cos(yaw) * Math.cos(pit) * 10], fov: asp < 1 ? 78 : 66 };
        }
        if (ph === 'shelf') {
          const s = [wx(D.shelf[0]), wz(D.shelf[1])], n = [SHELF_N[0], -SHELF_N[1]];
          return { p: [s[0] + n[0] * 4.0 - n[1] * 1.4, 1.8, s[1] + n[1] * 4.0 + n[0] * 1.4], l: [s[0] - n[0] * 0.7, 1.25, s[1] - n[1] * 0.7], fov: 45 };
        }
        const tv = Math.tan(45 * Math.PI / 360), pit = c.pitch * RAD, yaw = c.yaw * RAD;
        const d = Math.max((R + (asp < 1 ? 0.35 : 0.75)) / (tv * asp), (R * Math.sin(pit) + (WH * 0.5 + 0.9) * Math.cos(pit) + 0.5) / tv) * c.dist;
        const l = [0, 0.4, (asp < 1 ? -1.1 : -0.25) * Math.cos(pit)];
        return { p: [l[0] + Math.sin(yaw) * Math.cos(pit) * d, l[1] + Math.sin(pit) * d, l[2] + Math.cos(yaw) * Math.cos(pit) * d], l, fov: 45 };
      }
      function placeCamera(dt, now, snap) {
        const cam = W.camera, c = W.cam;
        let p, l, fov = 45;
        const cf = cine && cine.active ? cine.frame(dt) : W.pin;
        if (cf) { p = cf.p; l = cf.l; snap = true; fov = 45; }
        else {
          const ph = cameraPhase();
          if (ph !== view.phase) {
            if (ph === 'room' && view.phase === 'dome') view.fresh = false;
            view.phase = ph; if (el.stage) el.stage.setAttribute('data-phase', ph);
          }
          const k = reduced() ? 1 : Math.min(1, dt * 5);
          c.yaw += (c.tYaw - c.yaw) * k; c.pitch += (c.tPitch - c.pitch) * k; c.dist += (c.tDist - c.dist) * k;
          const s = shotFor(ph);
          p = s.p.slice(); l = s.l.slice(); fov = s.fov;
          // the eye breathes a little, but holds its breath while her hand is on a mirror or on the dome: the brass must not slip under her finger
          if (!view.grab) view.swayT += dt;
          if (!reduced() && !planView) { const t = view.swayT; p[0] += Math.sin(t * 0.19) * 0.04; p[1] += Math.sin(t * 0.23) * 0.025; }
        }
        if (!c.p || snap || reduced()) { c.p = p.slice(); c.l = l.slice(); c.fov = fov; }
        else {
          // (while her hand is on a mirror the eye does not glide either: the glass must stay under her finger, one for one)
          const k = view.grab && view.grab.kind === 'mirror' ? 0 : 1 - Math.exp(-dt * (view.grab && view.grab.kind === 'orbit' ? 14 : 2.4));
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
          c.fov += (fov - c.fov) * k;
        }
        if (Math.abs(cam.fov - c.fov) > 0.01) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
      }
      function openingShots() {
        return [
          { out: true, from: { p: [-30, -6.5, 34], l: [0, 4.5, 0] }, to: { p: [-21, -3.5, 27], l: [0, 5, 0] }, dur: 5.5, kicker: 'STATION 29', title: 'THE COLD DOME', line: 'We came over the pass at dusk. My dome is dark. Only one lamp burns, high on the terrace, and it is not mine.' },
          { out: true, from: { p: [-13.5, 1.5, 2.6], l: [-R, 1.2, 0.5] }, to: { p: [-10.6, 1.6, 1.3], l: [-R, 1.2, 0.5] }, dur: 3.6, line: 'The door stood open. The snow had walked in before us.' },
          { from: { p: [-5.6, 1.7, 1.2], l: [2.5, 1.0, -0.6] }, to: { p: [-4.4, 1.9, 2.6], l: [3.5, 0.9, -1.6] }, dur: 5.6, line: 'The Ashes have turned every mirror to the wall, broken the glass of one, and left their braziers smoking on my floor.' }
        ];
      }
      function endingShots() {
        const s = [wx(D.shelf[0]), wz(D.shelf[1])], n = [SHELF_N[0], -SHELF_N[1]], g = dirOf(78), gp = [g[0] * R, -g[1] * R];
        return [
          { from: { p: [s[0] + n[0] * 5.6 - n[1] * 2.2, 2.0, s[1] + n[1] * 5.6 + n[0] * 2.2], l: [s[0] - n[0] * 0.6, 1.25, s[1] - n[1] * 0.6] }, to: { p: [s[0] + n[0] * 2.7 - n[1] * 0.9, 1.6, s[1] + n[1] * 2.7 + n[0] * 0.9], l: [s[0] - n[0] * 0.8, 1.32, s[1] - n[1] * 0.8] }, dur: 6.5, line: 'The shelf he shut in 1971. Inside, dry as the day he closed it: the chart case.' },
          { from: { p: [gp[0] - g[0] * 5.2 + 1.2, 1.5, gp[1] + g[1] * 5.2 + 1.0], l: [gp[0], 1.5, gp[1]] }, to: { p: [gp[0] - g[0] * 3.2 + 0.5, 1.6, gp[1] + g[1] * 3.2 + 0.4], l: [gp[0], 1.7, gp[1]] }, dur: 5.5, line: 'Up the terrace stair, the lamp still burns. Someone is waiting.' }
        ];
      }

      // ---- Pointing ----
      const rayAt = (cx, cy) => {
        const T = W.T, r = el.stage3d.getBoundingClientRect(), ray = new T.Raycaster();
        ray.setFromCamera(new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), W.camera);
        return ray.ray;
      };
      // where a point of the room (metres) lies on the stage, in its own pixels
      function stagePoint(x, y, z) {
        const v = new W.T.Vector3(x, y, z).project(W.camera), r = el.stage.getBoundingClientRect();
        return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height, r, v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05];
      }
      // the point of the level of the mirrors under the pointer, in paces
      function levelAt(cx, cy) {
        const r = rayAt(cx, cy), o = r.origin, d = r.direction;
        if (Math.abs(d.y) < 1e-4) return null;
        const t = (HM - o.y) / d.y;
        return t > 0 ? [(o.x + d.x * t) / U, -(o.z + d.z * t) / U] : null;
      }
      // the bearing of the point of the dome under the pointer (seen from the middle of the room), or null off the dome
      function domeAt(cx, cy) {
        const r = rayAt(cx, cy), o = r.origin, d = r.direction;
        const mx = o.x, my = o.y - WH, mz = o.z, b = mx * d.x + my * d.y + mz * d.z, cc = mx * mx + my * my + mz * mz - R * R, disc = b * b - cc;
        if (disc < 0) return null;
        const t = -b + Math.sqrt(disc);
        if (t <= 0) return null;
        const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
        return y > WH + 0.15 ? bearing(x, -z) : null;
      }
      function mirrorUnder(cx, cy) {
        if (!W) return null;
        const rect = el.stage.getBoundingClientRect(), x = cx - rect.left, y = cy - rect.top;
        let best = null;
        W.stands.forEach((s) => {
          const c = stagePoint(s.g.position.x, HM, s.g.position.z), e = stagePoint(s.g.position.x, HM + 0.5, s.g.position.z), f = stagePoint(s.g.position.x, 0.4, s.g.position.z);
          if (!c[3]) return;
          const rad = Math.max(24, Math.hypot(e[0] - c[0], e[1] - c[1]) * 1.25);
          const d = Math.min(Math.hypot(x - c[0], y - c[1]), Math.hypot(x - f[0], y - f[1]) * 1.5);
          if (d <= rad && (!best || d < best.d)) best = { name: s.name, d };
        });
        return best ? best.name : null;
      }
      function dropGrab() {
        const g = view.grab;
        view.grab = null;
        if (el.stage3d) el.stage3d.classList.remove('is-grab', 'is-held');
        if (g && g.kind === 'dome' && slitMode !== 'settle') slitMode = 'free';
        if (g && g.kind === 'mirror') releaseMirror(g.name, g.turned, g.rest);
      }
      function bindPointer() {
        const c = el.stage3d;
        if (!c || c.__colddomePointer) return;
        c.__colddomePointer = true;
        c.addEventListener('pointerdown', (e) => {
          if (!W || (cine && cine.active) || (e.pointerType === 'mouse' && e.button !== 0) || view.grab) return;
          let g = null;
          if (!slitDone()) {
            const b = domeAt(e.clientX, e.clientY);
            if (b != null) { g = { kind: 'dome', off: angDiff(slit, b), want: slit }; slitMode = 'held'; slitHold = 0; view.domeTouched = true; if (!towerSound('dome_turn_loop', { volume: 0.3 })) cue('groan'); }
          } else if (!isDone() && !winning) {
            const name = mirrorUnder(e.clientX, e.clientY);
            if (name) { g = { kind: 'mirror', name, off: null, turned: 0, last: aim[name], rest: null }; select(name, true); wipe(name); }
          }
          if (!g && slitDone() && !planView) g = { kind: 'orbit', yaw: W.cam.tYaw, pitch: W.cam.tPitch };
          if (!g) return;
          e.preventDefault();
          try { c.setPointerCapture(e.pointerId); } catch (err) {}
          Object.assign(g, { id: e.pointerId, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY });
          view.grab = g;
          c.classList.toggle('is-held', g.kind !== 'orbit');
          if (el.stage) el.stage.focus({ preventScroll: true });
        });
        c.addEventListener('pointermove', (e) => {
          if (!W) return;
          const g = view.grab;
          if (!g || g.id !== e.pointerId) {
            if (e.pointerType === 'mouse' && !(cine && cine.active)) {
              const h = !slitDone() ? (domeAt(e.clientX, e.clientY) != null ? 'dome' : null) : (!isDone() ? mirrorUnder(e.clientX, e.clientY) : null);
              view.hover = h; c.classList.toggle('is-grab', !!h);
            }
            return;
          }
          g.cx = e.clientX; g.cy = e.clientY;
          if (g.kind === 'orbit') {
            W.cam.tYaw = clamp(g.yaw - (g.cx - g.sx) * 0.22, -42, 42);
            W.cam.tPitch = clamp(g.pitch + (g.cy - g.sy) * 0.18, 30, 68);
          }
        });
        const end = (e) => { const g = view.grab; if (!g || g.id !== e.pointerId) return; dropGrab(); };
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        window.addEventListener('blur', () => { if (view.grab) dropGrab(); });   // the window lost mid-drag (Cmd-Tab): no pointerup will come
        c.addEventListener('pointerleave', () => { if (!view.grab) { view.hover = null; c.classList.remove('is-grab'); } });
        c.addEventListener('wheel', (e) => { if (!W || !slitDone() || (el.howto && el.howto.contains(e.target))) return; e.preventDefault(); W.cam.tDist = clamp(W.cam.tDist * Math.exp(e.deltaY * 0.001), 0.62, 1.12); }, { passive: false });
      }
      // her hand, each frame: asked again of the scene because the camera drifts under a hand that holds still
      function followHand() {
        const g = view.grab;
        if (!g || !W) return;
        if (g.kind === 'dome') {
          const b = domeAt(g.cx, g.cy);
          if (b != null) { g.want = norm180(b + g.off); if (Math.abs(angDiff(g.want, slit)) > 3 && get(DOME_KEY) !== 'true') set(DOME_KEY, 'true'); }
        } else if (g.kind === 'mirror') {
          const p = levelAt(g.cx, g.cy);
          if (!p) return;
          const v = sub(p, M[g.name]);
          if (Math.hypot(v[0], v[1]) < 0.5) return;                // too near its axis to say which way the hand has gone
          const b = bearing(v[0], v[1]);
          // a touch that has not yet moved a finger's breadth (10 px) only wipes: the glass does not turn under a tap
          if (!g.moved) { if (Math.hypot(g.cx - g.sx, g.cy - g.sy) < 10) return; g.moved = true; g.off = null; }
          if (g.off == null) { g.off = angDiff(aim[g.name], b); return; }
          const want = norm360(b + g.off);
          // how far her hand is from the axis on the screen decides how fine her turn is (and the pull: a degree at most)
          const c = stagePoint(wx(M[g.name][0]), HM, wz(M[g.name][1])), far = Math.hypot(g.cx - c[2].left - c[0], g.cy - c[2].top - c[1]);
          g.rest = leadMirror(g.name, want, clamp(Math.atan2(3, Math.max(8, far)) / RAD, 0.6, DETENT));
          g.turned += Math.abs(angDiff(aim[g.name], g.last)); g.last = aim[g.name];
        }
      }

      // ---- On the scene: the numerals of the stands, north, the glass and its ring that fills, the two finds, the ghost hand ----
      function buildHud() {
        const hud = el.stage && el.stage.querySelector('.chasm3d-hud');
        if (!hud || marks) return;
        const box = document.createElement('div');
        box.className = 'colddome-marks';
        const stands = NAMES.map((name, i) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'cd-mark' + (name === D.cracked ? ' is-cracked' : ''); b.textContent = name;
          b.setAttribute('aria-label', 'Mirror ' + name + (name === D.cracked ? ', its glass is broken' : '') + '. Arrow keys turn it; hold Shift for a fine turn.');
          b.addEventListener('click', () => { select(name, false, true); });
          b.addEventListener('focus', () => { if (slitDone() && !isDone()) select(name, true); });
          box.appendChild(b);
          return { name, node: b, i };
        });
        const mk = (cls, html) => { const s = document.createElement('span'); s.className = cls; s.innerHTML = html; s.setAttribute('aria-hidden', 'true'); box.appendChild(s); return s; };
        const north = mk('cd-north', 'N');
        const glass = mk('cd-glass', '<svg viewBox="0 0 44 44"><circle class="cd-ring-bg" cx="22" cy="22" r="18"/><circle class="cd-ring" cx="22" cy="22" r="18" pathLength="1"/></svg><b>The burning-glass · from V only</b>');
        const fnd = Object.keys(FINDS).map((id) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'cd-find'; b.setAttribute('aria-label', FINDS[id].label); b.title = FINDS[id].label;
          b.innerHTML = '<i aria-hidden="true">✦</i>';
          b.addEventListener('click', () => find(id));
          box.appendChild(b);
          return { id, node: b };
        });
        hud.insertBefore(box, hud.firstChild);
        marks = { box, stands, north, glass, finds: fnd, ring: glass.querySelector('.cd-ring'), on: null };
        ghost = document.createElement('div');
        ghost.className = 'colddome-ghost'; ghost.hidden = true; ghost.setAttribute('aria-hidden', 'true');
        ghost.innerHTML = '<i></i><svg viewBox="0 0 48 58"><path d="M19 31V9a4 4 0 0 1 8 0v14l2.2-.5a3.6 3.6 0 0 1 4.4 2.4l.4 1.2 1.7-.3a3.4 3.4 0 0 1 3.9 2.6l.3 1.5h1a3.2 3.2 0 0 1 3.1 3.5l-.6 9.1C42.9 49.500 37.800 54 30.800 54h-3c-4.400 0-7.600-1.600-10.400-5.200L8.500 37.200a3.400 3.400 0 0 1 5.200-4.300L19 38z"/></svg><b></b>';
        hud.appendChild(ghost);
        paintFinds();
      }
      const GHOST_S = 3.4;
      const HOME_S = 3.6;   // how long the eye stays on the star in the slit before it rises over the room
      function placeHud(now, dt, rm) {
        if (!marks || !W) return;
        const busy = (cine && cine.active) || (el.howto && !el.howto.hidden) || lessonOpen() || (reward && reward.isOpen());
        const room = view.phase === 'room' && !busy, on = !busy && view.phase !== 'shelf';
        if (on !== marks.on) { marks.on = on; marks.box.classList.toggle('is-on', on); }
        marks.box.classList.toggle('is-room', room);
        if (!on) { if (!ghost.hidden) { ghost.hidden = true; view.ghostOn = false; } return; }
        const put = (node, p, shift) => { node.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px) ' + (shift || 'translate(-50%,-50%)'); node.style.visibility = p[3] ? '' : 'hidden'; };
        marks.stands.forEach((m) => {
          const s = W.stands[m.i];
          put(m.node, stagePoint(s.g.position.x, HM + 0.82, s.g.position.z), planView ? 'translate(-50%,-175%)' : null);
          const lit = !!(L && L.lit[m.name]);
          if (lit !== m.lit) { m.lit = lit; m.node.classList.toggle('is-lit', lit); }
          const fro = frost[m.name] > FROST_HOLDS && !isDone();
          if (fro !== m.fro) { m.fro = fro; m.node.classList.toggle('is-frost', fro); }
          const rime = !fro && grow[m.name] > 0 && !isDone();   // the rime creeping back: the numeral pales and pulses, a warning
          if (rime !== m.rime) { m.rime = rime; m.node.classList.toggle('is-rime', rime); }
          const gm = !!(keep.gust && keep.gust.hit.indexOf(m.name) >= 0) && !isDone();   // (12-12) the white rim of a coming gust
          if (gm !== m.gm) { m.gm = gm; m.node.classList.toggle('is-gust', gm); }
        });
        // north: on the wall under the ring; while she looks up at the dome, on the brass itself, low over the north
        if (view.phase === 'dome') { const na = (W.camera.aspect < 1 ? 25 : 16) * RAD; put(marks.north, stagePoint(0, WH + Math.sin(na) * R, -Math.cos(na) * R)); if (slitDone()) marks.north.style.visibility = 'hidden'; }   // once her star is in the slit, nothing is written over it
        else put(marks.north, stagePoint(0, WH + 0.3, -R), 'translate(-50%,-100%)');
        const sp = W.shelfPoint(0, HM, 0), gp = stagePoint(sp.x, sp.y, sp.z);
        put(marks.glass, gp);
        marks.glass.classList.toggle('is-edge', gp[0] > gp[2].width - 96);   // near the right edge its name is written to the left of it
        if (marks.glassName || (marks.glassName = marks.glass.querySelector('b'))) marks.glassName.style.right = gp[0] > gp[2].width - 96 ? Math.max(4, gp[0] + 26 - gp[2].width).toFixed(0) + 'px' : '';   // and never past the edge
        marks.ring.style.strokeDashoffset = String(1 - clamp(heat, 0, 1));
        marks.glass.classList.toggle('is-hot', heat > 0.02 && !isDone());
        marks.glass.classList.toggle('is-done', isDone());
        // (12-12) the ring of the burning-glass: a white rim while a gust comes and blows, ice-blue and shaking when a glass froze
        marks.glass.classList.toggle('is-gust', !!keep.gust && !isDone());
        marks.glass.classList.toggle('is-blow', !!(keep.gust && keep.gust.phase === 'blow') && !isDone());
        marks.glass.classList.toggle('is-frozen', (keep.drain > 0 || view.frozeT < 1.6) && !isDone());
        marks.finds.forEach((f) => {
          const p = f.id === 'walnut' ? stagePoint(W.nutAt[0], 0.06, W.nutAt[1]) : (() => { const q = f.id === 'ashnote' ? W.shelfPoint(-0.5, 1.02, 0.36) : W.shelfPoint(0.56, 1.42, 0.4); return stagePoint(q.x, q.y, q.z); })();
          put(f.node, [clamp(p[0], 22, p[2].width - 22), clamp(p[1], 22, p[2].height - 22), p[2], p[3]]);   // a narrow phone put the shelf's ✦ half off the stage
        });
        // the ghost hand: until she has done it herself, it shows the motion once on the scene (three times at most in a visit)
        let onG = false;
        const idle = !view.grab && now - view.openT > 1500 && !isDone() && !winning;
        const domeTurn = !slitDone() && get(DOME_KEY) !== 'true' && slitMode === 'rest';
        const touchGlass = slitDone() && room && frost.I > 0 && !melting.I && view.homeT > HOME_S + 2.2;   // first the rime, then the turn
        const mirrorTurn = slitDone() && room && get(GESTURE_KEY) !== 'true' && view.homeT > HOME_S + 2.2;
        // (shown three times; if she still has not done it, once more every quarter of a minute)
        if (idle && (domeTurn || touchGlass || mirrorTurn) && view.ghostRuns >= 3) { view.ghostRest = (view.ghostRest || 0) + dt; if (view.ghostRest > 12 && !rm) { view.ghostRest = 0; view.ghostRuns = 2; } }
        if (idle && (domeTurn || touchGlass || mirrorTurn) && view.ghostRuns < 3) {
          if (view.ghostT < 0) view.ghostT = 0; else view.ghostT += dt;
          const u = view.ghostT / GHOST_S;
          if (u >= 1) { view.ghostT = -1; view.ghostRuns += rm ? 3 : 1; }
          else {
            onG = true;
            const k = rm ? 0 : ease(clamp((u - 0.2) / 0.55, 0, 1));
            let p;
            if (domeTurn) {
              // along the dome, from the slit toward the north: a way to push it, the way it must go
              const b = (slit + (0 - slit) * 0.55 * k + 9) * RAD, a = 34 * RAD;
              p = stagePoint(Math.sin(b) * Math.cos(a) * R, WH + Math.sin(a) * R, -Math.cos(b) * Math.cos(a) * R);
              if (ghost.lastChild.textContent !== 'Push the dome round') ghost.lastChild.textContent = 'Push the dome round';
            } else if (touchGlass) {
              // on the glass of Mirror I, and held there: the frost clears under a hand
              const s = W.stands[0];
              p = stagePoint(s.g.position.x, HM, s.g.position.z);
              if (ghost.lastChild.textContent !== 'Touch the glass') ghost.lastChild.textContent = 'Touch the glass';
            } else {
              // round Mirror I, a quarter of a turn: a way to turn it, never the way it must look
              const s = W.stands[0], b = (aim.I + 150 + 70 * k) * RAD;
              p = stagePoint(s.g.position.x + Math.sin(b) * 0.95, HM, s.g.position.z - Math.cos(b) * 0.95);
              if (ghost.lastChild.textContent !== 'Turn the mirror') ghost.lastChild.textContent = 'Turn the mirror';
            }
            const o = rm ? 0.95 : clamp(u / 0.1, 0, 1) * clamp((1 - u) / 0.14, 0, 1);
            const press = rm ? 1 : clamp((u - 0.1) / 0.08, 0, 1) * clamp((0.82 - u) / 0.06, 0, 1);
            ghost.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
            ghost.style.opacity = o.toFixed(2);
            ghost.style.setProperty('--press', press.toFixed(2));
          }
        } else if (view.ghostT >= 0) view.ghostT = -1;
        if (onG !== view.ghostOn) { view.ghostOn = onG; ghost.hidden = !onG; }
      }

      // ---- The frame ----
      function drawBeam(dt, t, rm) {
        const lit = slitDone(), lamp = lampLit();
        // the thread: it comes down the slit to Mirror I (and shows for a moment whenever the slit passes the north)
        const want = lit ? 1 : clamp(1 - Math.abs(slit) / 3.5, 0, 1) * 0.55;
        W.threadK += (want - W.threadK) * Math.min(1, dt * (lit ? 2.2 : 9));
        if (lit) view.threadT += dt;
        const I = W.stands[0].g.position, tk = W.threadK, reach = lit && !rm ? ease(clamp((view.threadT - 0.5) / 1.5, 0, 1)) : 1;
        const top = 16, a = [I.x + STAR[0] * top, HM + STAR[1] * top, I.z + STAR[2] * top], b = [a[0] - STAR[0] * top * reach, a[1] - STAR[1] * top * reach, a[2] - STAR[2] * top * reach];
        W.lay(W.thread.core, a[0], a[1], a[2], b[0], b[1], b[2], 0.011);
        W.lay(W.thread.sleeve, a[0], a[1], a[2], b[0], b[1], b[2], 0.04);
        W.thread.core.material.opacity = tk; W.thread.sleeve.material.opacity = 0.2 * tk;
        W.thread.core.visible = W.thread.sleeve.visible = tk > 0.01 && reach > 0.001;
        W.firstLight.intensity = 1.1 * tk * (reach >= 1 ? 1 : 0);
        // the dust of the room, falling through it
        if (tk > 0.01 && reach > 0.001) {
          const tp = W.threadPos, span = top * reach, ex = [1, 0, 0], ey = [0, -STAR[2], STAR[1]];
          for (let i = 0; i < W.threadMotes.length; i++) {
            const m = W.threadMotes[i];
            if (!rm) m.u = (m.u + m.sp * dt) % 1;
            const d = m.u * span, ang = m.a + (rm ? 0 : t * 0.5), cx = Math.cos(ang) * m.r, cy = Math.sin(ang) * m.r;
            tp[i * 3] = a[0] - STAR[0] * d + ex[0] * cx + ey[0] * cy; tp[i * 3 + 1] = a[1] - STAR[1] * d + ey[1] * cy; tp[i * 3 + 2] = a[2] - STAR[2] * d + ey[2] * cy;
          }
          W.threadGeo.attributes.position.needsUpdate = true;
        }
        W.threadMat.opacity = (reach > 0.001 ? 0.5 * tk : 0) * (isDone() ? 0.5 : 1);
        // the legs of its way through the room
        const on = lit && reach >= 1 && L;
        W.beamK += ((on ? (isDone() ? 0.4 : 1) : 0) - W.beamK) * Math.min(1, dt * (isDone() ? 1.2 : 5));
        W.lampK += ((lamp ? 1 : 0) - W.lampK) * Math.min(1, dt * 2);
        // (once the shelf stands open its glass has swung away with the door: the light rests on Mirror V)
        const all = on ? L.segs : [], segs = all.length && W.doorOpen > 0.25 && all[all.length - 1].hit.type === 'glass' ? all.slice(0, -1) : all, shimmer = rm ? 1 : 0.94 + 0.06 * Math.sin(t * 9);
        let total = 0;
        W.legs.forEach((leg, i) => {
          const s = segs[i];
          if (!s) { leg.core.visible = leg.sleeve.visible = leg.haze.visible = false; leg.end.material.opacity = 0; return; }
          const ax = wx(s.a[0]), az = wz(s.a[1]), bx = wx(s.b[0]), bz = wz(s.b[1]);
          const fade = Math.pow(0.9, i) * (1 - W.lampK) + W.lampK;   // without the lamp each leg is a little fainter than the last
          W.lay(leg.core, ax, HM, az, bx, HM, bz, 0.013);
          const hot = !isDone() ? heat : 0;   // while the glass heats, the whole thread burns brighter
          W.lay(leg.sleeve, ax, HM, az, bx, HM, bz, 0.042 + 0.02 * W.lampK + 0.02 * hot);
          W.lay(leg.haze, ax, HM, az, bx, HM, bz, 0.12 + 0.05 * W.lampK + 0.06 * hot);
          leg.core.material.opacity = W.beamK * shimmer * (0.8 * fade + 0.2);
          leg.sleeve.material.opacity = W.beamK * (0.24 + 0.2 * W.lampK + 0.2 * hot) * fade;
          leg.haze.material.opacity = W.beamK * (0.045 + 0.06 * W.lampK + 0.07 * hot) * fade;
          total += Math.hypot(bx - ax, bz - az);
          // where it lands
          const h = s.hit, e = leg.end;
          e.position.set(bx, HM, bz);
          const big = h.type === 'wall' ? 1.2 : h.type === 'block' ? (/brazier|puff/.test(h.name) ? 1.8 : 1.0) : h.type === 'tube' ? 0.8 : h.type === 'glass' ? (isDone() ? 0.3 : 0.5 + 0.7 * heat) : 0.8;
          e.scale.set(big, big, 1);
          e.material.color.setHex(h.type === 'glass' ? 0xfff0c8 : h.type === 'tube' ? 0xffd9a0 : 0xd4e6ff);
          e.material.opacity = W.beamK * (h.type === 'stand' ? 0.25 : h.type === 'block' && /brazier|puff/.test(h.name) ? 0.42 : 0.6) * (rm ? 1 : 0.9 + 0.1 * Math.sin(t * 13 + i));
        });
        // the dust it catches: a few motes in clean air, a river of them once the lamp is lit
        const n = W.motes.length, pos = W.motePos;
        if (total > 0.1) {
          for (let i = 0; i < n; i++) {
            const m = W.motes[i];
            if (!rm) m.u = (m.u + m.sp * dt) % 1;
            let d = m.u * total, k = 0;
            for (; k < segs.length - 1; k++) { const s = segs[k], len = Math.hypot(wx(s.b[0] - s.a[0]), wz(s.b[1]) - wz(s.a[1])); if (d <= len) break; d -= len; }
            const s = segs[k], ax = wx(s.a[0]), az = wz(s.a[1]), bx = wx(s.b[0]), bz = wz(s.b[1]), len = Math.hypot(bx - ax, bz - az) || 1, f = clamp(d / len, 0, 1);
            const wob = m.r * (1 + 1.3 * W.lampK), ang = m.a + (rm ? 0 : t * 0.4 + m.ph);
            pos[i * 3] = ax + (bx - ax) * f + Math.cos(ang) * wob * (bz - az) / len;
            pos[i * 3 + 1] = HM + Math.sin(ang) * wob;
            pos[i * 3 + 2] = az + (bz - az) * f - Math.cos(ang) * wob * (bx - ax) / len;
          }
          W.moteGeo.attributes.position.needsUpdate = true;
        }
        W.moteMat.opacity = total > 0.1 ? W.beamK * (0.3 + 0.6 * W.lampK) : 0;
        W.moteMat.size = 0.05 + 0.035 * W.lampK;
        // the last thing it touches is lit by it
        const e = on && L.end, last = segs.length ? segs[segs.length - 1] : null;
        if (last) W.beamLight.position.set(wx(last.b[0]) * 0.96, HM + 0.15, wz(last.b[1]) * 0.96);
        W.beamLight.intensity = last ? W.beamK * (e && e.type === 'glass' && !isDone() ? 0.7 + 1.2 * heat : 0.8) : 0;
        const dead = on && e && e.type === 'cracked';
        const III = W.stands[NAMES.indexOf(D.cracked)].g.position;
        W.deadStar.position.set(III.x, HM, III.z);
        W.deadStar.material.opacity += ((dead ? 0.7 * (rm ? 1 : 0.8 + 0.2 * Math.sin(t * 5.3) * Math.sin(t * 2.1)) : 0) - W.deadStar.material.opacity) * Math.min(1, dt * 6);
        W.deadStar.material.rotation = rm ? 0.2 : 0.2 + Math.sin(t * 0.7) * 0.08;
      }
      // the game itself, a frame at a time: it runs whether or not the room can be drawn (without 3D the panel plays it)
      function stepGame(dt) {
        lessonTick();
        const hold = paused();
        if (!hold) playClock += dt;   // (the room's own clock, for the probes: seconds of play, not of a loaded machine)
        if (!slitDone() && !hold) wxT += dt;   // the weather of Part I runs only while the room is in front of her
        followHand();
        stepDome(dt);
        stepMirrors(dt);
        if (!hold) stepFrost(dt);
        stepGust(dt);
        stepKeep(dt);
        L = trace(face);
        const held = !!(view.grab && view.grab.kind === 'mirror');
        if (view.judgeT > 0) view.judgeT -= dt;
        let still = !held && view.judgeT <= 0;
        if (still) for (let i = 0; i < NAMES.length; i++) if (Math.abs(angDiff(aim[NAMES[i]], face[NAMES[i]])) > 0.05) { still = false; break; }
        judgeLight(still);
        stepHeat(dt);
        if (slitDone()) { view.homeT += dt; view.starT += dt; }
        view.wipeT += dt; view.frozeT += dt; view.iceT += dt;
        if (view.winT >= 0) view.winT += dt;
        statusLine();
        if (el.chain && slitDone() && !isDone()) { const c = chainText(); if (el.chain.textContent !== c) { el.chain.textContent = c; paintPicks(); } }
        const rime = NAMES.map((k) => (frost[k] > FROST_HOLDS ? 2 : grow[k] > 0 ? 1 : 0)).join('') + (keep.gust ? keep.gust.phase + keep.gust.hit.join('') : '');
        if (rime !== view.rimeSig) { view.rimeSig = rime; paintPicks(); }
      }
      function drawFrame(now, dt) {
        stepGame(dt);
        if (!W) return;
        const t = now / 1000, rm = reduced(), done = isDone(), lightOn = slitDone();

        // the dome on its ring, and the sky that goes by in its slit
        W.dome.rotation.y = -slit * RAD;
        const near = clamp(1 - Math.abs(slit) / 9, 0, 1);
        const flare = lightOn && !rm ? Math.exp(-view.starT * 1.1) * Math.min(1, view.starT / 0.25) : 0;   // the dome comes home: she flares, and settles
        // the squalls: snow across the slit, the stars gone behind it (and the snow blowing in, at the slit and at the west door)
        const q = view.outside ? 0 : skyQ();
        W.squall.visible = q > 0.01;
        W.squall.material.opacity = 0.93 * q;
        if (!rm) { W.squallTex.offset.x = (W.squallTex.offset.x - dt * (0.035 + 0.03 * q)) % 1; W.squallTex.offset.y = (W.squallTex.offset.y + dt * 0.55) % 1; }
        W.starSets.forEach((pts, i) => { pts.material.opacity = (i ? 0.95 : 0.75) * (1 - 0.96 * q); });
        W.polaris.material.opacity = (0.75 + 0.25 * near) * (1 - 0.97 * q); W.polaris.scale.setScalar(11 + 5 * near + 16 * flare + (rm ? 0 : 0.8 * Math.sin(t * 3.1)));
        if (view.gustWind > 0) view.gustWind = Math.max(0, view.gustWind - dt * 0.28);
        if (W.fx && W.fx.dust && !rm && !view.outside && (q > 0.25 || view.gustWind > 0.05)) {
          W.snowAcc += dt * (W.lowPower ? 8 : 16) * Math.max(q, view.gustWind * 2.2);
          const n = Math.floor(W.snowAcc); W.snowAcc -= n;
          for (let i = 0; i < n; i++) {
            if (q > 0.25 && i % 2 === 0) {
              const b = (slit + (Math.random() - 0.5) * 8) * RAD, a = (38 + Math.random() * 18) * RAD, r = R * 0.9;
              W.fx.dust.emit({ x: Math.sin(b) * Math.cos(a) * r, y: WH + Math.sin(a) * r, z: -Math.cos(b) * Math.cos(a) * r }, 1, { color: 0xeef4ff, size: [0.03, 0.07], grow: 1, speed: [0.05, 0.25], up: [-0.6, -0.2], gravity: -0.45, drag: 0.35, life: [2.6, 4], alpha: 0.85, fadeIn: 0.1, spread: 1.0, dir: { x: -0.35, z: 0 } });
            } else {
              W.fx.dust.emit({ x: W.westDoor[0], y: 0.3 + Math.random() * 1.7, z: W.westDoor[1] }, 1, { color: 0xeef4ff, size: [0.03, 0.06], grow: 1, speed: [0.05, 0.2], up: [-0.1, 0.25], gravity: -0.35, drag: 0.3, life: [1.8, 3.2], alpha: 0.8, fadeIn: 0.1, spread: 0.7, dir: { x: 1.1 + 2.2 * view.gustWind, z: 0.1 } });
            }
          }
        }
        // the west door: the gust flings it wide, and it swings back to where the snow holds it
        W.leafK += ((view.gustWind > 0.6 ? 1 : 0) - W.leafK) * Math.min(1, dt * (view.gustWind > 0.6 ? 14 : 1.5));
        W.leaf.rotation.y = 1.15 + 0.55 * W.leafK + (rm ? 0 : 0.04 * view.gustWind * Math.sin(t * 11));
        // the observing ladder, where the gust has rolled it (it rocks on its carriage while it rolls)
        W.obs.position.set(wx(ladder[0]), 0, wz(ladder[1]));
        const rolling = gustT >= 0 && gustT < ROLL_AT + ROLL_S;
        W.obsBody.rotation.z = rolling && !rm ? Math.sin(gustT * 8) * 0.035 * (1 - clamp((gustT - ROLL_AT) / ROLL_S, 0, 1)) : 0;
        if (rolling && W.fx && W.fx.dust && !rm && Math.random() < dt * 14) W.fx.dust.emit({ x: W.obs.position.x, y: 0.05, z: W.obs.position.z }, 2, { color: 0xdfe8ff, size: [0.08, 0.16], grow: 1.8, speed: [0.1, 0.4], up: [0.05, 0.25], gravity: -0.2, drag: 1.2, life: [0.6, 1.2], alpha: 0.45, spread: 0.5 });
        // the puffs of smoke of Part III
        W.puffs.forEach((sp, i) => {
          const p = keep.puffs[i];
          sp.visible = !!p && !view.outside;
          if (!p) return;
          const k = clamp(p.age / 0.6, 0, 1) * clamp((p.life - p.age) / 0.8, 0, 1);
          sp.position.set(wx(p.x), HM + 0.05, wz(p.y));
          sp.material.opacity = 0.62 * k;
          if (W.fx && W.fx.dust && !rm && Math.random() < dt * 16) W.fx.dust.emit({ x: wx(p.x), y: HM - 0.1, z: wz(p.y) }, 1, { color: 0x8a90a2, size: [0.4, 0.75], grow: 1.6, speed: [0, 0.08], up: [0.05, 0.22], gravity: 0, drag: 0.4, life: [1.2, 2.0], alpha: 0.3 * k, fadeIn: 0.3, spread: 0.6 });
        });
        if (view.flare) {
          const b = W.braziers.filter((x) => x.name === view.flare.name)[0];
          if (b && W.fx && W.fx.sparks && !rm) W.fx.sparks.emit({ x: b.at[0], y: 0.8, z: b.at[1] }, W.lowPower ? 8 : 16, { color: 0xff7a30, size: [0.03, 0.06], speed: [0.1, 0.5], up: [0.6, 1.4], life: [0.5, 1.1], alpha: 0.9, gravity: -0.6, spread: 0.3 });
          view.flare = null;
        }
        W.polaris.material.rotation = rm ? 0 : flare * 0.5;
        // intensify cold alpine wind slightly as the slit opens and mirrors clear frost
        const cleared = NAMES.filter((n) => frost[n] <= FROST_HOLDS).length / NAMES.length;
        const windTarget = Math.min(1, 0.36 + (lightOn ? 0.14 : 0) + cleared * 0.22 + 0.28 * q + 0.3 * view.gustWind);
        if (Math.abs(windTarget - (W._envWind || 0)) > 0.05) {
          W._envWind = windTarget;
          try { if (window.EclipseAmbience && window.EclipseAmbience.setEnv) window.EclipseAmbience.setEnv('amb_alpine_wind', windTarget, 1.0); } catch (err) {}
        }
        // while the burning-glass heats the room goes dark round the thread; when the shelf opens its lantern light comes back warm
        const dark = done ? 0 : clamp(heat, 0, 1) * 0.6;
        W.hemi.intensity = 0.4 * (1 - dark); W.moon.intensity = 0.5 * (1 - dark);
        W.lugs.forEach((m) => { m.visible = !view.outside; });
        W.slitMark.material.opacity = view.outside ? 0 : (lightOn ? 0.28 : 0.5 + (rm ? 0 : 0.15 * Math.sin(t * 2.4)));
        W.outside.visible = W.domeOut.visible = W.cap.visible = view.outside;

        // the mirrors
        W.stands.forEach((s) => {
          s.head.rotation.y = -face[s.name] * RAD;
          const lit = !!(L && L.lit[s.name]) && s.name !== D.cracked && W.beamK > 0.5;
          s.litK += ((lit ? 1 : 0) - s.litK) * Math.min(1, dt * 7);
          const fl = view.flash[s.name] || 0;
          if (fl > 0) view.flash[s.name] = Math.max(0, fl - dt * 1.6);
          const nk = view.near && view.near.to === s.name ? view.near.k : 0;
          s.nearK += (nk - s.nearK) * Math.min(1, dt * 10);
          const fr = clamp(frost[s.name], 0, 1), heldLight = !!(L && L.lit[s.name]) && fr > FROST_HOLDS && W.beamK > 0.5;   // the rime holds the light: a soft blur, no beam
          s.rime.material.uniforms.melt.value = 1 - fr;
          s.rime.material.uniforms.lit.value += ((heldLight ? 1 : s.litK * 0.5) - s.rime.material.uniforms.lit.value) * Math.min(1, dt * 6);
          s.halo.material.opacity = 0.42 * s.litK * (1 - 0.5 * fr) + 0.5 * fl + 0.3 * s.nearK * s.nearK;
          s.halo.material.color.setHex(0xcfe2ff).lerp(W.warm, s.nearK * 0.8);
          s.halo.scale.setScalar(1.9 + 1.2 * fl + 0.5 * s.nearK);
          // (12-12) a glass the coming gust has marked: a white rim that flickers, steady and wide while it blows
          const gk = keep.gust && keep.gust.hit.indexOf(s.name) >= 0 && !done ? (keep.gust.phase === 'warn' ? 0.35 + 0.35 * (rm ? 1 : Math.abs(Math.sin(t * 9))) : 0.62) : 0;
          if (gk > 0) { s.halo.material.opacity = Math.max(s.halo.material.opacity, gk); s.halo.material.color.setHex(0xffffff); s.halo.scale.setScalar(Math.max(s.halo.scale.x, keep.gust.phase === 'blow' ? 2.7 : 2.3)); }
          s.glass.material.color.setHex(s.name === D.cracked ? 0x8a94aa : 0x9fb0cc).lerp(W.white, 0.75 * s.litK);
          const mine = view.grab && view.grab.kind === 'mirror' && view.grab.name === s.name;
          const want = !lightOn || done ? 0 : mine ? 0.95 : view.hover === s.name ? 0.7 : sel === s.name ? 0.42 : 0.12;
          s.k += (want - s.k) * Math.min(1, dt * 9);
          s.hold.material.opacity = Math.min(1, s.k + (view.caught[s.name] && mine ? 0.15 : 0) + 0.75 * s.nearK * s.nearK);
          s.hold.scale.setScalar(1 + 0.08 * fl + 0.12 * s.nearK);
        });

        // a hand on a glass under rime: a breath of ice crystals falls from it
        if (view.wiped) {
          const s = W.stands[NAMES.indexOf(view.wiped)];
          if (s && W.fx && W.fx.sparks && !rm) W.fx.sparks.emit({ x: s.g.position.x, y: HM, z: s.g.position.z }, W.lowPower ? 10 : 18, { color: 0xdcecff, size: [0.035, 0.08], grow: 0.5, speed: [0.1, 0.5], up: [0.1, 0.6], life: [0.6, 1.3], alpha: 0.9, gravity: -1.1, drag: 0.9, bounce: 0.2, spread: 0.3 });
          view.wiped = null;
        }
        drawBeam(dt, t, rm);

        // the burning-glass, the lock, the door of the shelf
        W.lens.material.color.setHex(0x4a6490).lerp(W.warm, clamp(heat, 0, 1));
        const gk = view.near && view.near.to === 'shelf' ? view.near.k : 0;
        W.lensGlow.material.opacity = done ? 0.25 : Math.max(heat * (rm ? 0.9 : 0.75 + 0.25 * Math.sin(t * 16)), 0.4 * gk * gk);
        W.lensGlow.scale.setScalar(0.6 + 1.1 * heat + 0.5 * gk);
        const open = done ? (view.winT < 0 || rm ? 1 : ease(clamp((view.winT - 0.7) / 1.8, 0, 1))) : 0;
        W.doorOpen = open;
        W.hinge.rotation.y = open * 1.9;
        // the case in the open shelf: a lantern in the dark room (it floods as the door swings, then burns steady)
        const flood = view.winT >= 0 && view.winT < 60 && !rm ? Math.exp(-Math.max(0, view.winT - 1.6) * 0.5) * open : 0;
        W.caseGlow.material.opacity = (0.5 + 0.4 * flood) * open * (rm ? 1 : 0.88 + 0.12 * Math.sin(t * 2.1));
        W.caseGlow.scale.set(1.3 + 1.2 * flood, 1.0 + 0.9 * flood, 1);
        W.caseLight.intensity = (1.5 + 2.6 * flood) * open;
        W.lapis.material.opacity = 1;

        // embers, smoke, breath, the lamp on the stair
        W.braziers.forEach((b) => { if (b.g.userData.update) b.g.userData.update(rm ? 0 : t, b.ph, 0.22); });
        if (W.fx && W.fx.dust && !rm) {
          W.smokeAcc += dt * (W.lowPower ? 5 : 9);
          const n = Math.floor(W.smokeAcc); W.smokeAcc -= n;
          for (let i = 0; i < n; i++) {
            const b = W.braziers[Math.floor(Math.random() * W.braziers.length)];
            W.fx.dust.emit({ x: b.at[0], y: 0.95, z: b.at[1] }, 1, { color: 0x9aa0b4, size: [0.3, 0.55], grow: 1.6, speed: [0, 0.06], up: [0.35, 0.7], gravity: 0, drag: 0.15, life: [2.6, 4.2], alpha: 0.2, fadeIn: 0.3, spread: 0.2 });
          }
          W.breathT -= dt;
          if (W.breathT <= 0 && !view.outside) {
            W.breathT = 2.6 + Math.random() * 1.4;
            [W.hermes, W.aurelia].forEach((c) => { if (c) W.fx.dust.emit({ x: c.position.x + Math.sin(c.rotation.y + Math.PI) * 0.22, y: 1.62, z: c.position.z + Math.cos(c.rotation.y + Math.PI) * 0.22 }, 2, { color: 0xdfe8ff, size: [0.08, 0.16], grow: 2.2, speed: [0.05, 0.15], up: [0.03, 0.1], gravity: 0, drag: 0.6, life: [0.9, 1.5], alpha: 0.22, fadeIn: 0.2, spread: 0.05 }); });
          }
        }
        W.stairGlow.material.opacity = 0.5 + (rm ? 0 : 0.06 * Math.sin(t * 7.1) + 0.04 * Math.sin(t * 17));
        W.stairLight.intensity = 0.9 * (rm ? 1 : 0.9 + 0.08 * Math.sin(t * 7.1) + 0.05 * Math.sin(t * 17));
        W.lampG.visible = lampLit();
        W.lampLight.intensity = lampLit() ? 1.1 * (rm ? 1 : 0.92 + 0.08 * Math.sin(t * 9)) : 0;
        if (W.aurelia && W.aurelia.userData.update) W.aurelia.userData.update(t);
        Object.keys(view.findFlash).forEach((k) => { view.findFlash[k] = Math.max(0, view.findFlash[k] - dt); });

        placeCamera(dt, now, false);
        // the slices of the wall the camera stands behind are not drawn
        const cp = W.camera.position;
        W.sectors.forEach((s) => { s.g.visible = !view.outside && (cp.x - s.p[0]) * s.n[0] + (cp.z - s.p[1]) * s.n[1] > 0.4; });
        W.shelf.visible = !view.outside;
        if (W.fx) W.fx.frame(dt, W.camera);
        placeHud(now, dt, rm);
        if (W.fx) W.fx.render(W.scene, W.camera, dt); else W.renderer.render(W.scene, W.camera);
        if (W.adapt) W.adapt(dt); else if (P.fitSpeed) W.adapt = P.fitSpeed(W.renderer);
      }
      function frame(ts) {
        if (modal.style.display === 'none') return;
        const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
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

      // ---- The end, as the scene plays it: the door of the shelf, then the film of the case and of the lamp on the stair ----
      function sceneWin() {
        view.winT = 0;
        if (W && W.fx) { W.fx.shake.add(0.02); const p = W.shelfPoint(0, HM, 0); W.fx.triumph({ x: p.x, y: p.y, z: p.z }, 0.8); }
        view.endTimers.forEach(clearTimeout);
        view.endTimers = [];
        if (!reduced() && W && cine) {
          view.endTimers.push(setTimeout(() => {
            if (modal.style.display === 'none' || !isDone()) return;
            cine.start(endingShots(), () => { view.winT = 99; if (W) W.cam.p = null; rewardOrBonus(); }, { fade: true });
          }, 2400));
        }
      }

      // ---- (15-12, clear instructions) the lesson cards: the first time a rule matters, the room waits on a card that shows her
      //      own room, labelled, in numbered steps; one button goes on. Each is shown once (its key), and How to play keeps the rest.
      //      dome: Part I at the door · light: Polaris in the slit · ladder: the gust has rolled it · keep: the light is in the glass ----
      const LESSON_KEY = (id) => 'order_cold_dome_lesson_' + id;
      const lessonSeen = (id) => get(LESSON_KEY(id)) === 'seen';
      const isTouch = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      let lessonEl = null, lessonId = '';
      const lessonOpen = () => !!(lessonEl && !lessonEl.hidden);
      const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      // the room from above, as the page draws it (north up): the stands, what stops the light, the shelf, and her light as it is now
      const PS = 10.5, px = (x) => Math.round(x * PS * 10) / 10, py = (y) => Math.round(-y * PS * 10) / 10;   // (numbers, not strings: labels are placed by adding to them)
      function lab(x, y, t, cls, anchor) { return '<text class="cdl-lab' + (cls ? ' ' + cls : '') + '" x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '">' + esc(t) + '</text>'; }
      function planSvg(o) {
        let s = '<svg class="cdl-plan" viewBox="-140 -148 280 272" role="img" aria-label="' + esc(o.aria) + '">';
        s += '<circle class="cdl-room" cx="0" cy="0" r="' + (D.R * PS) + '"/>';
        s += '<rect class="cdl-slit" x="-6" y="' + (-D.R * PS - 8) + '" width="12" height="14" rx="2"/>';
        s += '<circle class="cdl-star" cx="0" cy="-136" r="5"/>' + lab(12, -132, 'Polaris', 'is-sky', 'start');
        // what stops the light: the stone pier, the smoke of three braziers, the iron of the fallen ladder (and the rolling ladder)
        BLOCKS.forEach((b) => {
          const x = px(b[1][0]), y = py(b[1][1]), r = (b[1][2] * PS).toFixed(1);
          if (b[0] === 'pier') s += '<circle class="cdl-pier" cx="' + x + '" cy="' + y + '" r="' + r + '"/>' + lab(x, y + 4, 'pier', 'is-in');
          else if (b[0] === 'fallen_ladder') s += '<g transform="rotate(-35 ' + x + ' ' + y + ')"><rect class="cdl-iron" x="' + (x - 13) + '" y="' + (y - 5) + '" width="26" height="10" rx="1.5"/></g>';
          else s += '<circle class="cdl-smoke" cx="' + x + '" cy="' + y + '" r="' + (+r + 3) + '"/><circle class="cdl-brazier" cx="' + x + '" cy="' + y + '" r="' + (r * 0.55).toFixed(1) + '"/>';
        });
        s += lab(px(-3.6), py(5.9) - 16, 'smoke') + lab(38, py(1.9) - 16, 'smoke') + lab(px(-2.2), py(-6.9) + 26, 'smoke') + lab(30, py(-4.6) + 4, 'iron', '', 'end');
        const lad = o.ladder === 'cut' ? LADDER_TO : LADDER_FROM;
        s += '<g transform="rotate(' + (o.ladder === 'cut' ? 44 : 90) + ' ' + px(lad[0]) + ' ' + py(lad[1]) + ')"><rect class="cdl-ladder' + (o.ladder === 'cut' ? ' is-hot' : '') + '" x="' + (px(lad[0]) - 13) + '" y="' + (py(lad[1]) - 4.5) + '" width="26" height="9" rx="1.5"/></g>';
        s += o.ladder === 'cut' ? lab(-76, 0, 'ladder:', 'is-warn') + lab(-76, 14, 'blocked', 'is-warn') : lab(px(lad[0]), py(lad[1]) - 20, 'ladder');
        // the burning-glass on the shelf, and the one stand its tube looks at
        const sx = px(D.shelf[0]), sy = py(D.shelf[1]);
        if (o.sight) s += '<line class="cdl-sight" x1="' + sx + '" y1="' + sy + '" x2="' + px(M[D.tube][0]) + '" y2="' + py(M[D.tube][1]) + '"/>' + lab(78, 94, 'sees V only', 'is-gold');
        s += '<rect class="cdl-shelf" x="' + (sx - 7) + '" y="' + (sy - 7) + '" width="14" height="14" rx="2"/>' + lab(136, 38, 'burning-glass', 'is-gold', 'end');
        // her light: from the slit to Mirror I, and on along each leg it goes now
        s += '<line class="cdl-beam" x1="0" y1="' + (-D.R * PS - 4) + '" x2="' + px(M.I[0]) + '" y2="' + py(M.I[1]) + '"/>';
        (o.segs || []).forEach((g) => { s += '<line class="cdl-beam" x1="' + px(g.a[0]) + '" y1="' + py(g.a[1]) + '" x2="' + px(g.b[0]) + '" y2="' + py(g.b[1]) + '"/>'; });
        if (o.cut) s += '<line class="cdl-cut" x1="' + px(M.IV[0]) + '" y1="' + py(M.IV[1]) + '" x2="' + px(M.VII[0]) + '" y2="' + py(M.VII[1]) + '"/>';
        NAMES.forEach((k) => {
          const x = px(M[k][0]), y = py(M[k][1]), lit = !!(o.lit && o.lit[k]);
          s += '<circle class="cdl-stand' + (k === D.cracked ? ' is-cracked' : '') + (lit ? ' is-lit' : '') + (o.frost && o.frost[k] > FROST_HOLDS ? ' is-frost' : '') + '" cx="' + x + '" cy="' + y + '" r="8"/>';
          if (k === D.cracked) s += '<path class="cdl-crack" d="M' + (x - 5) + ' ' + (y - 5) + 'l10 10M' + (x + 5) + ' ' + (y - 5) + 'l-10 10"/>';
          s += lab(x, y - 13, k, 'is-num' + (k === D.tube && o.sight ? ' is-gold' : ''));
        });
        s += lab(80, -44, 'broken', 'is-warn', 'start');
        (o.notes || []).forEach((n) => { s += lab(n[0], n[1], n[2], n[3], n[4]); });
        return s + '</svg>';
      }
      // Part I: the dome seen from below, its slit where it is now, the gold N, and the way to drag it
      function domeSvg() {
        const a = clamp(norm180(slit), -150, 150), cx = 150, cy = 122, r = 76;
        const at = (deg, rr) => [cx + Math.sin(deg * RAD) * rr, cy - Math.cos(deg * RAD) * rr];
        const p0 = at(a, 20), p1 = at(a, r - 4), w = 7, n = [Math.cos(a * RAD) * w, Math.sin(a * RAD) * w];
        const arcR = r + 14, A = at(a + (a < 0 ? 8 : -8), arcR), B = at(a < 0 ? -9 : 9, arcR);
        let s = '<svg class="cdl-dome" viewBox="0 0 300 210" role="img" aria-label="The dome seen from below. Its slit looks ' + compass(a) + '; drag the dome round until the slit is on the gold N, where Polaris is.">';
        s += '<circle class="cdl-room" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>';
        for (let i = 0; i < 8; i++) { const e = at(i * 45 + 22.5, r); s += '<line class="cdl-rib" x1="' + cx + '" y1="' + cy + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '"/>'; }
        s += '<polygon class="cdl-slitw" points="' + [[p0[0] - n[0], p0[1] - n[1]], [p1[0] - n[0], p1[1] - n[1]], [p1[0] + n[0], p1[1] + n[1]], [p0[0] + n[0], p0[1] + n[1]]].map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ') + '"/>';
        for (let i = 0; i < 5; i++) { const q = at(a + (i % 2 ? 2 : -2), 28 + i * 10); s += '<circle class="cdl-snow" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="1.8"/>'; }
        s += '<path class="cdl-arrow" d="M' + A[0].toFixed(1) + ' ' + A[1].toFixed(1) + ' A' + arcR + ' ' + arcR + ' 0 0 ' + (a < 0 ? 1 : 0) + ' ' + B[0].toFixed(1) + ' ' + B[1].toFixed(1) + '" marker-end="url(#cdl-head)"/>';
        s += '<defs><marker id="cdl-head" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ffd98a"/></marker></defs>';
        s += '<circle class="cdl-n" cx="' + cx + '" cy="' + (cy - r) + '" r="11"/>' + lab(cx, cy - r + 4.5, 'N', 'is-n');
        s += '<circle class="cdl-star" cx="' + cx + '" cy="' + (cy - r - 20) + '" r="4.5"/>' + lab(cx + 10, cy - r - 15, 'Polaris waits here', 'is-sky', 'start');
        const t = at(a, r * 0.62);
        s += lab(a < 0 ? Math.min(t[0], 92) : Math.max(t[0], 208), t[1] + 26, 'the slit, now', 'is-warn', a < 0 ? 'end' : 'start');
        const mid = at(a / 2, arcR + 10);
        s += lab(a < 0 ? mid[0] - 4 : mid[0] + 4, Math.max(mid[1], 50), 'drag it round', 'is-gold', a < 0 ? 'end' : 'start');
        return s + '</svg>';
      }
      // Part III: the four signs to watch while the ring fills (the same marks as over the scene), in words that wrap
      function keepSvg() {
        const row = (badge, cls, text) => '<li><span class="cdl-sign ' + cls + '" aria-hidden="true">' + badge + '</span><span>' + text + '</span></li>';
        return '<ul class="cdl-signs" aria-label="What the marks over the mirrors mean">'
          + row('IV', 'is-lit', '<b>White:</b> the light passes through this mirror.')
          + row('VI', 'is-rime', '<b>Pale and pulsing:</b> frost is coming. Touch this mirror now.')
          + row('VII', 'is-gust', '<b>White rim:</b> a gust is coming. Wipe now, then hands off.')
          + row('<svg viewBox="0 0 44 44"><circle class="cdl-rbg" cx="22" cy="22" r="16"/><circle class="cdl-ring" cx="22" cy="22" r="16" pathLength="1" transform="rotate(-90 22 22)"/></svg>', 'is-ring', '<b>The ring</b> on the burning-glass fills in about 15 seconds of light.')
          + '</ul>';
      }
      function lessonFor(id) {
        const touch = isTouch(), lit = L ? L.lit : {};
        if (id === 'dome') return {
          kicker: 'Part I · the dome', title: 'Bring Polaris into the slit', art: domeSvg(),
          steps: [
            ['Turn the dome', touch ? 'Press on the dome and drag sideways. Or use Push west and Push east in the panel.' : 'Press on the dome and drag sideways. Or use the ← → keys, or Push west and Push east.'],
            ['Bring the slit to N', 'The gold N is the north. Polaris waits there, right over Mirror I.'],
            ['Snow? Keep holding', touch ? 'No star shows through snow. Keep your finger on the dome, or press ✋ Hold it still. Let go, and the wind turns it away.' : 'No star shows through snow. Keep the mouse button down, or press Space to hold it. Let go, and the wind turns it away.'],
            ['Clear sky: Polaris comes', 'The status at the bottom counts down to the next clear sky. Held on the N then, Polaris settles in the slit.']
          ],
          tip: 'Snow lasts about 18 seconds, then the sky stays clear for about 12.'
        };
        if (id === 'light') return {
          kicker: 'Part II · the mirrors', title: 'Carry the light to the burning-glass',
          art: planSvg({ aria: 'The room from above: seven mirrors, Polaris lighting Mirror I, the pier, three smoking braziers, the fallen ladder, and the burning-glass, which looks at Mirror V only.', sight: true, lit, frost: frost, segs: L ? L.segs : [],
            notes: [[14, py(M.I[1]) + 5, 'frost: touch it', 'is-sky', 'start']] }),
          steps: [
            ['Touch a white glass', 'Every glass is white with frost. Touch Mirror I: the frost clears and the light can leave it.'],
            ['Turn the mirror', (touch ? 'Press on the mirror and drag round it.' : 'Press on the mirror and drag round it, or press 1 to 7 and the ← → keys.') + ' The beam swings twice as far as you turn: go gently.'],
            ['Land the beam on a stand', 'The next stand glows as the beam comes near. On it, that stand lights: then turn that mirror the same way.'],
            ['What stops the light', 'Smoke, the stone pier and the iron ladders stop it. Mirror III is broken: light that reaches it dies.'],
            ['End on Mirror V', 'The burning-glass takes light only from Mirror V, where its tube points. Turn V into the glass.']
          ],
          tip: '▽ Look from above shows the room like this plan.'
        };
        if (id === 'ladder') return {
          kicker: 'Part II · the west door', title: 'The ladder is in the way',
          art: planSvg({ aria: 'The room from above: the observing ladder now stands between Mirror IV and Mirror VII, and light cannot cross that span.', ladder: 'cut', cut: true, lit, segs: L ? L.segs : [],
 }),
          steps: [
            ['IV to VII is blocked', 'The ladder stopped between Mirror IV and Mirror VII. Light cannot cross it, and it will not move again.'],
            ['Carry the light round it', 'From Mirror IV, send the light to another stand that can still see Mirror VII. Then on to VII, and down to V.']
          ],
          tip: 'Look at the plan: which stand sees both IV and VII?'
        };
        return {
          kicker: 'Part III · the burning-glass', title: 'Keep the light in the glass', art: keepSvg(),
          steps: [
            ['Let the ring fill', 'While the light stays in the burning-glass, its ring fills. About 15 seconds of light open the shelf.'],
            ['Frost comes back: touch it', 'A pale, pulsing numeral means frost is creeping back on that mirror. Touch the mirror to wipe it.'],
            ['A white rim: a gust is coming', 'Wipe what you can now. While it blows, hands off: touching a glass then only adds ice.'],
            ['After the gust, wipe fast', 'A glass left to go fully white freezes and twists. The ring empties: wipe it, turn it back, try again.'],
            ['Smoke: just wait', 'A puff of smoke may cross the beam. It passes, and the ring keeps most of what it had.']
          ],
          tip: 'Too fast? 🕰 Play without the clock, in the panel, takes away the gusts and the smoke.'
        };
      }
      function buildLesson() {
        if (lessonEl) return lessonEl;
        const host = modal.querySelector('.colddome3d-window');
        if (!host) return null;
        lessonEl = document.createElement('div');
        lessonEl.id = 'colddome-lesson';
        lessonEl.className = 'chasm3d-howto colddome-lesson';
        lessonEl.hidden = true;
        lessonEl.setAttribute('role', 'dialog');
        lessonEl.setAttribute('aria-labelledby', 'colddome-lesson-title');
        lessonEl.innerHTML = '<div class="chasm3d-howto-card cu-guide cdl-card"><div class="cdl-kicker"></div><h3 id="colddome-lesson-title"></h3><div class="cdl-art"></div>'
          + '<ol class="cdl-steps"></ol><p class="cdl-tip"></p><div class="chasm3d-howto-nav cdl-nav"><button type="button" class="chasm3d-btn chasm3d-howto-next" id="btn-colddome-lesson-go">Got it</button></div></div>';
        host.appendChild(lessonEl);
        lessonEl.querySelector('#btn-colddome-lesson-go').addEventListener('click', closeLesson);
        return lessonEl;
      }
      function showLesson(id) {
        if (lessonSeen(id) || lessonOpen() || !buildLesson()) return false;
        const c = lessonFor(id);
        lessonId = id;
        lessonEl.setAttribute('data-lesson', id);
        lessonEl.querySelector('.cdl-kicker').textContent = c.kicker;
        lessonEl.querySelector('h3').textContent = c.title;
        lessonEl.querySelector('.cdl-art').innerHTML = c.art;
        lessonEl.querySelector('.cdl-steps').innerHTML = c.steps.map((t, i) => '<li style="--i:' + i + '"><b><span>' + (i + 1) + '</span>' + esc(t[0]) + '</b><em>' + esc(t[1]) + '</em></li>').join('');
        lessonEl.querySelector('.cdl-tip').textContent = c.tip || '';
        lessonEl.querySelector('#btn-colddome-lesson-go').textContent = isTouch() ? 'Got it' : 'Got it (Space)';
        dropGrab(); brake = false; paintHold();
        lessonEl.hidden = false;
        lessonEl.scrollTop = 0;
        cue('paper');
        if (window.ClearUI && window.ClearUI.coachId && window.ClearUI.coachId(modal)) window.ClearUI.uncoach(modal);
        setTimeout(() => { const b = lessonEl && !lessonEl.hidden && lessonEl.querySelector('#btn-colddome-lesson-go'); if (b) b.focus({ preventScroll: true }); }, 60);
        return true;
      }
      function closeLesson(quiet) {
        if (!lessonEl || lessonEl.hidden) return;
        lessonEl.hidden = true;
        if (quiet !== true && lessonId) set(LESSON_KEY(lessonId), 'seen');
        lessonId = '';
        view.openT = performance.now() - 1200; idleSince = performance.now();
        if (quiet !== true) { cue('click'); if (el.stage && modal.style.display !== 'none') el.stage.focus({ preventScroll: true }); }
      }
      // which card is due now (called each frame): only while the room itself is in front of her
      function lessonTick() {
        if (lessonOpen() || isDone() || winning || modal.style.display === 'none' || (cine && cine.active) || (stillRun && !stillRun.done)
          || (el.howto && !el.howto.hidden) || (reward && reward.isOpen()) || pageView || (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen())) return;
        if (performance.now() - view.openT < 700) return;
        const a = actNow();
        if (a === 1) { if (!lessonSeen('dome') && slitMode !== 'settle') showLesson('dome'); return; }
        if (W && view.phase !== 'room') return;
        if (view.homeT < HOME_S + 1.6) return;
        if (a === 2 && !lessonSeen('light')) { showLesson('light'); return; }
        if (a === 2 && gustDone() && gustT < 0 && !lessonSeen('ladder')) { showLesson('ladder'); return; }
        if (a === 3 && !lessonSeen('keep')) showLesson('keep');
      }

      // ---- Open / close ----
      const watch = () => (window.EclipsePeakWatch && window.EclipsePeakWatch.remaining ? window.EclipsePeakWatch.remaining(NODE) : 0);
      const sealFace = () => (window.EclipseSheetSeals && window.EclipseSheetSeals.missing ? window.EclipseSheetSeals.missing(NODE) : '');
      // the climb up the Chasm Pass (Field Wire 69–70): Hermes sets out when she answers him, and arrives an hour later
      const notSetOut = () => !!(window.EclipsePeakWatch && window.EclipsePeakWatch.notSetOut && window.EclipsePeakWatch.notSetOut());
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get('order_mirror_stage_completed') === 'true' && !notSetOut() && !watch() && !sealFace();
      }
      const howtoPages = () => (el.howto ? el.howto.querySelectorAll('.chasm3d-howto-page').length : 1);
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const pages = howtoPages();
        const count = $('colddome3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of ' + pages;
        const dots = $('colddome3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-colddome-howto-next'); if (next) next.textContent = howtoPage === pages - 1 ? 'Begin' : 'Next →';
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
      // (15-12, clear instructions) each page of How to play says what to look at, what to do, and what happens when it is right
      // (written here, over the shared page's shorter lines: see the report of the pass for index.html)
      (function clearHowto() {
        if (!el.howto) return;
        const pages = [
          'Press on the dome and drag it sideways, or use Push west and Push east. Bring the slit to the gold N. Snow in the slit? Keep holding: the status counts down to clear sky, and then Polaris drops in.',
          'Touch a white glass to clear its frost. Drag round a mirror to turn it: the beam swings twice as far. When it lands on a stand, that stand lights. Smoke, the pier and the ladders stop it. Mirror III is broken. The burning-glass takes light from Mirror V only.',
          'Keep the light in the burning-glass for about 15 seconds, until its ring is full. A pale, pulsing numeral: touch that mirror. A creak and a white rim mean a gust: hands off until it passes, then wipe fast. A glass left to go white freezes, and the ring empties. Smoke passes: wait.'
        ];
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((pg) => { const i = Number(pg.getAttribute('data-page')), para = pg.querySelector('p'); if (para && pages[i]) para.textContent = pages[i]; });
      })();
      const hb = $('btn-colddome-howto-back'), hn = $('btn-colddome-howto-next'), hs = $('btn-colddome-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= howtoPages() - 1) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      // the keys of the room: the arrows push the dome, then turn the chosen mirror; 1 to 7 choose one; P looks from above
      function keys(e) {
        if (lessonOpen()) { if (e.key === ' ' || e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); closeLesson(); } return; }
        if ((cine && cine.active) || (el.howto && !el.howto.hidden) || e.altKey || e.ctrlKey || e.metaKey) return;
        const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        if (dir) {
          e.preventDefault();
          if (!slitDone()) pushDome(dir); else turnBy(sel, dir * (e.shiftKey ? 0.5 : 2));
          return;
        }
        if (!slitDone()) { if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); holdDome(); } return; }
        if (/^[1-7]$/.test(e.key)) { e.preventDefault(); select(NAMES[Number(e.key) - 1], false, true); }
        else if (e.key === 'p' || e.key === 'P') { e.preventDefault(); setPlan(!planView); }
      }
      if (el.stage) el.stage.addEventListener('keydown', keys);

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
        if (lessonEl && lessonEl.contains(e.target)) return;   // (a lesson card taller than a phone scrolls)
        e.preventDefault();
      }
      function openDomeModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const wait = window.EclipsePeakWatch && window.EclipsePeakWatch.opensIn ? window.EclipsePeakWatch.opensIn(NODE) : '';
          if (get('order_mirror_stage_completed') !== 'true') toast('✦ THE DOOR IS SHUT ✦ The Cold Dome opens once the mirror of Tower III is whole (Station 28).');
          else if (watch()) toast('The watch is not over yet. The Cold Dome opens ' + (wait ? 'in ' + wait : 'when the watch ends') + '.');
          else toast('The door of the Cold Dome opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page && window.EclipseSheetSeals.page(NODE) ? window.EclipseSheetSeals.page(NODE) : 'the page “The Cold Dome”') + ': scan it with your camera.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        if (isDone() && window.EclipseGlyphCard) { try { window.EclipseGlyphCard.grant('A', 's29'); } catch (e) {} }   // (a room won before: the glyph is still hers)
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        askArt();
        loadState();
        if (!W && el.stage3d) W = buildWorld();
        if (W) { bindPointer(); buildHud(); }
        view.grab = null; view.hover = null; view.caught = {}; view.flash = {}; view.judgeT = 0;
        Object.assign(view, { threadT: slitDone() ? 9 : 0, homeT: slitDone() ? 9 : 0, winT: -1, phase: '', openT: performance.now(), ghostT: -1, ghostRuns: 0, outside: false, near: null, starT: 99, wiped: null, wipeT: 99, cedar: false, rimeSaid: false,
          snowSaid: false, clearSaid: false, lastQ: null, heldNorth: false, calmHold: 0, gustWind: 0, flare: null, rimeSig: '', ringFlash: 0, domeTouched: false, frozeT: 99, iceT: 99 });
        Object.keys(saidLive).forEach((k) => { delete saidLive[k]; });
        lastNotch = null; starNear = false;
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        planView = false; justWon = false;
        L = trace(face); lastSig = L.sig; lastLit = L.order.join('>');
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => { view.outside = !!sh.out; if (sh.line) subtitle(sh.line, sh.dur + 30); if (i === 0 && sh.out) cue('whoosh', { dur: 2.2 }); }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__colddomeFit) { el.stage.__colddomeFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        if (W) { Object.assign(W.cam, { p: null, yaw: 0, pitch: homePitch(), tYaw: 0, tPitch: homePitch(), dist: 1, tDist: 1 }); W.threadK = slitDone() ? 1 : 0; W.beamK = 0; }
        if (el.fade) el.fade.classList.remove('is-on');
        domeFeedback('', ''); lightFeedback('', '');
        if (isDone()) { applyVictory(); say('We keep the watch by the east brazier, the case between us. The lamp on the stair has not moved.'); }
        else if (actNow() === 3) say('Her light is still in the glass, Silvia. Keep the rime off the mirrors until the ring is full.');
        else if (gustDone()) say('The ladder is where the wind left it, between Mirror IV and Mirror VII. Carry her thread round it.');
        else if (slitDone()) say('Polaris is still in the slit, Silvia. Carry her thread from glass to glass, to the shelf.');
        else say('Turn the dome for me, Silvia. It is heavy, and it will not be hurried. And the snow keeps coming in.');
        idleSince = performance.now();
        guideAct = 0;
        render();
        clearInterval(guideTimer); guideTimer = setInterval(guideTick, 300);
        const amb = window.EclipseAmbience;
        setTimeout(() => { if (amb && amb.intensity) amb.intensity(isDone() ? 0.5 : 0.3); }, 700);
        const finishOpen = () => {
          view.outside = false;
          if (el.subtitle) { clearTimeout(subtitle.t); el.subtitle.classList.remove('is-on'); }   // the film's last line does not stay over the room
          view.openT = performance.now();
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
        if (W && cine && !isDone() && !slitDone() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          if (reduced()) stillRun = P.still ? P.still(el.stage, openingShots().map((s) => s.line), finishOpen) : (finishOpen(), null);   // reduced motion: its lines, still
          else cine.start(openingShots(), finishOpen);
        } else finishOpen();
      }
      function closeDomeModal() {
        if (modal.style.display === 'none') return;
        if (isDone() && window.EclipseGlyphCard) { try { window.EclipseGlyphCard.grant('A', 's29'); } catch (e) {} }   // (closed during the last film: the glyph is still hers)
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        if (stillRun) { stillRun.drop(); stillRun = null; }
        closePage(); closeLesson(true);   // (a card she did not close comes again next time)
        if (window.RelicUse && window.RelicUse.isOpen()) window.RelicUse.close();
        view.grab = null; view.near = null;
        clearTimeout(domeHome.t); clearTimeout(completeStation.t); clearTimeout(turnBy.t); hush(false);
        if (!isDone()) saveFaces();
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
        if (justWon) {
          // she left before the reward: the map of this chapter, with its first third lit (the lead's map reads PEAK_CARDS)
          if (typeof window.switchMapPath === 'function') { try { window.switchMapPath('peaks', true); } catch (e) {} }
          const wrap = document.getElementById('peaks-map-canvas-wrap');
          if (wrap && wrap.offsetParent) setTimeout(() => wrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
        }
      }
      window.openColdDomeModal = openDomeModal;
      window.closeColdDomeModal = closeDomeModal;
      window.PEAK_OPENERS = window.PEAK_OPENERS || {};
      window.PEAK_OPENERS[NODE] = openDomeModal;
      if (el.close) el.close.addEventListener('click', closeDomeModal);
      if (el.done) el.done.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeDomeModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (pageView) { e.stopImmediatePropagation(); e.preventDefault(); closePage(); return; }
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (stillRun && !stillRun.done) { e.stopImmediatePropagation(); e.preventDefault(); stillRun.end(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (lessonOpen()) { e.stopImmediatePropagation(); e.preventDefault(); closeLesson(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        closeDomeModal();
      }, true);

      // ---- The card of the room on the map of the dome (the lead's map reads it) ----
      window.PEAK_CARDS = window.PEAK_CARDS || {};
      // title, sub (what the room is), state ('open' | 'won' | 'shut'), note (how it ended, or why it is shut); thumb, status and
      // rewards are there for the card the Hub draws with them
      window.PEAK_CARDS[NODE] = function () {
        const base = {
          title: 'The Cold Dome',
          thumb: './assets/thumbnails/cold_dome_preview.webp',
          preview: 'Inside the frosted stone dome of Tower I, iron braziers smoke beneath an icy vault closed to the night sky. Step inside and awaken the observatory.',
          lockedLore: 'Hermes’s frosted alpine observatory dome, dark and silent since 1971.'
        };
        if (isDone()) return Object.assign(base, {
          state: 'won', status: 'THE SHELF IS OPEN ✓',
          note: 'Silvia caught Polaris between two snow squalls, carried her thread round the rolling ladder and kept it in the burning-glass until the chart shelf, locked since 1971, opened.',
          rewardsTitle: 'REWARDS EARNED',
          rewards: [{ icon: '🗞', label: 'The Chart Case', desc: 'Tin and brass, sealed since 1971' },
            { icon: window.EclipseGlyphCard ? '<span class="relic-chip-glyph">' + window.EclipseGlyphCard.svg('A', 'currentColor') + '</span>' : '🔤', label: 'The Glyph A', desc: 'For the Cipher Ledger' }]
            .concat(localStorage.getItem('order_s29_descent_completed') === 'true' ? [{ icon: '🔔', label: 'The Courier’s Silver Sled-Bell', desc: 'Bonus relic · won in The Frozen Descent' }] : [])
        });
        if (canOpen()) return Object.assign(base, { state: 'open', note: '', rewards: [] });
        const wait = window.EclipsePeakWatch && window.EclipsePeakWatch.opensIn ? window.EclipsePeakWatch.opensIn(NODE) : '';
        return Object.assign(base, {
          state: 'shut',
          rewards: [],
          note: get('order_mirror_stage_completed') !== 'true' ? 'The way to the northern tower opens once the mirror of Tower III is whole.' : notSetOut() ? 'Hermes and Aurelia are still at Tower III. Answer him on the Field Wire, and they set out up the Chasm Pass.' : watch() ? 'Hermes is climbing the Chasm Pass. He arrives ' + (wait ? 'in ' + wait : 'soon') + '.' : 'The door opens with the seal printed on the page “The Cold Dome”.'
        });
      };

      // ---- For the smoke tests and the probes ----
      const r2 = (v) => +(+v).toFixed(2);
      const screenOf = (x, y, z) => { if (!W) return null; W.camera.updateMatrixWorld(); const p = stagePoint(x, y, z); return [Math.round(p[2].left + p[0]), Math.round(p[2].top + p[1])]; };
      window.__colddome = {
        data: { mirrors: M, blocks: D.blocks, shelf: D.shelf, cracked: D.cracked, tube: D.tube, route: D.route.slice(), links: LINKS, seesShelf: SEES_SHELF.slice(), solution: SOLUTION, start: START_FACES, slitStart: SLIT_START, standR: STAND_R, glassR: GLASS_R, detent: DETENT, heatS: HEAT_S,
          linksAfter: LINKS_CUT, detours: DETOURS, ladder: { from: LADDER_FROM, to: LADDER_TO, r: LADDER_R, rollS: ROLL_S, rollAt: ROLL_AT }, coolS: COOL_S, squallS: SQUALL_S, clearS: CLEAR_S, wxStart: WX_START, starHold: STAR_HOLD_S },
        state: () => ({ done: isDone(), slitDone: slitDone(), slit: r2(slit), slitVel: r2(slitVel), slitMode, faces: NAMES.reduce((o, k) => { o[k] = r2(face[k]); return o; }, {}), aims: NAMES.reduce((o, k) => { o[k] = r2(aim[k]); return o; }, {}),
          order: L ? L.order.slice() : [], end: L && L.end ? { type: L.end.type, name: L.end.name } : null, chain: chainText(), heat: r2(heat), sel, plan: planView, lamp: lampLit(), finds: finds(), stats: stats(),
          held: view.grab ? view.grab.kind : null, hand: view.ghostOn, handSays: view.ghostOn && ghost ? ghost.lastChild.textContent : '', phase: view.phase,
          frost: NAMES.reduce((o, k) => { o[k] = r2(frost[k]); return o; }, {}), near: view.near ? { to: view.near.to, k: r2(view.near.k) } : null, howtoSeen: get(HOWTO_KEY) === 'seen', notches: view.notches, note: view.note, homeT: r2(view.homeT),
          act: actNow(), q: r2(skyQ()), wx: r2(wxT), brake, gust: gustDone(), gustT: r2(gustT), ladder: ladder.map(r2), ringFloor: r2(ringFloor), calm: calm(), paused: paused(),
          grow: NAMES.reduce((o, k) => { o[k] = r2(grow[k] || 0); return o; }, {}), puffs: keep.puffs.map((p) => ({ x: r2(p.x), y: r2(p.y), age: r2(p.age) })), keepN: keep.n, lost: keep.lost || 0, clock: r2(playClock),
          cold: keep.gust ? { phase: keep.gust.phase, t: r2(keep.gust.t), hit: keep.gust.hit.slice() } : null, slipped: keep.slipped, drain: r2(keep.drain), frozen: keep.frozen || 0 }),
        trace: (faces) => { const o = trace(Object.assign({}, face, faces || {})); return { order: o.order, end: o.end && { type: o.end.type, name: o.end.name }, segs: o.segs.length }; },
        detents: (name) => detentsFor(name).map((d) => ({ to: d.to, deg: r2(d.deg) })),
        setDome: (deg) => { if (slitDone()) return; slit = norm180(deg); slitVel = 0; slitMode = 'free'; slitTravel = 99; view.domeTouched = true; },
        peekDome: (deg) => { if (slitDone()) return; slit = norm180(deg); slitVel = 0; slitMode = 'rest'; slitTravel = 0; },   // for stills: the slit stands there, and nothing is judged
        pushDome, select, turnBy,
        setMirror: (name, deg) => { if (NAMES.indexOf(name) < 0) return; wipe(name, true); aim[name] = face[name] = norm360(deg); saveFaces(); view.judgeT = 0.1; },
        aimAt: (name, to) => { wipe(name, true); L = trace(face); const d = detentsFor(name).filter((x) => x.to === to)[0]; if (!d) return false; aim[name] = face[name] = d.deg; saveFaces(); view.judgeT = 0.1; L = trace(face); return true; },
        frost: () => NAMES.reduce((o, k) => { o[k] = r2(frost[k]); return o; }, {}),
        wipe: (name, atOnce) => wipe(name, atOnce),
        setPlan, find, askLamp, lightLamp, holdDome,
        // the weather, the gust, the ring, the cold of Part III, by hand (for probes and stills)
        sky: (kind) => { const u = ((wxT % CYCLE_S) + CYCLE_S) % CYCLE_S; if (kind === 'clear') { if (u < SQUALL_S + RAMP_S) wxT += SQUALL_S + RAMP_S - u + 0.05; } else if (kind === 'snow') { if (u < RAMP_S || u >= SQUALL_S) wxT += (u < RAMP_S ? RAMP_S - u : CYCLE_S - u + RAMP_S) + 0.05; } else if (typeof kind === 'number') wxT = kind; return r2(skyQ()); },
        gust: () => { if (actNow() !== 2 || gustDone()) return false; startGust(); return true; },
        rollNow: () => { if (gustT >= 0) gustT = ROLL_AT + ROLL_S; return true; },
        ring: (v) => { if (actNow() !== 3) return false; heat = clamp(v, 0, 0.999); keep.quarter = Math.floor(heat * 4 + 1e-6); ringFloor = Math.min(0.75, keep.quarter / 4); set(KEYS.ring, String(ringFloor)); return r2(heat); },
        frostOn: (name) => { if (NAMES.indexOf(name) < 0) return false; frostOn(name); return true; },
        puffOn: (i) => { if (!L || !L.segs.length) return false; puffOn(L.segs[clamp(i || 0, 0, L.segs.length - 1)]); return true; },
        keepNext: (s) => { keep.t = 0; keep.next = s == null ? 0.01 : s; },
        // (12-12) the cold gust of Part III, by hand: begin one (on the glasses named, else its own), and hurry its phase on
        coldGust: (hit) => { if (actNow() !== 3 || keep.gust) return false; if (!startColdGust()) return false; if (Array.isArray(hit) && hit.length) keep.gust.hit = hit.filter((k) => M[k] && k !== D.cracked); return keep.gust.hit.slice(); },
        gustOn: () => { if (keep.gust) keep.gust.t = 99; return keep.gust ? keep.gust.phase : null; },
        frostTo: (name, v, rate) => { if (NAMES.indexOf(name) < 0) return false; melting[name] = false; frost[name] = clamp(v, 0, 0.999); grow[name] = rate == null ? 0.1 : rate; return true; },
        calm: (on) => { set(KEYS.calm, on ? 'true' : 'false'); paintCalm(); return calm(); },
        gfx: () => W,
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        world: () => {
          if (!W) return { gl: false };
          return { gl: true, phase: view.phase, post: !!(W.fx && W.fx.post), dome: r2(-W.dome.rotation.y / RAD), thread: r2(W.threadK), beam: r2(W.beamK),
            legs: W.legs.filter((l) => l.core.visible).length, lit: W.stands.filter((s) => s.litK > 0.5).map((s) => s.name), door: r2(W.doorOpen), lampK: r2(W.lampK), outside: view.outside,
            cam: [r2(W.cam.yaw), r2(W.cam.pitch)], sectors: W.sectors.filter((s) => s.g.visible).length,
            photo: !!W.domeIn.userData.photo, rime: W.stands.map((s) => r2(s.rime.material.uniforms.melt.value)), rimePhoto: !!(W.stands[0].rime.material.uniforms.map.value.image && W.stands[0].rime.material.uniforms.map.value.image.width >= 256),
            near: W.stands.filter((s) => s.nearK > 0.15).map((s) => s.name), hemi: r2(W.hemi.intensity), caseLight: r2(W.caseLight.intensity), threadDust: r2(W.threadMat.opacity), star: r2(W.polaris.scale.x), starShows: W.starShows() };
        },
        screenOf,
        // where to put a hand: the glass of a mirror, a point `far` metres from its axis on the bearing `deg`, a point of the dome, the burning-glass, a find
        mirrorAt: (name) => { const s = W && W.stands[NAMES.indexOf(name)]; return s ? screenOf(s.g.position.x, HM, s.g.position.z) : null; },
        roundMirror: (name, deg, far) => { const s = W && W.stands[NAMES.indexOf(name)]; const d = dirOf(deg), f = far || 1.2; return s ? screenOf(s.g.position.x + d[0] * f, HM, s.g.position.z - d[1] * f) : null; },
        domePoint: (deg, alt) => { const a = (alt == null ? 34 : alt) * RAD, b = deg * RAD; return screenOf(Math.sin(b) * Math.cos(a) * R, WH + Math.sin(a) * R, -Math.cos(b) * Math.cos(a) * R); },
        domeUnder: (cx, cy) => (W ? domeAt(cx, cy) : null), mirrorUnder: (cx, cy) => mirrorUnder(cx, cy),
        glassAt: () => { if (!W) return null; const p = W.shelfPoint(0, HM, 0); return screenOf(p.x, p.y, p.z); },
        gestureSeen: () => get(GESTURE_KEY) === 'true',
        lesson: () => (lessonOpen() ? lessonId : ''), closeLesson: () => closeLesson(),
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        settle: () => { NAMES.forEach((k) => { face[k] = aim[k]; }); view.judgeT = 0; if (W) { W.cam.p = null; W.cam.yaw = W.cam.tYaw; W.cam.pitch = W.cam.tPitch; } if (slitDone()) { view.homeT = 9; view.threadT = 9; if (W) { W.threadK = 1; W.beamK = 1; } } },
        shots: () => ({ opening: openingShots(), ending: endingShots() }),
        pinShot: (which, i, k) => { const sh = (which === 'ending' ? endingShots() : openingShots())[i]; if (!W || !sh) return false; view.outside = !!sh.out; const e = k == null ? 0.5 : k; const mix = (a, b) => a.map((v, n) => v + (b[n] - v) * e); const p = mix(sh.from.p, sh.to.p), l = mix(sh.from.l, sh.to.l); W.pin = { p, l }; return true; },
        unpin: () => { if (W) { W.pin = null; W.cam.p = null; } view.outside = false; }
      };
    })();
