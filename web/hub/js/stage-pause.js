    // Pauses on the Stage Path (docs/IDEAS_BACKLOG.md #3). After each fragment of the mirror, the next room of
    // Tower III stays shut for a number of hours of its own, so the rooms cannot be played back to back.
    // HOURS[node] is that wait, counted from the moment the previous room was solved (Hermes's notebook,
    // order_journal, hub/js/field-journal.js). Each room gets its hours when it is built, from its own story;
    // until then it is null, and a null wait (or a room solved before the notebook existed) means no wait.
    // While a room waits, its card and the Field Wire show "Opens in …"; Carles can open it at once
    // (order_stage_pause_skipped_<node>). Loaded before hub-core.js, which asks it when it draws a card.
    window.EclipseStagePause = (function () {
      'use strict';
      var HOURS = { 41: 0, 42: 0, 43: 0, 44: 0, 45: 0, 46: 0, 47: 0, 48: 0 };   // the Operator, 17-12-2026: no wait between the games left, so she can play them back to back (one hour from 14-12-2026)
      // before: { 41: 3, 42: 6, 43: 3, 44: 0, 45: 5, 46: 4, 47: 6, 48: 8 };   // 43–48: the Operator's choice of 22 Nov 2026 (D-21); 44 (S24) opens at once after S23 (the Operator, 11-12-2026)
      // A fixed opening time replaces the hours of a room (the Operator, 13-12-2026: S26 opens on 13 Dec 2026 at 22:00 in Madrid, 21:00 UTC)
      var OPEN_AT = { 46: Date.UTC(2026, 11, 13, 21, 0) };

      // Rooms held back by the Operator while they are rebuilt longer and harder (S21 held 6-12 and released 7-12-2026; S22 released 7-12-2026; S23–S28 from 7-12-2026, one by
      // one, S23–S27 released together 7-12-2026, S28 and with it Tower I released 8-12-2026). For Silvia the door stays shut "for
      // a little while" after its own pause; Carles is never held, and automation only with window.__eclipseHoldOn. A room leaves
      // this list only with the Operator's OK.
      var HELD = {};
      function held(node) {
        if (!HELD[node] || get('order_stage_pause_skipped_' + node) === 'true') return false;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return false;
        if (navigator.webdriver && !window.__eclipseHoldOn) return false;
        var list = rooms(), i;
        for (i = 1; i < list.length; i++) if (list[i].node === node) return get(list[i - 1].flag) === 'true' && get(list[i].flag) !== 'true';
        return false;
      }

      function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function rooms() { return window.StageMirror ? window.StageMirror.stations : []; }

      // When the room before `node` was solved, from the notebook page of the game with that room's flag
      function solvedAt(flag) {
        var games = window.TesterDesert ? window.TesterDesert.games : [], journal = null, id = null;
        games.forEach(function (g) { if (g.flag === flag) id = g.id; });
        try { journal = JSON.parse(get('order_journal') || 'null'); } catch (e) { journal = null; }
        return id && journal && journal[id] && journal[id].at ? journal[id].at : 0;
      }

      // Milliseconds until the room at `node` opens (0: open, or not waiting for its fragment yet)
      function remaining(node) {
        var hours = HOURS[node], list = rooms(), i;
        if (held(node)) return 3600 * 1000;
        if (!hours && !OPEN_AT[node] || get('order_stage_pause_skipped_' + node) === 'true') return 0;
        for (i = 1; i < list.length; i++) if (list[i].node === node) break;
        if (i >= list.length || get(list[i - 1].flag) !== 'true' || get(list[i].flag) === 'true') return 0;
        if (OPEN_AT[node]) return Math.max(0, OPEN_AT[node] - Date.now());
        var at = solvedAt(list[i - 1].flag);
        return at ? Math.max(0, at + hours * 3600 * 1000 - Date.now()) : 0;
      }
      // "14 h 20 min" ('' when open)
      function opensIn(node) {
        var ms = remaining(node);
        if (!ms) return '';
        if (held(node)) return 'a little while';
        var min = Math.ceil(ms / 60000), h = Math.floor(min / 60);
        return (h ? h + ' h ' : '') + String(min % 60).padStart(h ? 2 : 1, '0') + ' min';
      }
      function skip(node) { try { localStorage.setItem('order_stage_pause_skipped_' + node, 'true'); } catch (e) {} }

      // The rooms of Tower III are played in their order (the Operator, 4-12-2026): a room not yet won stays shut until every
      // room before it is won. Returns the first of those earlier rooms still to win ({ station, node, room, flag }), or null.
      function before(node) {
        var list = rooms(), i, at = -1;
        for (i = 0; i < list.length; i++) if (list[i].node === node) at = i;
        if (at <= 0 || get(list[at].flag) === 'true') return null;
        for (i = 0; i < at; i++) if (get(list[i].flag) !== 'true') return list[i];
        return null;
      }

      return { HOURS: HOURS, OPEN_AT: OPEN_AT, remaining: remaining, opensIn: opensIn, skip: skip, before: before, held: held };
    })();
