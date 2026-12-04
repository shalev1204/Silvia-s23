    // =========================================================================
    // STATION 29 · THE COLD DOME (Tower I, the return · node 49)
    // The round observatory room at night, taken and left by the Ashes: seven brass mirrors on tripods turned to the wall
    // (the glass of Mirror III broken), three iron braziers still smoking, a ladder thrown down, the great telescope on
    // its pier, and in the south-east wall the chart shelf behind a short brass tube with a burning-glass.
    // Part I: Silvia pushes the heavy dome round (a circular drag on the dome itself) until its slit faces north and
    // Polaris stands in it; one thread of her light falls on Mirror I.
    // Part II (the room's own gesture): she turns each mirror with her hand, and the beam moves as she turns it. A mirror
    // gives back twice what it is turned. The light chains through every mirror it reaches; smoke, stone and iron stop
    // it; in the broken glass of Mirror III it dies. The burning-glass looks at Mirror V only: light held in it for two
    // seconds heats the lock, and the shelf opens on the chart case.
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
      const KEYS = { done: 'order_cold_dome_completed', slit: 'order_cold_dome_slit', faces: 'order_cold_dome_mirrors', finds: 'order_cold_dome_finds', lamp: 'order_cold_dome_lamp', stats: 'order_cold_dome_stats' };
      const HOWTO_KEY = 'order_cold_dome_howto', CINE_INTRO = 'order_cold_dome_cine_intro';
      const GESTURE_KEY = 'order_cold_dome_gesture_seen';   // she has turned a mirror with her own hand: the ghost hand rests
      const DOME_KEY = 'order_cold_dome_dome_pushed';       // and the same for the push on the dome
      const PAGE_IMG = './assets/journal_pages/page_27a_cold_dome.webp';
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
      const BLOCK_NAMES = { pier: 'the pier of the telescope', brazier_west: 'the smoke of the west brazier', brazier_south: 'the smoke of the south brazier', brazier_east: 'the smoke of the east brazier', fallen_ladder: 'the fallen ladder' };
      const STAND_R = 0.45;             // a stand stops (and takes) the light that passes within this of it
      const GLASS_R = 0.265;            // the mouth of the burning-glass: two degrees either side, seen from Mirror V
      const TUBE_R = 0.5;               // the brass of its tube
      const DETENT = 2.6;               // degrees of a mirror's turn within which its beam is drawn onto a stand it can see
      const HEAT_S = 2;                 // seconds the light must rest in the glass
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
      function clearLine(a, b, skip) {
        for (let i = 0; i < BLOCKS.length; i++) if (segHitsCircle(a, b, BLOCKS[i][1], BLOCKS[i][1][2])) return false;
        for (let i = 0; i < NAMES.length; i++) { const k = NAMES[i]; if (skip.indexOf(k) < 0 && segHitsCircle(a, b, M[k], STAND_R)) return false; }
        return true;
      }
      const LINKS = {};
      NAMES.forEach((a) => { LINKS[a] = NAMES.filter((b) => b !== a && clearLine(M[a], M[b], [a, b])); });
      const SEES_SHELF = NAMES.filter((k) => k !== D.cracked && clearLine(M[k], D.shelf, [k]));
      // the turn a mirror needs (the bearing its glass must face) to send light arriving along `din` on to the point `to`
      function faceFor(name, din, to) {
        const v = unit(sub(to, M[name])), n = [v[0] - din[0], v[1] - din[1]];
        return Math.hypot(n[0], n[1]) < 0.05 ? null : bearing(n[0], n[1]);
      }
      const NORTH_IN = [0, -1];         // the thread of Polaris comes down the slit from the north
      const SOLUTION = (() => {
        const out = {}; let din = NORTH_IN;
        D.route.forEach((k, i) => { const to = i + 1 < D.route.length ? M[D.route[i + 1]] : D.shelf; out[k] = faceFor(k, din, to); din = unit(sub(to, M[k])); });
        return out;
      })();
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
        hint: $('colddome-hint'), victory: $('colddome-victory'), victoryText: $('colddome-victory-text'), relicImg: $('colddome-relic-img'), done: $('btn-colddome-reward')
      };

      // ---- State ----
      const isDone = () => get(KEYS.done) === 'true';
      const slitDone = () => isDone() || get(KEYS.slit) === 'true';
      const lampLit = () => get(KEYS.lamp) === 'lit';
      const finds = () => { try { const l = JSON.parse(get(KEYS.finds) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
      const stats = () => { try { const o = JSON.parse(get(KEYS.stats) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
      const bump = (k, n) => { const s = stats(); s[k] = (s[k] || 0) + (n == null ? 1 : n); set(KEYS.stats, JSON.stringify(s)); };
      let slit = SLIT_START, slitVel = 0, slitMode = 'rest', slitTravel = 0, slitHold = 0;
      const face = {}, aim = {};        // where each glass looks now, and where her hand (or a key) is taking it
      let sel = 'I', heat = 0, L = null, lastSig = '', lastLit = '', planView = false, winning = false;
      function loadState() {
        let saved = null;
        try { saved = JSON.parse(get(KEYS.faces) || 'null'); } catch (e) { saved = null; }
        NAMES.forEach((k) => {
          const v = saved && typeof saved[k] === 'number' ? saved[k] : (isDone() && SOLUTION[k] != null ? SOLUTION[k] : START_FACES[k]);
          face[k] = aim[k] = norm360(v);
        });
        slit = slitDone() ? 0 : SLIT_START; slitVel = 0; slitMode = 'rest'; slitTravel = 0; slitHold = 0;
        heat = isDone() ? 1 : 0; winning = false;
      }
      const saveFaces = () => { const o = {}; NAMES.forEach((k) => { o[k] = r1(norm360(aim[k])); }); set(KEYS.faces, JSON.stringify(o)); };

      // ---- The light: from the slit to Mirror I, and on from glass to glass for as long as something sends it on ----
      function rayCircle(p, d, c, r) {
        const mx = p[0] - c[0], my = p[1] - c[1], b = mx * d[0] + my * d[1], cc = mx * mx + my * my - r * r, disc = b * b - cc;
        if (disc < 0) return Infinity;
        const s = Math.sqrt(disc), t1 = -b - s, t2 = -b + s;
        return t1 > 1e-6 ? t1 : (t2 > 1e-6 ? t2 : Infinity);
      }
      function cast(p, d, src) {
        let best = { type: 'wall', name: 'wall', t: rayCircle(p, d, [0, 0], D.R) };
        BLOCKS.forEach((b) => { const t = rayCircle(p, d, b[1], b[1][2]); if (t < best.t) best = { type: 'block', name: b[0], t }; });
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
        LINKS[name].forEach((to) => { const f = faceFor(name, din, M[to]); if (f != null) out.push({ to, deg: f }); });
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
        if (e.type === 'cracked') return way + ' · it dies in the broken glass';
        if (e.type === 'back') return way + ' · on the back of Mirror ' + e.name;
        if (e.type === 'block') return way + ' → ' + BLOCK_NAMES[e.name];
        return way + ' → the wall';
      }
      const compass = (deg) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(norm360(deg) / 45) % 8];

      // ---- Hints (hub/js/hint-ladder.js): one ladder for the dome, one for the light ----
      const domeHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's29-dome', station: 'Station 29', title: 'the slit of the dome', group: 'peaks',
        anchor: el.domeFeedback, solved: slitDone,
        texts: [
          'The page “The Cold Dome” is drawn with north at the top, and Mirror I stands on the north side of the room. The brass rose in the floor marks north too.',
          'The dome is heavy. Push it, let it run, and watch the sky pass in the slit. Polaris is the one bright star that stands alone.',
          'Bring the slit round until it stands right above Mirror I, on the north side, and let go. With Polaris in it, the dome settles by itself.'
        ]
      }) : { fail() {}, refresh() {}, level: () => 0 };
      const lightHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's29-light', station: 'Station 29', title: 'the thread of Polaris', group: 'peaks',
        anchor: el.lightFeedback, solved: isDone, active: slitDone,
        texts: [
          'The glass of Mirror III is broken. Do not send the light there: it dies in the cracks.',
          'The burning-glass on the shelf looks at one stand only: Mirror V. Light from any other stand only warms the brass of its tube.',
          'The whole way: Mirror I to Mirror IV, IV to VII, VII to V, and V into the burning-glass. Turn each mirror until its beam rests on the next.'
        ]
      }) : { fail() {}, refresh() {}, level: () => 0 };

      function say(text) { if (el.dispatch) el.dispatch.textContent = '"' + text + '"'; }
      function feedbackTo(node, text, kind) {
        if (!node) return;
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      const domeFeedback = (t, k) => feedbackTo(el.domeFeedback, t, k);
      const lightFeedback = (t, k) => feedbackTo(el.lightFeedback, t, k);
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
        const text = isDone() ? '✦ The shelf is open · the chart case'
          : !slitDone() ? 'The slit looks ' + compass(slit) + (Math.abs(slit) < 12 ? ' · almost' : '')
          : heat > 0.02 ? 'The glass is heating · ' + Math.round(clamp(heat, 0, 1) * 100) + '%' : chainText();
        if (el.status.textContent !== text) el.status.textContent = text;   // written only when it changes: the frame of the chapter watches this modal
      }

      // ---- Part I · the dome ----
      let lastRumble = 0, lastTick = 0;
      const every = (last, ms) => performance.now() - last >= ms;
      function pushDome(dir) {
        if (slitDone() || (cine && cine.active) || slitMode === 'settle') return;   // once the star is in the slit the dome finds its own place
        if (reduced()) { slit = norm180(slit + dir * 6); slitVel = 0; slitMode = 'free'; slitTravel += 6; }
        else { slitVel = clamp(slitVel + dir * 26, -120, 120); slitMode = 'free'; }
        if (get(DOME_KEY) !== 'true') set(DOME_KEY, 'true');
      }
      function stepDome(dt) {
        if (slitDone()) { slit = 0; slitVel = 0; return; }
        const g = view.grab && view.grab.kind === 'dome' ? view.grab : null;
        const before = slit;
        if (g) {
          // her hand leads it, and it comes after her hand with the weight of four tons of brass on a ring of rollers
          const w = reduced() ? 30 : 5.5, d = angDiff(g.want, slit);
          slitVel += (d * w * w - 2 * w * slitVel) * dt;
          slitVel = clamp(slitVel, -160, 160);
          slit = norm180(slit + slitVel * dt);
          slitHold = Math.abs(slit) < 2.5 && Math.abs(slitVel) < 8 ? slitHold + dt : 0;
          if (slitHold > 0.7) { dropGrab(); slitMode = 'settle'; }
        } else if (slitMode === 'free') {
          slitVel *= Math.exp(-1.25 * dt);
          slit = norm180(slit + slitVel * dt);
          if (Math.abs(slit) < 6 && Math.abs(slitVel) < 34) slitMode = 'settle';
          else if (Math.abs(slitVel) < 1.6) { slitVel = 0; slitMode = 'rest'; domeRests(); }
        } else if (slitMode === 'settle') {
          // with the star in it the dome finds its own place, as a heavy door finds its latch
          const w = 3.4;
          slitVel += (-slit * w * w - 2 * w * slitVel) * dt;
          slit = norm180(slit + slitVel * dt);
          if (reduced() || (Math.abs(slit) < 0.12 && Math.abs(slitVel) < 0.6)) { slit = 0; slitVel = 0; slitMode = 'rest'; domeHome(); }
        }
        const moved = Math.abs(angDiff(slit, before));
        slitTravel += moved;
        if (moved > 0.01 && Math.abs(slitVel) > 5 && every(lastRumble, 520)) {
          lastRumble = performance.now();
          if (!towerSound('dome_turn_loop', { volume: clamp(Math.abs(slitVel) / 90, 0.25, 0.8) })) cue('stone', { dur: 0.7 });
        }
      }
      function domeRests() {
        if (slitTravel < 8) { slitTravel = 0; return; }
        slitTravel = 0;
        if (!towerSound('dome_stop', { volume: 0.5 })) cue('thud');
        domeFeedback('The dome comes to rest. In the slit, a few cold stars and no more: this is the ' + compass(slit) + ', not the north.', 'error');
        domeHints.fail();
        render();
      }
      function domeHome() {
        if (slitDone()) return;
        set(KEYS.slit, 'true');
        slitTravel = 0;
        if (!towerSound('dome_stop', { volume: 0.7 })) cue('thud');
        setTimeout(() => { if (!cue('reveal') && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }, 350);
        domeFeedback('The slit faces north. Polaris stands in it, and one thread of her light falls on Mirror I.', 'ok');
        say('There she is. Polaris, standing in the slit, and one thread of her light on Mirror I. Leave the dome where it is now. Carry that thread across the room, Silvia, from glass to glass, to the shelf where the charts are kept. And Aurelia says: turn them gently.');
        subtitle('The dome settles on its ring. High in the slit a single star stands alone, and a thread of blue-white light comes down to Mirror I.', 5.5, 'act');
        view.threadT = 0; view.homeT = 0; view.fresh = true;
        if (W && W.fx) { W.fx.shake.add(0.03); W.fx.triumph({ x: wx(M.I[0]), y: HM, z: wz(M.I[1]) }, 0.5); }
        sel = 'I';
        render();
      }

      // ---- Part II · the mirrors ----
      function select(name, quiet) {
        if (NAMES.indexOf(name) < 0) return;
        sel = name;
        if (!quiet) cue('click');
        paintPicks();
      }
      // a key or a button turns the chosen mirror by a step; a step that crosses a place where its beam would rest stops there
      function turnBy(name, step) {
        if (!slitDone() || isDone() || winning || (cine && cine.active)) return false;
        if (NAMES.indexOf(name) < 0) return false;
        const from = aim[name], to = norm360(from + step);
        let stop = null;
        detentsFor(name).forEach((d) => {
          const a = angDiff(d.deg, from), b = angDiff(to, from);
          if (Math.abs(a) < 0.05) return;                                         // leaving the place it rests in
          if ((a > 0) === (b > 0) && Math.abs(a) <= Math.abs(b) + Math.abs(step) / 2 && (!stop || Math.abs(a) < Math.abs(angDiff(stop.deg, from)))) stop = d;
        });
        aim[name] = stop ? stop.deg : to;
        if (reduced()) face[name] = aim[name];
        view.caught[name] = stop ? stop.to : null;
        if (stop) catchSound(); else turnSound();
        bump('turns');
        saveFaces();
        view.judgeT = 0.35;
        return true;
      }
      function turnSound() {
        if (!every(lastTick, 110)) return;
        lastTick = performance.now();
        if (!towerSound('mirror_turn', { volume: 0.25 })) cue('brassTurn', { i: Math.floor(Math.random() * 5) });
      }
      function catchSound() { if (!towerSound('mirror_catch', { volume: 0.5 })) cue('tick', { f: 1500, v: 0.07 }); }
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
        if (Math.abs(angDiff(goal, aim[name])) > 0.8) turnSound();
        aim[name] = goal;
        return rest;
      }
      function releaseMirror(name, turned, rest) {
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
            if (!towerSound('mirror_catch', { volume: 0.7 })) cue('bell', { f: 1174.66 + 130 * NAMES.indexOf(fresh[fresh.length - 1]), v: 0.07, len: 1.6 });
            fresh.forEach((n) => { view.flash[n] = 1; });
          }
          lastLit = litNow;
        }
        if (!settled || L.sig === lastSig) return;
        lastSig = L.sig;
        const e = L.end, last = L.order[L.order.length - 1];
        if (e.type === 'cracked') {
          if (!towerSound('light_dies', { volume: 0.6 })) cue('crack');
          bump('deaths');
          lightFeedback('The light reaches Mirror III and breaks into a dull star in the cracks. It goes no further.', 'error');
          say('Mirror III. They put a hammer through it, Silvia. I ground that glass myself. The light goes in and does not come out.');
          lightHints.fail();
        } else if (e.type === 'tube') {
          lightFeedback('The light falls on the brass of the tube, not in its glass. The burning-glass looks at another stand.', 'error');
          say('It is on the tube, Silvia, on the side of it. The burning-glass does not look at Mirror ' + last + '. It was set to look at one stand, and one only.');
          lightHints.fail();
        } else if (e.type === 'block') {
          if (/brazier/.test(e.name) && !towerSound('brazier_hiss', { volume: 0.4 })) cue('flame', { dur: 0.5 });
          lightFeedback(e.name === 'pier' ? 'The beam breaks on the pier of the telescope.' : e.name === 'fallen_ladder' ? 'The beam breaks on the fallen ladder.' : 'The smoke of the brazier swallows the beam.', '');
        } else if (e.type === 'back') {
          lightFeedback('The light falls on the brass back of Mirror ' + e.name + '. Turn its glass toward the light.', '');
        } else if (e.type === 'glass') {
          lightFeedback('The light is in the burning-glass. Hold it there.', 'ok');
          say('It is in the glass. Hold it there, Silvia. Do not breathe on anything.');
        } else if (L.order.length > 1) {
          lightFeedback('Mirror ' + last + ' has the light. Its beam ends on the wall.', '');
        } else lightFeedback('', '');
        render();
      }
      function stepHeat(dt) {
        if (isDone() || winning) return;
        const on = !!(L && L.end && L.end.type === 'glass');
        const before = heat;
        heat = clamp(heat + (on ? dt / HEAT_S : -dt * 1.6), 0, 1);
        if (on && before === 0) { if (!towerSound('brazier_hiss', { volume: 0.25, rate: 1.6 })) cue('flame', { dur: 1.8 }); }
        if (heat >= 1) { winning = true; dropGrab(); completeStation(); }
      }

      // ---- The founders' lamp (hub/js/relic-use.js): an advantage, never a door ----
      const RU = () => window.RelicUse;
      const hasLamp = () => !!(RU() && RU().has('founders_lamp')) && !lampLit();
      function lightLamp() {
        set(KEYS.lamp, 'lit');
        if (!towerSound('brazier_hiss', { volume: 0.3 })) cue('flame', { dur: 1.4 });
        say('The founders’ lamp, low on the floor by the pier. Look at that, Silvia: every mote of dust between the mirrors is a small star. Now we can see the whole thread, from one end to the other.');
        lightFeedback('🪔 The lamp shows the dust in the air, and the whole beam with it.', 'ok');
        render();
      }
      function askLamp() {
        const ru = RU();
        if (!ru || ru.isOpen() || !slitDone() || isDone() || lampLit()) return;
        ru.ask({
          ask: 'The thread is thin, and where the air is clean I lose it. Something that shows the dust would show the light. What do we have, Silvia?',
          want: 'founders_lamp',
          wrong: {
            signal_mirror: 'One more mirror? The room has seven, and six of them are sound.',
            servant_spectacles: 'His spectacles show everything twice. One thread is hard enough to follow.',
            spyglass_lens: 'A lens gathers light. I need to see where it already is.',
            flint_tinder: 'A spark lasts a blink. I need a flame that stays.'
          },
          cancel: 'We can follow it without',
          onRight: () => {
            ru.spend('founders_lamp', { tag: 'LEFT BURNING IN THE COLD DOME', lore: 'Aurelia filled it from the oil the Ashes left by their braziers, and Hermes set it on the floor by the pier of the telescope. Its low flame showed the dust in the air, and the thread of Polaris with it.' }, lightLamp);
          }
        });
      }
      if (window.RelicUse) window.RelicUse.register('founders_lamp', () => { if (modal.style.display === 'none' || !slitDone() || isDone() || lampLit()) return false; RU().spend('founders_lamp', { tag: 'LEFT BURNING IN THE COLD DOME' }, lightLamp); return true; });

      // ---- What the Ashes and the years left behind (optional; each is one line, and is kept) ----
      const FINDS = {
        walnut: { name: 'A cracked walnut', label: 'Look by the east brazier', who: 'Hermes', line: 'A walnut, by the east brazier. Cracked cleanly in two, and the halves set side by side. Someone was eating here, not burning.' },
        lapis: { name: 'A blue thumbprint', label: 'Look at the edge of the shelf', who: 'Aurelia', line: 'That is my thumb. Lapis lazuli, ground for the blue of the charts. I shut this shelf with wet paint on my hand, the day of the fire.' }
      };
      function find(id) {
        const f = FINDS[id];
        if (!f || (cine && cine.active)) return;
        const l = finds(), first = l.indexOf(id) < 0;
        if (first) { l.push(id); set(KEYS.finds, JSON.stringify(l)); cue('paper'); }
        subtitle(f.who + ': “' + f.line + '”', 7, 'act');
        if (id === 'walnut') say(f.line); else say('Aurelia has her hand on the edge of the shelf. She says: “' + f.line + '”');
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
        lightFeedback('The glass glows white, the lock ticks twice, and the door of the shelf swings open.', 'ok');
        say('The lock ticked, Silvia. Fifty-five years, and it ticked like a watch. Aurelia has the shelf open with both hands. Her chart case is inside: tin, brass caps, the strap she mended twice, one side scorched. She is holding it, and she has not said a word.');
        sceneWin();
        applyVictory();
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        if (modal.style.display !== 'none') {
          clearTimeout(rewardTimer);
          if (reduced() || !W || !cine) rewardTimer = setTimeout(showReward, 2600);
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
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none') return;
        const num = (k) => parseInt(get(k) || '0', 10) || 0;
        const s = stats(), turns = s.turns || 0, deaths = s.deaths || 0, notes = domeHints.level() + lightHints.level(), way = (s.way || D.route);
        const got = finds();
        if (window.EclipseGlyphCard) window.EclipseGlyphCard.grant('A', 's29');
        const blocks = [{ label: 'In the shelf', lines: ['A case of tin with brass caps and a leather strap, scorched along one side.', 'Aurelia carried it out of the fire in 1971. Nobody has opened it since.'] }];
        if (got.length) blocks.push({ label: 'What the room kept', lines: got.map((id) => (id === 'walnut' ? 'By the east brazier: a walnut cracked cleanly in two, the halves side by side.' : 'On the edge of the shelf: a thumbprint in lapis lazuli. Aurelia’s, from 1971.')) });
        blocks.push({ label: 'Up the terrace stair', lines: ['A lamp is burning. Someone waits there with the Astrolabe, and has not moved.'] });
        reward.show({
          kicker: 'Station 29 · The Cold Dome', title: 'The Shelf Is Open',
          sub: 'Silvia turned the dome to the north and carried one thread of starlight across the room, from glass to glass, into the burning-glass of the chart shelf.',
          mapLabel: 'The way of the light', map: rewardMap(),
          stats: [[way.length, 'mirror carried the light', 'mirrors carried the light'], [turns, 'turn of a mirror', 'turns of the mirrors'], [deaths, 'time the light died in Mirror III', 'times the light died in Mirror III'], [notes, 'note from Hermes', 'notes from Hermes']],
          flawless: deaths === 0 && notes === 0 && num('order_hint_s29-light_fails') === 0 ? '✦ Not one thread of light lost on the way ✦' : '',
          glyph: window.EclipseGlyphCard && window.EclipseGlyphCard.html && window.EclipseGlyphCard.html('A') ? 'A' : '',
          relics: [{ id: CASE.id, img: relicImgOk ? './' + CASE.image : BLANK_IMG, name: 'The Chart Case', desc: 'Tin and brass, scorched along one side', isNew: justWon }],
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
        if (el.victoryText) el.victoryText.textContent = 'Silvia turned the dome until Polaris stood in the slit, and carried her thread of light from mirror to mirror, past the smoke and the broken glass, into the burning-glass. The shelf Aurelia shut in 1971 is open, and the chart case is in her hands.';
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
      let pageView = null;
      function closePage() { if (!pageView) return; const v = pageView; pageView = null; v.remove(); if (el.page) el.page.focus({ preventScroll: true }); }
      function openPage() {
        if (!pageOk || pageView) return;
        cue('paper');
        const v = document.createElement('div');
        v.className = 'journal-page-viewer colddome-page-viewer';
        v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Your journal: the page The Cold Dome');
        v.innerHTML = '<div class="jpv-bar"><span>📖 Your journal · “The Cold Dome”</span><button type="button" class="jpv-close" aria-label="Close the page">✕ Close</button></div>'
          + '<div class="jpv-scroll"><img class="jpv-page" src="' + PAGE_IMG + '" alt="The printed page The Cold Dome"></div>'
          + '<div class="jpv-tip">Scroll to read the whole page. The paper in your hands is the real one.</div>';
        v.addEventListener('click', (e) => { if (e.target === v || e.target.closest('.jpv-close')) closePage(); });
        document.body.appendChild(v);
        pageView = v;
        const c = v.querySelector('.jpv-close'); if (c) c.focus();
      }
      if (el.page) el.page.addEventListener('click', openPage);

      // ---- The panel ----
      function paintPicks() {
        if (!el.picks) return;
        Array.prototype.forEach.call(el.picks.children, (b) => {
          const k = b.getAttribute('data-mirror'), on = k === sel;
          b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on));
          b.classList.toggle('is-lit', !!(L && L.lit[k]));
        });
        if (marks) marks.stands.forEach((m) => { m.node.classList.toggle('is-sel', m.name === sel && slitDone() && !isDone()); });
      }
      function paintFinds() {
        if (!marks) return;
        const got = finds();
        marks.finds.forEach((f) => f.node.classList.toggle('is-found', got.indexOf(f.id) >= 0));
      }
      function render() {
        const done = isDone(), lightOn = slitDone();
        domeHints.refresh(); lightHints.refresh();
        if (el.domeStep) el.domeStep.style.display = done ? 'none' : '';
        if (el.lightStep) el.lightStep.style.display = lightOn && !done ? '' : 'none';
        [el.domeLeft, el.domeRight].forEach((b) => { if (b) b.disabled = lightOn; });
        [el.turnL, el.turnR, el.fineL, el.fineR].forEach((b) => { if (b) b.disabled = done || !lightOn; });
        if (el.lamp) el.lamp.hidden = !(lightOn && !done && hasLamp());
        if (el.plan) { el.plan.hidden = !lightOn; el.plan.setAttribute('aria-pressed', String(planView)); el.plan.textContent = planView ? '◪ Back into the room' : '▽ Look from above'; }
        if (el.chain) el.chain.textContent = lightOn ? chainText() : '';
        if (el.hint) {
          const hint = done ? '' : lightOn && lightHints.level() >= 2 ? '✦ Aurelia: he set the burning-glass himself, with a plumb line from Mirror V. It has never looked anywhere else.'
            : !lightOn && domeHints.level() >= 2 ? '✦ Aurelia: the slit used to stand over the first mirror every night. He would not start without her star.' : '';
          el.hint.style.display = hint ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        paintPicks(); paintFinds(); statusLine();
      }
      if (el.picks) NAMES.forEach((k, i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'colddome-pick'; b.setAttribute('data-mirror', k); b.textContent = k;
        b.setAttribute('aria-label', 'Mirror ' + k + (k === D.cracked ? ', its glass is broken' : '') + ' (key ' + (i + 1) + ')');
        b.addEventListener('click', () => select(k));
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
      const view = { grab: null, hover: null, caught: {}, flash: {}, findFlash: {}, judgeT: 0, threadT: 9, homeT: 9, winT: -1, phase: '', openT: 0,
        ghostT: -1, ghostRuns: 0, ghostOn: false, outside: false, endTimers: [], domeYaw: 0, swayT: 0 };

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
        scene.add(new T.HemisphereLight(0x6078c0, 0x100c0a, 0.4));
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

        // ---- Textures of the room: cut stone with frost in its joints, a paved floor with the brass rose, the brass of the dome ----
        const stoneTex = P.canvasTex(512, 512, (g, w) => {
          const rows = 8, per = 6, bh = w / rows, bw = w / per;
          g.fillStyle = '#2a2e3e'; g.fillRect(0, 0, w, w);
          for (let row = 0; row < rows; row++) for (let k = -1; k <= per; k++) {
            const x = k * bw + (row & 1) * bw / 2, y = row * bh, t = rnd();
            g.fillStyle = 'rgb(' + Math.round(62 + t * 26) + ',' + Math.round(66 + t * 26) + ',' + Math.round(84 + t * 28) + ')';
            g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
            g.fillStyle = 'rgba(225,235,255,0.2)'; g.fillRect(x + 2, y + 2, bw - 4, 3);
            g.fillStyle = 'rgba(10,12,24,0.3)'; g.fillRect(x + 2, y + bh - 6, bw - 4, 4);
          }
          for (let i = 0; i < 2600; i++) { g.fillStyle = (rnd() < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.03 + rnd() * 0.06) + ')'; g.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 2, 1 + rnd() * 2); }
          for (let i = 0; i < 14; i++) {   // rime in the joints and on the cold faces
            const x = rnd() * w, y = rnd() * w, rad = 30 + rnd() * 70, gr = g.createRadialGradient(x, y, 2, x, y, rad);
            gr.addColorStop(0, 'rgba(220,232,255,0.2)'); gr.addColorStop(1, 'rgba(220,232,255,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          }
        });
        const floorTex = P.canvasTex(1024, 1024, (g, w) => {
          const c = w / 2, k = c / (R + 0.3);   // pixels per metre
          g.fillStyle = '#22252f'; g.fillRect(0, 0, w, w);
          // rings of flagstones round the pier
          for (let ring = 0; ring < 9; ring++) {
            const r0 = ring * 0.82 * k, r1 = (ring + 1) * 0.82 * k, n = Math.max(6, Math.round(ring * 6.2 + 5)), off = rnd() * TAU;
            for (let i = 0; i < n; i++) {
              const a0 = off + i * TAU / n, a1 = off + (i + 1) * TAU / n, t = rnd();
              g.fillStyle = 'rgb(' + Math.round(50 + t * 22) + ',' + Math.round(54 + t * 22) + ',' + Math.round(70 + t * 24) + ')';
              g.beginPath(); g.arc(c, c, r1 - 1.5, a0 + 0.006, a1 - 0.006); g.arc(c, c, r0 + 1.5, a1 - 0.006, a0 + 0.006, true); g.closePath(); g.fill();
            }
          }
          for (let i = 0; i < 5000; i++) { g.fillStyle = (rnd() < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.03 + rnd() * 0.05) + ')'; g.fillRect(rnd() * w, rnd() * w, 1 + rnd() * 2, 1 + rnd() * 2); }
          // the brass rose: a ring near the wall, eight rays, and N at the north (the top of the page)
          g.strokeStyle = 'rgba(214,170,82,0.85)'; g.lineWidth = 4;
          g.beginPath(); g.arc(c, c, 9.25 * U * k, 0, TAU); g.stroke();
          g.lineWidth = 1.6; g.beginPath(); g.arc(c, c, 9.0 * U * k, 0, TAU); g.stroke();
          for (let i = 0; i < 72; i++) { const a = i * TAU / 72, r0 = (i % 9 === 0 ? 8.55 : i % 3 === 0 ? 8.75 : 8.88) * U * k; g.lineWidth = i % 9 === 0 ? 3 : 1.4; g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * 9.0 * U * k, c - Math.cos(a) * 9.0 * U * k); g.stroke(); }
          for (let i = 0; i < 8; i++) {
            const a = i * TAU / 8, r0 = 2.5 * U * k, r1 = (i % 2 ? 5.2 : 8.4) * U * k;
            g.strokeStyle = 'rgba(214,170,82,' + (i % 2 ? 0.3 : 0.5) + ')'; g.lineWidth = i % 2 ? 1.6 : 2.6;
            g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); g.stroke();
          }
          g.fillStyle = 'rgba(240,200,110,0.95)'; g.font = '600 ' + Math.round(0.8 * k) + 'px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('N', c, c - 9.72 * U * k + 0.42 * k);
          g.font = '600 ' + Math.round(0.5 * k) + 'px Cinzel, Georgia, serif'; g.fillStyle = 'rgba(214,170,82,0.7)';
          g.fillText('S', c, c + 9.4 * U * k - 0.3 * k); g.fillText('E', c + 9.4 * U * k - 0.3 * k, c); g.fillText('W', c - 9.4 * U * k + 0.3 * k, c);
          // snow blown in through the slit (it stood to the north-west), and by the door in the west
          const snow = (bx, by, rad, op) => { const x = c + bx * U * k, y = c - by * U * k, gr = g.createRadialGradient(x, y, 1, x, y, rad * U * k); gr.addColorStop(0, 'rgba(232,240,255,' + op + ')'); gr.addColorStop(0.6, 'rgba(225,235,255,' + op * 0.5 + ')'); gr.addColorStop(1, 'rgba(225,235,255,0)'); g.fillStyle = gr; g.fillRect(x - rad * U * k, y - rad * U * k, rad * 2 * U * k, rad * 2 * U * k); };
          for (let i = 0; i < 26; i++) { const a = (SLIT_START + (rnd() - 0.5) * 34) * RAD, rr = 3.5 + rnd() * 6; snow(Math.sin(a) * rr, Math.cos(a) * rr, 0.5 + rnd() * 1.3, 0.16 + rnd() * 0.3); }
          for (let i = 0; i < 8; i++) snow(-9.3 + rnd() * 1.6, -0.9 + (rnd() - 0.5) * 2.2, 0.5 + rnd() * 1.0, 0.25 + rnd() * 0.3);
          for (let i = 0; i < 5; i++) snow((rnd() - 0.5) * 1.6, 8.6 + rnd() * 1.0, 0.5 + rnd() * 0.8, 0.3 + rnd() * 0.3);
          // soot round the three braziers
          BLOCKS.filter((b) => /brazier/.test(b[0])).forEach((b) => { const x = c + b[1][0] * U * k, y = c - b[1][1] * U * k, gr = g.createRadialGradient(x, y, 4, x, y, 1.5 * U * k); gr.addColorStop(0, 'rgba(8,6,6,0.75)'); gr.addColorStop(1, 'rgba(8,6,6,0)'); g.fillStyle = gr; g.fillRect(x - 2 * k, y - 2 * k, 4 * k, 4 * k); });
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
          for (let i = 0; i < 40; i++) {   // verdigris runs down from the seams
            const x = rnd() * w, y = rnd() * h, len = 20 + rnd() * 90, lg = g.createLinearGradient(x, y, x, y + len);
            lg.addColorStop(0, 'rgba(70,150,130,0.3)'); lg.addColorStop(1, 'rgba(70,150,130,0)'); g.fillStyle = lg; g.fillRect(x, y, 3 + rnd() * 8, len);
          }
          // the bright brass lips of the slit, and frost creeping in from it
          const fr = g.createLinearGradient(w / 2 - 70, 0, w / 2 + 70, 0);
          fr.addColorStop(0, 'rgba(220,232,255,0)'); fr.addColorStop(0.5, 'rgba(220,232,255,0.42)'); fr.addColorStop(1, 'rgba(220,232,255,0)');
          g.fillStyle = fr; g.fillRect(w / 2 - 70, 0, 140, h * 0.6);
          g.fillStyle = 'rgba(255,225,150,0.75)'; g.fillRect(w / 2 - 33, 0, 5, h * 0.6); g.fillRect(w / 2 + 28, 0, 5, h * 0.6);
        });
        domeTex.wrapS = domeTex.wrapT = T.ClampToEdgeWrapping;
        const stone = paint({ color: 0xffffff, map: rep(stoneTex, 9, 1.1), side: T.BackSide }, 0x7088c8, 0.12);
        const stoneOut = paint({ color: 0x9aa2bc, map: rep(stoneTex.clone(), 7, 2.2) }); stoneOut.map.needsUpdate = true;
        const stoneDark = paint({ color: 0x444a60 });
        const stonePale = paint({ color: 0x6a7088 }, 0x90a8e0, 0.12);
        const brass = paint({ color: 0x8c6a22, emissive: 0x140e03 }, 0xffd890, 0.35);
        const brassDark = paint({ color: 0x4e3d1a, emissive: 0x0a0602 }, 0xc0a060, 0.22);
        const iron = paint({ color: 0x23252e }, 0x8090c0, 0.2);
        const wood = paint({ color: 0x4a3524 }, 0xa08060, 0.12);
        const cedar = paint({ color: 0x321a0e, emissive: 0x070302 }, 0xd0a070, 0.1);
        const snowMat = paint({ color: 0xdfe8fa, emissive: 0x18202c }, 0xbcd0ff, 0.3);
        const tin = paint({ color: 0x8e96a0, emissive: 0x0c0e10 }, 0xe0f0ff, 0.45);

        // ---- The floor, the wall and what stands on it. The wall is drawn from inside only, and what hangs on it belongs to a
        // slice of the round: a slice the camera stands behind is not drawn, so nothing ever stands between her and the mirrors ----
        const floor = new T.Mesh(new T.CircleGeometry(R + 0.3, 72), paint({ color: 0xffffff, map: floorTex }));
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
          // the brass ring the dome runs on, a plinth, and a pilaster at each joint of the round
          const a0 = k * TAU / NSEC - Math.PI / 2;
          const railGeo = new T.TorusGeometry(R - 0.06, 0.075, 6, 8, TAU / NSEC); railGeo.rotateX(Math.PI / 2); railGeo.rotateY(-a0);
          const rail = new T.Mesh(railGeo, brass); rail.position.y = WH - 0.02; sectors[k].g.add(rail);
          const plGeo = new T.TorusGeometry(R - 0.1, 0.16, 5, 8, TAU / NSEC); plGeo.rotateX(Math.PI / 2); plGeo.rotateY(-a0);
          const pl = new T.Mesh(plGeo, stoneDark); pl.position.y = 0.1; pl.scale.y = 1.6; sectors[k].g.add(pl);
          const f = onWall(k * 360 / NSEC + 0.01, k);
          if (Math.abs(angDiff(k * 360 / NSEC + 2, SHELF_B)) > GAP + 1) {   // none before the chart shelf
            solid(new T.BoxGeometry(0.46, WH, 0.2), stonePale, 0.23, WH / 2, 0.08, f, true);
            solid(new T.BoxGeometry(0.6, 0.16, 0.3), stonePale, 0.23, WH - 0.22, 0.1, f, true);
          }
          // the rollers of the ring, three to a slice
          for (let q = 0; q < 3; q++) { const fr = onWall((k + (q + 0.5) / 3) * 360 / NSEC, k); const rl = solid(new T.CylinderGeometry(0.07, 0.07, 0.1, 10), brassDark, 0, WH - 0.14, 0.12, fr, true); rl.rotation.z = Math.PI / 2; }
        }

        // the door they came in by, in the west: oak, standing open, with the snow that walked in before them
        const door = onWall(265);
        solid(new T.BoxGeometry(1.5, 2.3, 0.22), stoneDark, 0, 1.15, 0.0, door, true);
        solid(new T.BoxGeometry(1.1, 2.0, 0.06), new T.MeshBasicMaterial({ color: 0x05080f }), 0, 1.0, 0.115, door, true);
        const leaf = new T.Group(); leaf.position.set(-0.55, 0, 0.14); leaf.rotation.y = 1.15; door.add(leaf);
        solid(new T.BoxGeometry(1.1, 2.0, 0.08), wood, 0.55, 1.0, 0, leaf);
        [0.4, 1.0, 1.6].forEach((y) => solid(new T.BoxGeometry(1.06, 0.07, 0.1), iron, 0.55, y, 0, leaf, true));
        const drift = solid(new T.SphereGeometry(1, 16, 10), snowMat, 0.1, 0, 0.75, door, true); drift.scale.set(1.2, 0.2, 0.9);
        const doorCold = glow(0x90a8ff, 0.22); doorCold.scale.set(2.6, 2.6, 1); doorCold.position.set(0, 1.0, 0.3); door.add(doorCold);

        // the stair to the terrace, in the east-north-east: an arch shut by an iron grille, and a lamp burning somewhere above it
        const gate = onWall(78);
        solid(new T.BoxGeometry(1.6, 2.45, 0.24), stoneDark, 0, 1.22, 0.0, gate, true);
        solid(new T.BoxGeometry(1.14, 2.05, 0.05), new T.MeshBasicMaterial({ color: 0x120a05 }), 0, 1.02, 0.125, gate, true);
        for (let s = 0; s < 4; s++) solid(new T.BoxGeometry(1.1, 0.2, 0.3), stonePale, 0, 0.1 + s * 0.2, 0.02 - s * 0.02, gate, true).scale.set(1, 1, 1 - s * 0.2);
        for (let b = 0; b < 7; b++) solid(new T.CylinderGeometry(0.018, 0.018, 2.05, 6), iron, -0.48 + b * 0.16, 1.02, 0.17, gate, true);
        [0.5, 1.2, 1.9].forEach((y) => solid(new T.BoxGeometry(1.14, 0.045, 0.03), iron, 0, y, 0.17, gate, true));
        solid(new T.BoxGeometry(0.14, 0.2, 0.08), iron, 0.4, 1.05, 0.2, gate, true);   // its lock, on the inside of the bars
        const stairGlow = glow(0xffb05a, 0.55); stairGlow.scale.set(1.9, 2.6, 1); stairGlow.position.set(0, 1.45, 0.16); gate.add(stairGlow);
        const stairLight = new T.PointLight(0xffa850, 0.9, 5.5, 1.7); stairLight.position.set(0, 1.7, 0.5); gate.add(stairLight);

        // ---- The dome: a hemisphere of riveted brass on its ring, drawn from inside, with one slit from its foot past its crown.
        // Its skin is laid out round the east-west axis, so the slit is a band between two parallels and its lips are straight ----
        const SLIT_HALF = Math.asin(0.6 / R), SLIT_END = Math.PI / 2 + 0.3;
        function domeGeo(Rd, cut) {
          const lats = [], lons = [], NLAT = lowPower ? 36 : 54, NLON = lowPower ? 26 : 40;
          for (let i = 0; i <= NLAT; i++) lats.push(-Math.PI / 2 + 0.015 + (Math.PI - 0.03) * i / NLAT);
          for (let j = 0; j <= NLON; j++) lons.push(Math.PI * j / NLON);
          if (cut) { lats.push(-SLIT_HALF, SLIT_HALF); lons.push(SLIT_END); }
          const uniq = (a) => a.sort((x, y) => x - y).filter((v, i, l) => !i || v - l[i - 1] > 1e-5);
          const la = uniq(lats), lo = uniq(lons), pos = [], nor = [], uv = [], idx = [];
          la.forEach((lat) => lo.forEach((lon) => {
            const x = Math.sin(lat), y = Math.cos(lat) * Math.sin(lon), z = -Math.cos(lat) * Math.cos(lon);
            pos.push(x * Rd, y * Rd, z * Rd); nor.push(x, y, z); uv.push((lat + Math.PI / 2) / Math.PI, 1 - lon / Math.PI);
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
          return g;
        }
        const dome = new T.Group(); dome.position.y = WH; scene.add(dome);
        const domeIn = new T.Mesh(domeGeo(R, true), paint({ color: 0xffffff, map: domeTex, side: T.BackSide, emissive: 0x0a0804 }, 0xffd890, 0.1));
        domeIn.receiveShadow = false; dome.add(domeIn);
        // two lugs of bright brass on the ring, at the foot of the slit: where the slit is, seen from anywhere (and from above)
        const lugMat = new T.MeshBasicMaterial({ color: 0xffe2a0, toneMapped: false });
        const lugs = [-1, 1].map((s) => { const m = new T.Mesh(new T.BoxGeometry(0.1, 0.34, 0.3), lugMat); m.position.set(s * 0.66, 0.1, -(R - 0.2)); dome.add(m); return m; });
        const slitMark = new T.Mesh(new T.PlaneGeometry(1.2, 0.9), new T.MeshBasicMaterial({ map: glowTex, color: 0xbfd4ff, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        slitMark.rotation.x = -Math.PI / 2; slitMark.position.set(0, -WH + 0.03, -(R - 0.75)); dome.add(slitMark);

        // ---- Outside, for the first film only: the tower on its summit in the last of the dusk, snow, the gorge, the far peaks ----
        const outside = new T.Group(); outside.visible = false; scene.add(outside);
        solid(new T.CylinderGeometry(R + 0.8, R + 1.1, WH + 7, 48, 1, true), stoneOut, 0, (WH - 7) / 2 + 0.05, 0, outside, true);
        const gallery = solid(new T.CylinderGeometry(R + 2.0, R + 1.7, 0.3, 48), stoneDark, 0, WH - 0.1, 0, outside, true);
        gallery.receiveShadow = false;
        for (let i = 0; i < 36; i++) { const a = i * TAU / 36; solid(new T.CylinderGeometry(0.03, 0.03, 1.0, 5), iron, Math.sin(a) * (R + 1.9), WH + 0.5, Math.cos(a) * (R + 1.9), outside, true); }
        const galRail = solid(new T.TorusGeometry(R + 1.9, 0.035, 5, 64), iron, 0, WH + 1.0, 0, outside, true); galRail.rotation.x = Math.PI / 2;
        const domeOut = new T.Mesh(domeGeo(R + 0.5, true), paint({ color: 0x4a6a66, emissive: 0x040808 }, 0x9cc0ff, 0.35));
        domeOut.visible = false; dome.add(domeOut);
        const cap = new T.Mesh(new T.SphereGeometry(R + 0.56, 40, 10, 0, TAU, 0, 0.62), snowMat); cap.visible = false; dome.add(cap);
        const lampOut = glow(0xffb45a, 0.95); lampOut.scale.set(2.4, 2.4, 1); const lo = dirOf(168); lampOut.position.set(lo[0] * (R + 1.4), WH + 1.3, -lo[1] * (R + 1.4)); outside.add(lampOut);
        const lampCore = glow(0xfff0d0, 1); lampCore.scale.set(0.5, 0.5, 1); lampCore.position.copy(lampOut.position); outside.add(lampCore);
        const doorOut = new T.Group(); doorOut.position.set(-(R + 1.02), 0, -dirOf(265)[1] * R); doorOut.rotation.y = -Math.PI / 2; outside.add(doorOut);
        solid(new T.BoxGeometry(1.7, 2.5, 0.3), stoneDark, 0, 1.25, 0, doorOut, true);
        solid(new T.BoxGeometry(1.1, 2.0, 0.1), new T.MeshBasicMaterial({ color: 0x020308 }), 0, 1.0, 0.14, doorOut, true);
        const leafOut = solid(new T.BoxGeometry(1.1, 2.0, 0.08), wood, -0.95, 1.0, 0.5, doorOut, true); leafOut.rotation.y = -1.2;
        [0.4, 1.0, 1.6].forEach((y) => solid(new T.BoxGeometry(1.06, 0.07, 0.1), iron, 0, y - 1.0, 0, leafOut, true));
        solid(new T.BoxGeometry(1.9, 0.26, 0.4), stonePale, 0, 2.6, 0.02, doorOut, true);   // its lintel
        const driftOut = solid(new T.SphereGeometry(1, 16, 10), snowMat, 0.2, -0.12, 0.45, doorOut, true); driftOut.scale.set(1.2, 0.2, 0.7);
        const driftIn = solid(new T.SphereGeometry(1, 12, 8), snowMat, -0.2, -0.02, 0.1, doorOut, true); driftIn.scale.set(0.7, 0.16, 0.6);
        // the summit: a cone of rock and snow that falls away on every side, and steeply into the gorge on the east
        (function () {
          // rings instead of a fan, so the slopes have somewhere to bend
          const rings = 26, seg = 72, pos = [], col = [], idx = [];
          for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
            const rr = (R + 1.0) + Math.pow(i / rings, 1.7) * 150, a = j * TAU / seg, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
            const n = Math.sin(a * 3 + 1.3) * 0.5 + Math.sin(a * 7 + i * 0.6) * 0.3 + Math.sin(a * 13 + i * 1.7) * 0.2;
            const fall = (rr - R - 1) * (0.42 + 0.2 * n) + Math.max(0, x - 9) * 0.9 * clamp((rr - R) / 12, 0, 1);
            const y = -0.05 - fall + n * Math.min(2.2, (rr - R) * 0.12);
            pos.push(x, y, z);
            const rock = clamp(0.5 + n * 0.9 + (x > 12 ? 0.5 : 0), 0, 1) > 0.78 ? 1 : 0, sh = 0.72 + 0.28 * rnd();
            col.push(rock ? 0.16 * sh : 0.62 * sh, rock ? 0.18 * sh : 0.7 * sh, rock ? 0.26 * sh : 0.9 * sh);
            if (i < rings && j < seg) { const p0 = i * (seg + 1) + j, p1 = p0 + seg + 1; idx.push(p0, p0 + 1, p1, p1, p0 + 1, p1 + 1); }
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
          const m = new T.Mesh(g, paint({ color: 0xffffff, vertexColors: true }, 0x8fa8e8, 0.2)); m.receiveShadow = false; outside.add(m);
          const apron = new T.Mesh(new T.RingGeometry(R + 0.6, R + 3.2, 48), snowMat); apron.rotation.x = -Math.PI / 2; apron.position.y = -0.04; outside.add(apron);
        })();
        // the far ranges: two jagged curtains of rock and snow against the last light
        [[120, 30, 0x1a2140, 0x6878a8, 1.1], [170, 46, 0x121830, 0x48588a, 4.3]].forEach(([rad, top, low, high, ph]) => {
          const n = 160, pos = [], col = [], idx = [], cl = new T.Color(low), ch = new T.Color(high);
          for (let i = 0; i <= n; i++) {
            const a = i * TAU / n, h = top * (0.45 + 0.3 * Math.abs(Math.sin(a * 3 + ph)) + 0.18 * Math.abs(Math.sin(a * 7.3 + ph * 2)) + 0.1 * Math.abs(Math.sin(a * 17 + ph)) + (i % 2 ? 0.05 : 0));
            pos.push(Math.sin(a) * rad, -44, Math.cos(a) * rad, Math.sin(a) * rad * 0.94, h - 30, Math.cos(a) * rad * 0.94);
            col.push(cl.r, cl.g, cl.b, ch.r, ch.g, ch.b);
            if (i < n) { const p0 = i * 2; idx.push(p0, p0 + 2, p0 + 1, p0 + 1, p0 + 2, p0 + 3); }
          }
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
          outside.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: true })));
        });

        // ---- The pier and the great telescope: a drum of stone, an iron column, the long brass tube left pointing at nothing ----
        const pier = new T.Group(); pier.position.set(wx(D.blocks.pier[0]), 0, wz(D.blocks.pier[1])); scene.add(pier);
        const PR = D.blocks.pier[2] * U;
        solid(new T.CylinderGeometry(PR, PR, 0.2, 40), stoneDark, 0, 0.1, 0, pier);
        const drumTex = stoneTex.clone(); drumTex.needsUpdate = true; rep(drumTex, 2.4, 0.42);
        solid(new T.CylinderGeometry(PR * 0.84, PR * 0.9, 0.85, 40), paint({ color: 0xd8dcec, map: drumTex }), 0, 0.6, 0, pier);
        solid(new T.CylinderGeometry(PR * 0.88, PR * 0.84, 0.1, 40), stoneDark, 0, 1.07, 0, pier);
        solid(new T.CylinderGeometry(0.2, 0.34, 1.35, 16), iron, 0, 1.78, 0, pier);
        solid(new T.CylinderGeometry(0.44, 0.44, 0.06, 28), brass, 0, 1.2, 0, pier);            // the hour circle
        const scope = new T.Group(); scope.position.set(0, 2.5, 0); scope.rotation.order = 'YXZ';
        scope.rotation.y = -300 * RAD; scope.rotation.x = -(Math.PI / 2 - 34 * RAD); pier.add(scope);   // parked low, to the north-west
        solid(new T.CylinderGeometry(0.2, 0.25, 4.3, 24), brass, 0, 0.2, 0, scope);
        solid(new T.CylinderGeometry(0.265, 0.265, 0.5, 24), brassDark, 0, 2.3, 0, scope);       // the dew cap
        solid(new T.CylinderGeometry(0.09, 0.13, 0.5, 14), brassDark, 0, -2.15, 0, scope);       // the eye end
        solid(new T.CylinderGeometry(0.05, 0.05, 1.1, 10), brass, 0.3, -1.0, 0, scope);          // the finder
        [-0.9, 0.2, 1.3].forEach((y) => { const b = solid(new T.TorusGeometry(0.25, 0.025, 6, 24), brassDark, 0, y, 0, scope); b.rotation.x = Math.PI / 2; });
        const fork = solid(new T.BoxGeometry(0.7, 0.16, 0.2), iron, 0, 2.48, 0, pier); fork.rotation.y = -300 * RAD;
        const cw = solid(new T.SphereGeometry(0.2, 12, 10), iron, 0, 2.1, 0.5, pier); cw.scale.y = 1.3;
        // the object glass lies in pieces on the stone: a few cold glints
        const shardMat = new T.MeshBasicMaterial({ color: 0x9cc0f0, transparent: true, opacity: 0.55, toneMapped: false, side: T.DoubleSide });
        for (let i = 0; i < 9; i++) { const a = rnd() * TAU, rr = PR + 0.15 + rnd() * 0.7, s = new T.Mesh(new T.CircleGeometry(0.05 + rnd() * 0.07, 3), shardMat); s.position.set(pier.position.x + Math.sin(a) * rr, 0.012, pier.position.z + Math.cos(a) * rr); s.rotation.set(-Math.PI / 2, 0, rnd() * 6); scene.add(s); }

        // ---- The three braziers of the Ashes: iron, low, their embers nearly out, and a column of smoke over each ----
        const braziers = BLOCKS.filter((b) => /brazier/.test(b[0])).map((b, i) => {
          let g = null;
          try { g = SC.props.brazier(paint, { height: 0.62, intensity: 0.9, range: 6.5 }); } catch (e) { g = new T.Group(); }
          g.scale.setScalar(1.15);
          g.position.set(wx(b[1][0]), 0, wz(b[1][1])); g.rotation.y = i * 2.1;
          g.traverse((o) => {
            if (o.isMesh && o.geometry && o.geometry.type !== 'CircleGeometry') { o.material = iron; o.castShadow = true; }
            else if (o.isMesh) o.material.color.setHex(0xb8360e);                       // the coals, nearly out
            else if (o.isSprite) { o.material.color.setHex(0xff5a1c); o.material.opacity *= 0.5; }
            else if (o.isPointLight) o.color.setHex(0xff6a30);
          });
          scene.add(g);
          return { g, name: b[0], at: [g.position.x, g.position.z], ph: i * 2.3, lit: 0 };
        });
        // beside the east brazier, on the floor: the two halves of a walnut, set side by side
        const nutAt = [wx(D.blocks.brazier_east[0] + 1.05), wz(D.blocks.brazier_east[1] - 0.75)];
        const nutMat = paint({ color: 0x8a5a2c, emissive: 0x140a04 }, 0xffc080, 0.3);
        [-0.045, 0.045].forEach((dx) => { const h = solid(new T.SphereGeometry(0.04, 10, 6, 0, TAU, 0, Math.PI / 2), nutMat, nutAt[0] + dx, 0.004, nutAt[1], scene, true); h.scale.y = 0.8; });

        // ---- The ladder they threw down: it lies across an overturned chart bench, and stands in the way of the light ----
        const lad = new T.Group(); lad.position.set(wx(D.blocks.fallen_ladder[0]), 0, wz(D.blocks.fallen_ladder[1])); lad.rotation.y = 0.7; scene.add(lad);
        const bench = solid(new T.BoxGeometry(0.75, 0.5, 0.42), wood, 0.12, 0.25, 0.05, lad); bench.rotation.z = 0.12;
        const lg = new T.Group(); lg.position.set(-0.46, 0.04, 0); lg.rotation.z = -1.05; lad.add(lg);
        [-0.2, 0.2].forEach((z) => solid(new T.BoxGeometry(0.06, 2.1, 0.05), wood, 0, 1.05, z, lg));
        for (let i = 0; i < 6; i++) solid(new T.BoxGeometry(0.035, 0.035, 0.42), wood, 0, 0.25 + i * 0.32, 0, lg);
        for (let i = 0; i < 4; i++) { const pp = solid(new T.PlaneGeometry(0.3, 0.42), new T.MeshBasicMaterial({ color: 0x9a927c, side: T.DoubleSide }), lad.position.x + (rnd() - 0.5) * 1.6, 0.012 + i * 0.002, lad.position.z + (rnd() - 0.5) * 1.6, scene, true); pp.rotation.set(-Math.PI / 2, 0, rnd() * 6); }

        // ---- The seven mirrors: a tripod of brass, a yoke, and a round glass that turns about its own upright axis ----
        const mirrorTex = P.canvasTex(128, 128, (g, w) => {
          const gr = g.createLinearGradient(0, 0, w, w);
          gr.addColorStop(0, '#5f7396'); gr.addColorStop(0.45, '#c7d6ee'); gr.addColorStop(0.55, '#8799b9'); gr.addColorStop(1, '#3f4d6c');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
          g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(18, 96); g.lineTo(96, 18); g.stroke();
        });
        const crackTex = P.canvasTex(128, 128, (g, w) => {
          g.fillStyle = '#3a4258'; g.fillRect(0, 0, w, w);
          g.strokeStyle = 'rgba(200,214,240,0.85)'; g.lineWidth = 1.6;
          for (let i = 0; i < 11; i++) { const a = i * 0.6 + rnd() * 0.3; g.beginPath(); g.moveTo(58, 66); let x = 58, y = 66; for (let s = 0; s < 4; s++) { x += Math.cos(a + (rnd() - 0.5) * 0.7) * 17; y += Math.sin(a + (rnd() - 0.5) * 0.7) * 17; g.lineTo(x, y); } g.stroke(); }
          g.fillStyle = '#080a12'; g.beginPath(); g.moveTo(58, 66); g.lineTo(84, 50); g.lineTo(92, 78); g.closePath(); g.fill();
          g.beginPath(); g.moveTo(58, 66); g.lineTo(34, 88); g.lineTo(52, 100); g.closePath(); g.fill();
        });
        const MR = 0.44;   // the glass is a little larger than life, to be found by a finger
        const discGeo = new T.CylinderGeometry(MR, MR, 0.03, 40); discGeo.rotateX(Math.PI / 2);
        const faceGeo = new T.CircleGeometry(MR - 0.035, 40);
        const rimGeo = new T.TorusGeometry(MR, 0.032, 8, 40);
        const legGeo = new T.CylinderGeometry(0.02, 0.028, 1.0, 6);
        const stands = NAMES.map((name) => {
          const g = new T.Group(); g.position.set(wx(M[name][0]), 0, wz(M[name][1])); scene.add(g);
          for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5, leg = solid(legGeo, brassDark, Math.sin(a) * 0.19, 0.42, Math.cos(a) * 0.19, g); leg.rotation.set(Math.cos(a) * 0.42, 0, -Math.sin(a) * 0.42); }
          solid(new T.CylinderGeometry(0.05, 0.06, 0.12, 10), brass, 0, 0.84, 0, g);
          solid(new T.CylinderGeometry(0.022, 0.022, 0.3, 8), brass, 0, 0.72, 0, g);
          const dial = solid(new T.CylinderGeometry(0.2, 0.2, 0.018, 28), brass, 0, 0.78, 0, g);   // the divided circle under the yoke
          const head = new T.Group(); head.position.y = HM; g.add(head);
          const yoke = solid(new T.TorusGeometry(MR + 0.07, 0.02, 6, 24, Math.PI), brassDark, 0, 0, 0, head); yoke.rotation.z = Math.PI;
          solid(new T.CylinderGeometry(0.02, 0.02, 0.4, 6), brassDark, 0, -MR - 0.23, 0, head);
          solid(discGeo, brassDark, 0, 0, 0.018, head);
          solid(rimGeo, brass, 0, 0, 0, head);
          const glass = new T.Mesh(faceGeo, new T.MeshBasicMaterial({ map: name === D.cracked ? crackTex : mirrorTex, color: name === D.cracked ? 0x8a94aa : 0x9fb0cc, toneMapped: false }));
          glass.rotation.y = Math.PI; glass.position.z = -0.005; head.add(glass);                // the glass looks north when its bearing is 0
          const pointer = solid(new T.BoxGeometry(0.03, 0.012, 0.19), lugMat, 0, 0.79 - HM, -0.1, head, true);   // rides the divided circle, on the side the glass looks
          const halo = glow(0xcfe2ff, 0); halo.scale.set(1.9, 1.9, 1); halo.position.z = -0.05; head.add(halo);
          const ringM = new T.Mesh(new T.RingGeometry(0.56, 0.62, 48), new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide }));
          ringM.rotation.x = -Math.PI / 2; ringM.position.y = 0.03; g.add(ringM);
          return { name, g, head, glass, halo, hold: ringM, dial, pointer, k: 0, litK: 0 };
        });

        // ---- The chart shelf: a press of cedar and iron let into the south-east wall. Its door carries a short brass tube with
        // a burning-glass at its mouth, and the tube was set to look at Mirror V and at nothing else ----
        const shelf = new T.Group();
        const SB = bearing(SHELF_N[0], SHELF_N[1]);
        shelf.position.set(wx(D.shelf[0]), 0, wz(D.shelf[1])); shelf.rotation.y = -SB * RAD;   // its -z looks along the tube, toward Mirror V
        scene.add(shelf);
        const TUBE = 0.42, DEPTH = 0.75;
        const pierTex = stoneTex.clone(); pierTex.needsUpdate = true; rep(pierTex, 0.5, 1.1);
        const pierMat = paint({ color: 0xffffff, map: pierTex }), PZ = TUBE + DEPTH / 2 + 0.2, PD = DEPTH + 0.3;   // the piece of wall it is let into, built round the press
        [-1.1, 1.1].forEach((x) => solid(new T.BoxGeometry(1.0, WH, PD), pierMat, x, WH / 2, PZ, shelf));
        solid(new T.BoxGeometry(1.2, WH - 2.05, PD), pierMat, 0, (WH + 2.05) / 2, PZ, shelf);
        solid(new T.BoxGeometry(1.2, 0.35, PD), pierMat, 0, 0.175, PZ, shelf);
        solid(new T.BoxGeometry(1.2, 1.7, 0.3), pierMat, 0, 1.2, TUBE + DEPTH + 0.2, shelf, true);
        // the press looks at Mirror V, not at the middle of the room: on its south side the wall comes forward past it, as the cheek of an alcove
        solid(new T.BoxGeometry(0.7, WH, 2.3), pierMat, -1.45, WH / 2, -0.35, shelf);
        
        solid(new T.BoxGeometry(1.2, 1.7, 0.06), paint({ color: 0x2a1a10 }), 0, 1.2, TUBE + DEPTH - 0.03, shelf, true);   // the back of the press
        [-0.56, 0.56].forEach((x) => solid(new T.BoxGeometry(0.08, 1.7, DEPTH), cedar, x, 1.2, TUBE + DEPTH / 2, shelf));
        [0.39, 2.01].forEach((y) => solid(new T.BoxGeometry(1.2, 0.08, DEPTH), cedar, 0, y, TUBE + DEPTH / 2, shelf));
        [0.8, 1.25, 1.7].forEach((y) => solid(new T.BoxGeometry(1.04, 0.03, DEPTH - 0.1), cedar, 0, y, TUBE + DEPTH / 2, shelf, true));
        // rolled charts on the shelves, and on the middle one the case
        const rollMat = paint({ color: 0xb8ab8a, emissive: 0x100c06 });
        [[-0.3, 0.86], [-0.14, 0.86], [0.26, 0.86], [-0.34, 1.76], [0.1, 1.76], [0.3, 1.76]].forEach(([x, y]) => { const r = solid(new T.CylinderGeometry(0.045, 0.045, 0.5, 10), rollMat, x, y, TUBE + DEPTH / 2, shelf, true); r.rotation.x = Math.PI / 2; });
        const chartCase = new T.Group(); chartCase.position.set(0.02, 1.35, TUBE + 0.34); chartCase.rotation.z = Math.PI / 2 - 0.12; shelf.add(chartCase);
        solid(new T.CylinderGeometry(0.075, 0.075, 0.66, 18), tin, 0, 0, 0, chartCase, true);
        [-0.33, 0.33].forEach((y) => solid(new T.CylinderGeometry(0.082, 0.082, 0.07, 18), brass, 0, y, 0, chartCase, true));
        solid(new T.BoxGeometry(0.03, 0.5, 0.012), paint({ color: 0x3a2416 }), 0, 0, 0.078, chartCase, true);   // its strap
        solid(new T.CylinderGeometry(0.0765, 0.0765, 0.3, 18, 1, true, 2.4, 1.5), new T.MeshBasicMaterial({ color: 0x120e0c }), 0, -0.1, 0, chartCase, true);   // the scorch along one side
        const caseGlow = glow(0xffe6b0, 0); caseGlow.scale.set(0.9, 0.7, 1); caseGlow.position.set(0, 1.35, TUBE + 0.2); shelf.add(caseGlow);
        const caseLight = new T.PointLight(0xffd9a0, 0, 4, 1.6); caseLight.position.set(0, 1.5, -0.5); shelf.add(caseLight);
        const hinge = new T.Group(); hinge.position.set(-0.52, 0, TUBE); shelf.add(hinge);   // hung on the side of the south wall, so it opens away from the room
        solid(new T.BoxGeometry(1.04, 1.46, 0.07), cedar, 0.52, 1.2, -0.035, hinge);
        [0.68, 1.2, 1.72].forEach((y) => solid(new T.BoxGeometry(1.04, 0.07, 0.085), iron, 0.52, y, -0.035, hinge, true));
        solid(new T.CylinderGeometry(0.2, 0.2, 0.03, 24), brass, 0.52, HM, -0.08, hinge, true).rotation.x = Math.PI / 2;   // the lock plate
        const tube = solid(new T.CylinderGeometry(0.085, 0.1, TUBE - 0.06, 20), brass, 0.52, HM, -TUBE / 2 - 0.04, hinge); tube.rotation.x = Math.PI / 2;
        solid(new T.TorusGeometry(0.095, 0.018, 8, 24), brass, 0.52, HM, -TUBE, hinge, true);
        const lens = new T.Mesh(new T.CircleGeometry(0.08, 24), new T.MeshBasicMaterial({ color: 0x4a6490, toneMapped: false }));
        lens.position.set(0.52, HM, -TUBE - 0.004); lens.rotation.y = Math.PI; hinge.add(lens);
        const lensGlow = glow(0xfff0c8, 0); lensGlow.scale.set(0.9, 0.9, 1); lensGlow.position.set(0.52, HM, -TUBE - 0.03); hinge.add(lensGlow);
        // on the edge of the press, at the height of a hand: a thumbprint in lapis lazuli
        const lapis = new T.Mesh(new T.CircleGeometry(0.028, 12), new T.MeshBasicMaterial({ color: 0x2a4ad8, toneMapped: false }));
        lapis.position.set(0.56, 1.42, TUBE - 0.003); lapis.rotation.y = Math.PI; lapis.scale.set(1, 1.3, 1); shelf.add(lapis);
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

        // ---- Hermes by the door with his lantern, ashamed of his own floor; Aurelia by the shelf she shut ----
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

        let fx = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HMn, {
              look: { bloom: 0.95, threshold: 0.72, knee: 0.22, vignette: 0.5, grain: 0.04, ca: 0.08, sat: 1.0, contrast: 1.05, gain: [0.97, 1.0, 1.06], shade: 0.32, shadeColor: [0.26, 0.32, 0.56] },
              sandColor: 0x8a8e9c, printsOn: false, scale: 1, wind: [0.02, 0, 0.01], ambient: null, sparkColor: 0xd4e6ff, stepDust: false
            });
          }
        } catch (e) { fx = null; }

        return { T, renderer, scene, camera, lowPower, fx, sectors, dome, domeIn, domeOut, cap, lugs, slitMark, outside, sky, starSets, polaris, stands, braziers, shelf, hinge, lens, lensGlow, lapis, chartCase, caseGlow, caseLight,
          legs, lay, thread, deadStar, motes, motePos, moteGeo, moteMat, beamLight, firstLight, lampG, lampFlame, lampLight, stairGlow, stairLight, hermes: HMn && HMn.hermes, H: HMn, aurelia, hermesLight,
          nutAt, shelfPoint, white: new T.Color(0xffffff), warm: new T.Color(0xfff2d0), pin: null, smokeAcc: 0, breathT: 0, doorOpen: 0, threadK: 0, beamK: 0, lampK: 0,
          cam: { p: null, l: null, yaw: 0, pitch: 48, tYaw: 0, tPitch: 48, dist: 1, tDist: 1, fov: 45 } };
      }

      // ---- The camera: inside, looking up at the dome, while she turns it; the whole room from the south once the light is in ----
      function cameraPhase() {
        if (view.winT >= 0 && view.winT < 7) return 'shelf';
        return slitDone() && view.homeT > 2.2 ? 'room' : 'dome';
      }
      function shotFor(ph) {
        const c = W.cam, asp = W.camera.aspect || 1.6;
        if (ph === 'dome') {
          // from the south side of the room, at a man's height: the north wall low in the frame, the dome and its slit above.
          // The eye turns a little toward the slit, but never while her hand is on the dome: the brass must stay under her hand
          if (!(view.grab && view.grab.kind === 'dome')) view.domeYaw = clamp(slit * 0.5, -30, 30);
          const yaw = view.domeYaw * RAD, pit = (asp < 1 ? 30 : 26) * RAD, eye = [0, 1.55, R - 1.3];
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
            if (ph === 'room' && view.phase === 'dome' && view.fresh) { view.fresh = false; subtitle('Aurelia: “Cedar. Under the smoke, the shelf still smells of cedar.”', 5.5, 'act'); }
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
          const k = 1 - Math.exp(-dt * (view.grab && view.grab.kind === 'orbit' ? 14 : 2.4));
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
          c.fov += (fov - c.fov) * k;
        }
        if (Math.abs(cam.fov - c.fov) > 0.01) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
      }
      function openingShots() {
        return [
          { out: true, from: { p: [-30, -6.5, 34], l: [0, 4.5, 0] }, to: { p: [-21, -3.5, 27], l: [0, 5, 0] }, dur: 6.5, kicker: 'STATION 29', title: 'THE COLD DOME', line: 'We came over the pass at dusk. My dome is dark. Only one lamp burns, high on the terrace, and it is not mine.' },
          { out: true, from: { p: [-13.5, 1.5, 2.6], l: [-R, 1.2, 0.5] }, to: { p: [-10.6, 1.6, 1.3], l: [-R, 1.2, 0.5] }, dur: 5, line: 'The door stood open. The snow had walked in before us.' },
          { from: { p: [-5.6, 1.7, 1.2], l: [2.5, 1.0, -0.6] }, to: { p: [-4.4, 1.9, 2.6], l: [3.5, 0.9, -1.6] }, dur: 7, line: 'The Ashes have turned every mirror to the wall, broken the glass of one, and left their braziers smoking on my floor.' }
        ];
      }
      function endingShots() {
        const s = [wx(D.shelf[0]), wz(D.shelf[1])], n = [SHELF_N[0], -SHELF_N[1]], g = dirOf(78), gp = [g[0] * R, -g[1] * R];
        return [
          { from: { p: [s[0] + n[0] * 5.6 - n[1] * 2.2, 2.0, s[1] + n[1] * 5.6 + n[0] * 2.2], l: [s[0] - n[0] * 0.6, 1.25, s[1] - n[1] * 0.6] }, to: { p: [s[0] + n[0] * 2.7 - n[1] * 0.9, 1.6, s[1] + n[1] * 2.7 + n[0] * 0.9], l: [s[0] - n[0] * 0.8, 1.32, s[1] - n[1] * 0.8] }, dur: 7, line: 'The lock ticks twice. The shelf Aurelia shut in 1971 swings open, and there it stands, dry as the day she left it: the chart case.' },
          { from: { p: [gp[0] - g[0] * 5.2 + 1.2, 1.5, gp[1] + g[1] * 5.2 + 1.0], l: [gp[0], 1.5, gp[1]] }, to: { p: [gp[0] - g[0] * 3.2 + 0.5, 1.6, gp[1] + g[1] * 3.2 + 0.4], l: [gp[0], 1.7, gp[1]] }, dur: 6, line: 'Up the terrace stair the lamp still burns. Someone is waiting there, and has not moved.' }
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
            if (b != null) { g = { kind: 'dome', off: angDiff(slit, b), want: slit }; slitMode = 'held'; slitHold = 0; if (!towerSound('dome_turn_loop', { volume: 0.3 })) cue('groan'); }
          } else if (!isDone() && !winning) {
            const name = mirrorUnder(e.clientX, e.clientY);
            if (name) { g = { kind: 'mirror', name, off: null, turned: 0, last: aim[name], rest: null }; select(name, true); }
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
          if (g.off == null) { g.off = angDiff(aim[g.name], b); return; }
          const want = norm360(b + g.off);
          // how far her hand is from the axis on the screen decides how fine her turn is, and how wide the catch must be
          const c = stagePoint(wx(M[g.name][0]), HM, wz(M[g.name][1])), far = Math.hypot(g.cx - c[2].left - c[0], g.cy - c[2].top - c[1]);
          g.rest = leadMirror(g.name, want, clamp(Math.atan2(7, Math.max(8, far)) / RAD, DETENT, 6));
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
          b.addEventListener('click', () => { select(name); });
          b.addEventListener('focus', () => { if (slitDone() && !isDone()) select(name, true); });
          box.appendChild(b);
          return { name, node: b, i };
        });
        const mk = (cls, html) => { const s = document.createElement('span'); s.className = cls; s.innerHTML = html; s.setAttribute('aria-hidden', 'true'); box.appendChild(s); return s; };
        const north = mk('cd-north', 'N');
        const glass = mk('cd-glass', '<svg viewBox="0 0 44 44"><circle class="cd-ring-bg" cx="22" cy="22" r="18"/><circle class="cd-ring" cx="22" cy="22" r="18" pathLength="1"/></svg><b>The burning-glass</b>');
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
      function placeHud(now, dt, rm) {
        if (!marks || !W) return;
        const busy = (cine && cine.active) || (el.howto && !el.howto.hidden) || (reward && reward.isOpen());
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
        });
        put(marks.north, stagePoint(0, WH + 0.3, -R), 'translate(-50%,-100%)');
        const sp = W.shelfPoint(0, HM, 0), gp = stagePoint(sp.x, sp.y, sp.z);
        put(marks.glass, gp);
        marks.glass.classList.toggle('is-edge', gp[0] > gp[2].width - 96);   // near the right edge its name is written to the left of it
        marks.ring.style.strokeDashoffset = String(1 - clamp(heat, 0, 1));
        marks.glass.classList.toggle('is-hot', heat > 0.02 && !isDone());
        marks.glass.classList.toggle('is-done', isDone());
        marks.finds.forEach((f) => {
          const p = f.id === 'walnut' ? stagePoint(W.nutAt[0], 0.06, W.nutAt[1]) : (() => { const q = W.shelfPoint(0.56, 1.42, 0.4); return stagePoint(q.x, q.y, q.z); })();
          put(f.node, p);
        });
        // the ghost hand: until she has done it herself, it shows the motion once on the scene (three times at most in a visit)
        let onG = false;
        const idle = !view.grab && now - view.openT > 3600 && !isDone() && !winning;
        const domeTurn = !slitDone() && get(DOME_KEY) !== 'true' && slitMode === 'rest';
        const mirrorTurn = slitDone() && room && get(GESTURE_KEY) !== 'true' && view.homeT > 4;
        if (idle && (domeTurn || mirrorTurn) && view.ghostRuns < 3) {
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
        const I = W.stands[0].g.position, tk = W.threadK, reach = lit && !rm ? ease(clamp(view.threadT / 1.1, 0, 1)) : 1;
        const top = 16, a = [I.x + STAR[0] * top, HM + STAR[1] * top, I.z + STAR[2] * top], b = [a[0] - STAR[0] * top * reach, a[1] - STAR[1] * top * reach, a[2] - STAR[2] * top * reach];
        W.lay(W.thread.core, a[0], a[1], a[2], b[0], b[1], b[2], 0.011);
        W.lay(W.thread.sleeve, a[0], a[1], a[2], b[0], b[1], b[2], 0.04);
        W.thread.core.material.opacity = tk; W.thread.sleeve.material.opacity = 0.2 * tk;
        W.thread.core.visible = W.thread.sleeve.visible = tk > 0.01;
        W.firstLight.intensity = 1.1 * tk * (reach >= 1 ? 1 : 0);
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
          W.lay(leg.sleeve, ax, HM, az, bx, HM, bz, 0.036 + 0.02 * W.lampK);
          W.lay(leg.haze, ax, HM, az, bx, HM, bz, 0.1 + 0.05 * W.lampK);
          leg.core.material.opacity = W.beamK * shimmer * (0.8 * fade + 0.2);
          leg.sleeve.material.opacity = W.beamK * (0.22 + 0.2 * W.lampK) * fade;
          leg.haze.material.opacity = W.beamK * (0.035 + 0.06 * W.lampK) * fade;
          total += Math.hypot(bx - ax, bz - az);
          // where it lands
          const h = s.hit, e = leg.end;
          e.position.set(bx, HM, bz);
          const big = h.type === 'wall' ? 1.2 : h.type === 'block' ? (/brazier/.test(h.name) ? 1.8 : 1.0) : h.type === 'tube' ? 0.8 : h.type === 'glass' ? (isDone() ? 0.3 : 0.5 + 0.7 * heat) : 0.8;
          e.scale.set(big, big, 1);
          e.material.color.setHex(h.type === 'glass' ? 0xfff0c8 : h.type === 'tube' ? 0xffd9a0 : 0xd4e6ff);
          e.material.opacity = W.beamK * (h.type === 'stand' ? 0.25 : h.type === 'block' && /brazier/.test(h.name) ? 0.42 : 0.6) * (rm ? 1 : 0.9 + 0.1 * Math.sin(t * 13 + i));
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
        followHand();
        stepDome(dt);
        stepMirrors(dt);
        L = trace(face);
        const held = !!(view.grab && view.grab.kind === 'mirror');
        if (view.judgeT > 0) view.judgeT -= dt;
        let still = !held && view.judgeT <= 0;
        if (still) for (let i = 0; i < NAMES.length; i++) if (Math.abs(angDiff(aim[NAMES[i]], face[NAMES[i]])) > 0.05) { still = false; break; }
        judgeLight(still);
        stepHeat(dt);
        if (slitDone()) view.homeT += dt;
        if (view.winT >= 0) view.winT += dt;
        statusLine();
        if (el.chain && slitDone() && !isDone()) { const c = chainText(); if (el.chain.textContent !== c) { el.chain.textContent = c; paintPicks(); } }
      }
      function drawFrame(now, dt) {
        stepGame(dt);
        if (!W) return;
        const t = now / 1000, rm = reduced(), done = isDone(), lightOn = slitDone();

        // the dome on its ring, and the sky that goes by in its slit
        W.dome.rotation.y = -slit * RAD;
        const near = clamp(1 - Math.abs(slit) / 9, 0, 1);
        W.polaris.material.opacity = 0.75 + 0.25 * near; W.polaris.scale.setScalar(11 + 5 * near + (rm ? 0 : 0.8 * Math.sin(t * 3.1)));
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
          s.halo.material.opacity = 0.42 * s.litK + 0.5 * fl;
          s.halo.scale.setScalar(1.9 + 1.2 * fl);
          s.glass.material.color.setHex(s.name === D.cracked ? 0x8a94aa : 0x9fb0cc).lerp(W.white, 0.75 * s.litK);
          const mine = view.grab && view.grab.kind === 'mirror' && view.grab.name === s.name;
          const want = !lightOn || done ? 0 : mine ? 0.95 : view.hover === s.name ? 0.7 : sel === s.name ? 0.42 : 0.12;
          s.k += (want - s.k) * Math.min(1, dt * 9);
          s.hold.material.opacity = s.k + (view.caught[s.name] && mine ? 0.15 : 0);
          s.hold.scale.setScalar(1 + 0.08 * fl);
        });

        drawBeam(dt, t, rm);

        // the burning-glass, the lock, the door of the shelf
        W.lens.material.color.setHex(0x4a6490).lerp(W.warm, clamp(heat, 0, 1));
        W.lensGlow.material.opacity = done ? 0.25 : heat * (rm ? 0.9 : 0.75 + 0.25 * Math.sin(t * 16));
        W.lensGlow.scale.setScalar(0.6 + 1.1 * heat);
        const open = done ? (view.winT < 0 || rm ? 1 : ease(clamp((view.winT - 0.7) / 1.8, 0, 1))) : 0;
        W.doorOpen = open;
        W.hinge.rotation.y = open * 1.9;
        W.caseGlow.material.opacity = 0.3 * open * (rm ? 1 : 0.85 + 0.15 * Math.sin(t * 2.1));
        W.caseLight.intensity = 0.9 * open;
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
        subtitle('The burning-glass glows white. Inside the door, a lock ticks twice.', 3.2, 'act');
        view.endTimers.forEach(clearTimeout);
        view.endTimers = [];
        if (!reduced() && W && cine) {
          view.endTimers.push(setTimeout(() => {
            if (modal.style.display === 'none' || !isDone()) return;
            cine.start(endingShots(), () => { view.winT = 99; if (W) W.cam.p = null; showReward(); }, { fade: true });
          }, 2400));
        }
      }

      // ---- Open / close ----
      const watch = () => (window.EclipsePeakWatch && window.EclipsePeakWatch.remaining ? window.EclipsePeakWatch.remaining(NODE) : 0);
      const sealFace = () => (window.EclipseSheetSeals && window.EclipseSheetSeals.missing ? window.EclipseSheetSeals.missing(NODE) : '');
      // the climb up the Chasm Pass (Field Wire 69–70): Hermes sets out when she answers him, and arrives three hours later
      const notSetOut = () => !!(window.EclipsePeakWatch && window.EclipsePeakWatch.notSetOut && window.EclipsePeakWatch.notSetOut());
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get('order_mirror_stage_completed') === 'true' && !notSetOut() && !watch() && !sealFace();
      }
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const count = $('colddome3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of 4';
        const dots = $('colddome3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-colddome-howto-next'); if (next) next.textContent = howtoPage === 3 ? 'Begin' : 'Next →';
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
      const hb = $('btn-colddome-howto-back'), hn = $('btn-colddome-howto-next'), hs = $('btn-colddome-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= 3) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      // the keys of the room: the arrows push the dome, then turn the chosen mirror; 1 to 7 choose one; P looks from above
      function keys(e) {
        if ((cine && cine.active) || (el.howto && !el.howto.hidden) || e.altKey || e.ctrlKey || e.metaKey) return;
        const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
        if (dir) {
          e.preventDefault();
          if (!slitDone()) pushDome(dir); else turnBy(sel, dir * (e.shiftKey ? 0.5 : 2));
          return;
        }
        if (!slitDone()) return;
        if (/^[1-7]$/.test(e.key)) { e.preventDefault(); select(NAMES[Number(e.key) - 1]); }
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
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        askArt();
        loadState();
        if (!W && el.stage3d) W = buildWorld();
        if (W) { bindPointer(); buildHud(); }
        view.grab = null; view.hover = null; view.caught = {}; view.flash = {}; view.judgeT = 0;
        Object.assign(view, { threadT: slitDone() ? 9 : 0, homeT: slitDone() ? 9 : 0, winT: -1, phase: '', openT: performance.now(), ghostT: -1, ghostRuns: 0, outside: false });
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        planView = false; justWon = false;
        L = trace(face); lastSig = L.sig; lastLit = L.order.join('>');
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => { view.outside = !!sh.out; if (sh.line) subtitle(sh.line, sh.dur - 0.4); if (i === 0 && sh.out) cue('whoosh', { dur: 2.2 }); }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__colddomeFit) { el.stage.__colddomeFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        if (W) { Object.assign(W.cam, { p: null, yaw: 0, pitch: homePitch(), tYaw: 0, tPitch: homePitch(), dist: 1, tDist: 1 }); W.threadK = slitDone() ? 1 : 0; W.beamK = 0; }
        if (el.fade) el.fade.classList.remove('is-on');
        domeFeedback('', ''); lightFeedback('', '');
        if (isDone()) { applyVictory(); say('We are keeping the watch by the east brazier, Silvia, with the case between us. Aurelia will not let it out of her hands. The lamp on the terrace stair has not moved.'); }
        else if (slitDone()) say('Polaris is still in the slit, Silvia, and her thread is still on Mirror I. Carry it across the room, from glass to glass, to the burning-glass on the shelf. Smoke, stone and iron stop it. Turn them gently.');
        else say('Silvia. We came over the pass at dusk, and this is my house. Forgive the state of it. The Ashes have turned every mirror to the wall, broken the glass of one, and left their braziers smoking on my floor. But the slit still opens to the north, and Polaris has not moved in fifty-five years. Turn the dome for me. It is heavy, and it will not be hurried.');
        render();
        const amb = window.EclipseAmbience;
        setTimeout(() => { if (amb && amb.intensity) amb.intensity(isDone() ? 0.5 : 0.3); }, 700);
        const finishOpen = () => {
          view.outside = false;
          view.openT = performance.now();
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
        if (W && cine && !reduced() && !isDone() && !slitDone() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          cine.start(openingShots(), finishOpen);
        } else finishOpen();
      }
      function closeDomeModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        closePage();
        if (window.RelicUse && window.RelicUse.isOpen()) window.RelicUse.close();
        view.grab = null;
        if (!isDone()) saveFaces();
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearTimeout(rewardTimer);
        if (reward) reward.hide(true);
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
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
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        closeDomeModal();
      }, true);

      // ---- The card of the room on the map of the dome (the lead's map reads it) ----
      window.PEAK_CARDS = window.PEAK_CARDS || {};
      // title, sub (what the room is), state ('open' | 'won' | 'shut'), note (how it ended, or why it is shut); thumb, status and
      // rewards are there for the card the Hub draws with them
      window.PEAK_CARDS[NODE] = function () {
        const base = { title: 'The Cold Dome', thumb: './assets/thumbnails/cold_dome_preview.webp',
          sub: 'The dome is dark, the mirrors are turned to the wall, and the braziers of the Ashes still smoke. Turn the dome to the north and carry the light of one star to the chart shelf. Your page: “The Cold Dome”.' };
        if (isDone()) return Object.assign(base, { state: 'won', status: 'THE SHELF IS OPEN ✓',
          note: 'Polaris stood in the slit, and her thread crossed the room from glass to glass. The chart shelf is open: the case Aurelia carried out of the fire is in her hands again.',
          rewards: [{ icon: '🗞', label: 'The Chart Case', desc: 'Tin and brass, shut since 1971' }, { icon: '🪔', label: 'A lamp up the terrace stair', desc: 'Someone is waiting there' }] });
        const rewards = [{ icon: '📖', label: 'Journal page “The Cold Dome”', desc: 'The plan of the room' }, { icon: '🔭', label: 'The slit of the dome', desc: 'Push it round to the north' }, { icon: '✦', label: 'Seven mirrors', desc: 'Carry one thread of light to the shelf' }];
        if (canOpen()) return Object.assign(base, { state: 'open', note: '', rewards });
        const wait = window.EclipsePeakWatch && window.EclipsePeakWatch.opensIn ? window.EclipsePeakWatch.opensIn(NODE) : '';
        return Object.assign(base, { state: 'shut', rewards, note: get('order_mirror_stage_completed') !== 'true' ? 'The way to the northern tower opens once the mirror of Tower III is whole.' : notSetOut() ? 'Hermes and Aurelia are still at Tower III. Answer him on the Field Wire, and they set out up the Chasm Pass.' : watch() ? 'Hermes is climbing the Chasm Pass. He arrives ' + (wait ? 'in ' + wait : 'soon') + '.' : 'The door opens with the seal printed on the page “The Cold Dome”.' });
      };

      // ---- For the smoke tests and the probes ----
      const r2 = (v) => +(+v).toFixed(2);
      const screenOf = (x, y, z) => { if (!W) return null; W.camera.updateMatrixWorld(); const p = stagePoint(x, y, z); return [Math.round(p[2].left + p[0]), Math.round(p[2].top + p[1])]; };
      window.__colddome = {
        data: { mirrors: M, blocks: D.blocks, shelf: D.shelf, cracked: D.cracked, tube: D.tube, route: D.route.slice(), links: LINKS, seesShelf: SEES_SHELF.slice(), solution: SOLUTION, start: START_FACES, slitStart: SLIT_START, standR: STAND_R, glassR: GLASS_R, detent: DETENT, heatS: HEAT_S },
        state: () => ({ done: isDone(), slitDone: slitDone(), slit: r2(slit), slitVel: r2(slitVel), slitMode, faces: NAMES.reduce((o, k) => { o[k] = r2(face[k]); return o; }, {}), aims: NAMES.reduce((o, k) => { o[k] = r2(aim[k]); return o; }, {}),
          order: L ? L.order.slice() : [], end: L && L.end ? { type: L.end.type, name: L.end.name } : null, chain: chainText(), heat: r2(heat), sel, plan: planView, lamp: lampLit(), finds: finds(), stats: stats(),
          held: view.grab ? view.grab.kind : null, hand: view.ghostOn, phase: view.phase }),
        trace: (faces) => { const o = trace(Object.assign({}, face, faces || {})); return { order: o.order, end: o.end && { type: o.end.type, name: o.end.name }, segs: o.segs.length }; },
        detents: (name) => detentsFor(name).map((d) => ({ to: d.to, deg: r2(d.deg) })),
        setDome: (deg) => { if (slitDone()) return; slit = norm180(deg); slitVel = 0; slitMode = 'free'; slitTravel = 99; },
        pushDome, select, turnBy,
        setMirror: (name, deg) => { if (NAMES.indexOf(name) < 0) return; aim[name] = face[name] = norm360(deg); saveFaces(); view.judgeT = 0.1; },
        aimAt: (name, to) => { L = trace(face); const d = detentsFor(name).filter((x) => x.to === to)[0]; if (!d) return false; aim[name] = face[name] = d.deg; saveFaces(); view.judgeT = 0.1; L = trace(face); return true; },
        setPlan, find, askLamp, lightLamp,
        gfx: () => W,
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        world: () => {
          if (!W) return { gl: false };
          return { gl: true, phase: view.phase, post: !!(W.fx && W.fx.post), dome: r2(-W.dome.rotation.y / RAD), thread: r2(W.threadK), beam: r2(W.beamK),
            legs: W.legs.filter((l) => l.core.visible).length, lit: W.stands.filter((s) => s.litK > 0.5).map((s) => s.name), door: r2(W.doorOpen), lampK: r2(W.lampK), outside: view.outside,
            cam: [r2(W.cam.yaw), r2(W.cam.pitch)], sectors: W.sectors.filter((s) => s.g.visible).length };
        },
        screenOf,
        // where to put a hand: the glass of a mirror, a point `far` metres from its axis on the bearing `deg`, a point of the dome, the burning-glass, a find
        mirrorAt: (name) => { const s = W && W.stands[NAMES.indexOf(name)]; return s ? screenOf(s.g.position.x, HM, s.g.position.z) : null; },
        roundMirror: (name, deg, far) => { const s = W && W.stands[NAMES.indexOf(name)]; const d = dirOf(deg), f = far || 1.2; return s ? screenOf(s.g.position.x + d[0] * f, HM, s.g.position.z - d[1] * f) : null; },
        domePoint: (deg, alt) => { const a = (alt == null ? 34 : alt) * RAD, b = deg * RAD; return screenOf(Math.sin(b) * Math.cos(a) * R, WH + Math.sin(a) * R, -Math.cos(b) * Math.cos(a) * R); },
        domeUnder: (cx, cy) => (W ? domeAt(cx, cy) : null), mirrorUnder: (cx, cy) => mirrorUnder(cx, cy),
        glassAt: () => { if (!W) return null; const p = W.shelfPoint(0, HM, 0); return screenOf(p.x, p.y, p.z); },
        gestureSeen: () => get(GESTURE_KEY) === 'true',
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        settle: () => { NAMES.forEach((k) => { face[k] = aim[k]; }); view.judgeT = 0; if (W) { W.cam.p = null; W.cam.yaw = W.cam.tYaw; W.cam.pitch = W.cam.tPitch; } if (slitDone()) { view.homeT = 9; view.threadT = 9; if (W) { W.threadK = 1; W.beamK = 1; } } },
        shots: () => ({ opening: openingShots(), ending: endingShots() }),
        pinShot: (which, i, k) => { const sh = (which === 'ending' ? endingShots() : openingShots())[i]; if (!W || !sh) return false; view.outside = !!sh.out; const e = k == null ? 0.5 : k; const mix = (a, b) => a.map((v, n) => v + (b[n] - v) * e); const p = mix(sh.from.p, sh.to.p), l = mix(sh.from.l, sh.to.l); W.pin = { p, l }; return true; },
        unpin: () => { if (W) { W.pin = null; W.cam.p = null; } view.outside = false; }
      };
    })();
