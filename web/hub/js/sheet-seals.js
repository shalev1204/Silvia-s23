    // The seals of the Stage Path sheets (docs/IDEAS_BACKLOG.md #14). Each game face of Sheets 20 to 26 carries an
    // engraved seal with a QR code (scripts/journal/sheet_seal.py). The QR opens the Hub with ?seal=CODE and that
    // turns the key of its room: until Silvia scans the seal of the sheet in her hands, the room's door stays shut.
    // SEALS[node] is the hash of the room's code, pasted when the room is built and its sheet printed; until then
    // it is null and the room needs no seal. A seal can be scanned early: the key is kept (order_sheet_seal_<node>)
    // and the door opens when its turn comes. Carles can open it at once, like a pause (hub/js/stage-pause.js).
    // Loaded before hub-core.js, which asks it when it draws a card.
    window.EclipseSheetSeals = (function () {
      'use strict';
      // 49: the seal printed on “The Cold Dome”, the first room of Tower I (journal/tower_seals.json)
      var SEALS = { 41: null, 42: null, 43: null, 44: null, 45: '77d1d1fa', 46: null, 47: null, 48: null, 49: '99a901a7' };   // 41 opens The Rooftop Pursuit directly; 45: Shadow Theatre; 49: Cold Dome
      // `after`: the seal is still the key of its room's door until that room is won; from then on it opens the bonus game
      var BONUS_SEALS = {
        '9682e2b4': { id: 's21_pursuit', node: 41, title: 'The Rooftop Pursuit', api: 'EclipseS21Pursuit', script: './hub/js/stations/s21-rooftop-pursuit.js' },
        '77d1d1fa': { id: 's25_chase', node: 45, title: 'The Backstage Chase', api: 'EclipseS25Chase', script: './hub/js/stations/s25-backstage-chase.js', after: 'order_shadow_theatre_completed' },
        '99a901a7': { id: 's29_descent', node: 49, title: 'The Frozen Descent', api: 'EclipseS29Descent', script: './hub/js/stations/s29-frozen-descent.js', after: 'order_cold_dome_completed' }
      };
      var BONUS_PENDING_KEY = 'eclipse_pending_bonus_seal';
      var FACE = { 41: '20A', 42: '20B', 43: '21B', 44: '22A', 45: '23A', 46: '24A', 47: '25A', 48: '26A', 49: '27A' };
      // The printed title of each face: the player never sees sheet numbers, only titles
      var TITLE = { 41: 'The Camera Obscura', 42: 'The Whispering Gallery', 43: 'The Automaton Orchestra', 44: 'The Fly Tower', 45: 'The Shadow Theatre',
        46: 'The Hall of Mirrors', 47: 'The Kaleidoscope Lantern', 48: 'The Stage of the Mirror Speaker', 49: 'The Cold Dome' };
      function page(node) { return TITLE[node] ? 'the page “' + TITLE[node] + '”' : 'its page in your journal'; }

      function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      // Tower I (hub/../assets/js/tower-dome.js): its rooms follow the last room of Tower III, whose flag opens the chapter
      var TOWER_I = [{ node: 49, room: 'The Cold Dome', flag: 'order_cold_dome_completed' }];
      function towerRooms() {
        var list = window.TowerDome && window.TowerDome.rooms ? window.TowerDome.rooms : TOWER_I;
        return [{ node: 48, flag: 'order_mirror_stage_completed' }].concat(list);
      }
      function inTower(node) { return towerRooms().some(function (r) { return r.node === node; }) && node !== 48; }
      function rooms(node) { return node && inTower(node) ? towerRooms() : (window.StageMirror ? window.StageMirror.stations : []); }
      // 32-bit FNV-1a, as sheet_seal.py: the Hub keeps only the hash of each code
      function hash(text) {
        var h = 0x811c9dc5;
        for (var i = 0; i < text.length; i++) {
          h ^= text.charCodeAt(i);
          h = Math.imul(h, 0x01000193) >>> 0;
        }
        return ('0000000' + h.toString(16)).slice(-8);
      }
      function has(node) { return get('order_sheet_seal_' + node) === 'true'; }
      function turn(node) { try { localStorage.setItem('order_sheet_seal_' + node, 'true'); } catch (e) {} }

      // The face whose seal the room at `node` is waiting for ('' when it needs none, has it, or it is not its turn)
      function missing(node) {
        if (!SEALS[node] || has(node)) return '';
        var list = rooms(node), i;
        for (i = 1; i < list.length; i++) if (list[i].node === node) break;
        if (i >= list.length || get(list[i - 1].flag) !== 'true' || get(list[i].flag) === 'true') return '';
        return FACE[node];
      }

      // A scanned code: the node whose key it turns, or null
      function accept(code) {
        var c = String(code || '').toUpperCase().replace(/[^A-Z]/g, ''), h = hash(c), node = null;
        if (!c) return null;
        Object.keys(SEALS).forEach(function (n) { if (SEALS[n] && SEALS[n] === h) node = parseInt(n, 10); });
        if (node) turn(node);
        return node;
      }

      function norm(code) { return String(code || '').toUpperCase().replace(/[^A-Z]/g, ''); }
      // a code that can open a bonus game (whether or not its room is won yet)
      function bonusOf(code) { var c = norm(code); return c ? (BONUS_SEALS[hash(c)] || null) : null; }
      // a code that opens its bonus game now: its room, if it has one to wait for, is won
      function isBonus(code) { var b = bonusOf(code); return b && (!b.after || get(b.after) === 'true') ? b : null; }
      function loadBonus(bonus, cb) {
        if (bonus.api && window[bonus.api]) { cb(); return; }
        var sc = document.createElement('script');
        sc.src = bonus.script;
        sc.onload = function () { cb(); };
        (document.body || document.head).appendChild(sc);
      }

      // Preserve a scanned bonus QR code immediately before cloud-save recovery can trigger a reload
      (function stashPendingBonus() {
        try {
          var p = new URLSearchParams(window.location.search);
          var raw = p.get('seal');
          if (raw && bonusOf(raw)) sessionStorage.setItem(BONUS_PENDING_KEY, norm(raw));
        } catch (e) {}
      })();

      // Opening the Hub from a seal: turn the key, take the code out of the address, and go to the room
      function fromAddress() {
        var params, code = null, pendingBonus = null;
        try {
          params = new URLSearchParams(window.location.search);
          code = params.get('seal');
          pendingBonus = sessionStorage.getItem(BONUS_PENDING_KEY);
        } catch (e) {}
        var restoring = !!(window.EclipseCloud && window.EclipseCloud.state && window.EclipseCloud.state.restoring);
        // a recovered save may be the one where the room is won: wait for the post-recovery reload (BONUS_PENDING_KEY keeps the code)
        if (restoring && ((code !== null && bonusOf(code)) || (pendingBonus && bonusOf(pendingBonus)))) return;
        var bonus = (code !== null && isBonus(code)) || (pendingBonus && isBonus(pendingBonus));
        if (!bonus && code === null && pendingBonus && bonusOf(pendingBonus)) code = pendingBonus;   // its room is not won: it turns the door's key
        if (!bonus) { try { sessionStorage.removeItem(BONUS_PENDING_KEY); } catch (e) {} }
        if (bonus) {
          if (code !== null && params) {
            params.delete('seal');
            try {
              var q0 = params.toString();
              window.history.replaceState(null, '', window.location.pathname + (q0 ? '?' + q0 : '') + window.location.hash);
            } catch (e) {}
          }
          loadBonus(bonus, function () {
            if (bonus.api && window[bonus.api]) window[bonus.api].open({ fromQR: true });
          });
          return;
        }
        if (code === null) return;
        params.delete('seal');
        try {
          var q = params.toString();
          window.history.replaceState(null, '', window.location.pathname + (q ? '?' + q : '') + window.location.hash);
        } catch (e) {}
        var node = accept(code);
        var toast = function (msg) { if (typeof window.showDesertToast === 'function') window.showDesertToast(msg); };
        if (!node) { toast('✦ This seal belongs to no door of the towers ✦'); return; }
        var tower = inTower(node), where = tower ? 'a room of Tower I' : 'a room of Tower III';
        var st = rooms(node).filter(function (s) { return s.node === node; })[0];
        toast('✦ The seal of ' + page(node) + ' turns in its lock: ' + (st && st.room ? st.room : where) + ' ✦');
        if (tower) {
          // Tower I has its own map (the dome); it is shown only once the mirror of Tower III is whole
          if (get('order_mirror_stage_completed') !== 'true') return;
          if (typeof window.switchMapPath === 'function') { try { window.switchMapPath('peaks', false); } catch (e) {} }
          // its card, as on the Stage Path: the toast has spoken, the door is hers to open
          if (typeof window.selectMapNode === 'function') window.selectMapNode(node, true);
          return;
        }
        if (typeof window.switchMapPath === 'function' && get('order_oracle_horizon_completed') === 'true') window.switchMapPath('stage', false);
        if (typeof window.selectMapNode === 'function') window.selectMapNode(node, true);
      }
      window.addEventListener('load', fromAddress);

      return { SEALS: SEALS, hash: hash, missing: missing, accept: accept, isBonus: isBonus, skip: turn, page: page, face: function (node) { return FACE[node] || ''; } };
    })();
