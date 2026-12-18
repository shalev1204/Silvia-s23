    // The watches of Tower I (the return). After each room of the Alpine Observatory, the next one stays shut for a
    // few hours: Hermes and Aurelia keep watch in the cold before they go on. HOURS[node] is that wait, counted from
    // the moment this device first saw the room before it won (order_peak_won_at_<node of the room won>).
    // While a room waits, its card and the map show "The watch ends in …"; Carles can end it at once
    // (order_peak_watch_skipped_<node>). Loaded before hub-core.js, which asks it when it draws a card.
    window.EclipsePeakWatch = (function () {
      'use strict';
      var HOURS = { 50: 0, 51: 0, 52: 0 };   // the Operator, 17-12-2026: no wait between the games left (one hour from 14-12-2026, before 2, 3, 2)
      // Station 29 waits instead for the climb up the Chasm Pass (Field Wire 69–70): one hour (three until 14-12-2026) from the moment Silvia
      // answers Hermes at the foot of Tower III (hub-core.js makeMarch, keys order_peaks_march_*)
      var CLIMB_HOURS = 0;   // the Operator, 17-12-2026: the climb takes no time (one hour from 14-12-2026, before 3)

      function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
      function rooms() { return window.TowerDome ? window.TowerDome.rooms : []; }

      // The hour a room was won: kept the first time anything asks after its flag is set
      function wonAt(room) {
        if (get(room.flag) !== 'true') return 0;
        var k = 'order_peak_won_at_' + room.node, at = parseInt(get(k) || '0', 10);
        if (!at) { at = Date.now(); set(k, String(at)); }
        return at;
      }

      // The climb to the dome: -1 while Hermes has not set out (the wire waits for her answer), else ms until he arrives
      function climb() {
        if (get('order_cold_dome_completed') === 'true' || get('order_peaks_march_bypassed') === 'true') return 0;
        var t = parseInt(get('order_peaks_march_start') || '0', 10);
        if (!t) return -1;
        return Math.max(0, t + api.CLIMB_HOURS * 3600 * 1000 - Date.now());
      }
      function notSetOut() { return get('order_mirror_stage_completed') === 'true' && climb() < 0; }

      // Milliseconds until the room at `node` opens (0: open, or the room before it is not won yet)
      function remaining(node) {
        if (node === 49) return get('order_mirror_stage_completed') === 'true' ? Math.max(0, climb()) : 0;
        var hours = HOURS[node], list = rooms(), i;
        list.forEach(wonAt);
        if (!hours || get('order_peak_watch_skipped_' + node) === 'true') return 0;
        for (i = 1; i < list.length; i++) if (list[i].node === node) break;
        if (i >= list.length || get(list[i - 1].flag) !== 'true' || get(list[i].flag) === 'true') return 0;
        return Math.max(0, wonAt(list[i - 1]) + hours * 3600 * 1000 - Date.now());
      }
      // "1 h 20 min" ('' when open)
      function opensIn(node) {
        var ms = remaining(node);
        if (!ms) return '';
        var min = Math.ceil(ms / 60000), h = Math.floor(min / 60);
        return (h ? h + ' h ' : '') + String(min % 60).padStart(h ? 2 : 1, '0') + ' min';
      }
      function skip(node) { set('order_peak_watch_skipped_' + node, 'true'); }

      // (the object is read live: a test can set api.CLIMB_HOURS or api.HOURS[node] to put a wait back)
      var api = { HOURS: HOURS, CLIMB_HOURS: CLIMB_HOURS, remaining: remaining, opensIn: opensIn, skip: skip, notSetOut: notSetOut };
      return api;
    })();
