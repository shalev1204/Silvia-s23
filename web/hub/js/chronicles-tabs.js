    // Chronicles in tabs (14-12-2026, the Operator's design A): a contents page with Letters · Hermes's Notebook · The Raid,
    // and The Man in the Mask once Station 31 is won and the mask set down (before that, no tab and no hint).
    // - Opening Chronicles shows Letters while one of Aurelia's letters is still sealed; otherwise the last tab she chose
    //   (hub_chronicles_tab, a device key), else the notebook, else The Raid.
    // - A small red wax dot marks a tab with something she has not seen (a letter neither opened nor seen here, a notebook
    //   page or the reveal not yet shown), and the Chronicles button of the menu while any tab has one. Seen is kept in
    //   order_chronicles_seen = { letters: [ids], notebook: [ids], mask: true } and travels with her save.
    // - #chronicles-letters (or -notebook, -raid, -mask) opens Chronicles on that tab.
    // The letters and the pages are still drawn by aurelia-letters.js and field-journal.js; this only shows and hides them.
    window.EclipseChronicles = (function () {
      'use strict';
      var TABS = ['letters', 'notebook', 'raid', 'mask'];
      var SEEN = 'order_chronicles_seen';
      var LAST = 'hub_chronicles_tab';
      var POLL_MS = 1000;
      var VIEW = 'view-chronicles';
      var strip = document.getElementById('chronicles-tabs');
      if (!strip) return null;
      var current = null;

      function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
      function tabOf(t) { return document.getElementById('chron-tab-' + t); }
      function panelOf(t) { return document.getElementById('chron-panel-' + t); }
      function letters() {
        var L = window.EclipseAureliaLetters;
        return L && L.state ? L.state() : { shown: false, unlocked: [], sealed: [] };
      }
      function notebookIds() { var N = window.EclipseNotebook; return N && N.ids ? N.ids() : []; }
      function hasMask() { var N = window.EclipseNotebook; return !!(N && N.hasMask && N.hasMask()); }
      function seen() {
        var o = null;
        try { o = JSON.parse(get(SEEN) || 'null'); } catch (e) { o = null; }
        o = o && typeof o === 'object' ? o : {};
        if (!Array.isArray(o.letters)) o.letters = [];
        if (!Array.isArray(o.notebook)) o.notebook = [];
        return o;
      }
      function available(t) {
        if (t === 'letters') return letters().shown;
        if (t === 'mask') return hasMask();
        return true;
      }
      function unseen(t, s, st) {
        if (t === 'letters') return st.shown && st.sealed.some(function (id) { return s.letters.indexOf(id) < 0; });
        if (t === 'notebook') return notebookIds().some(function (id) { return s.notebook.indexOf(id) < 0; });
        if (t === 'mask') return hasMask() && !s.mask;
        return false;
      }
      function viewActive() { return document.body.getAttribute('data-active-view') === VIEW; }

      // What she sees on the tab that is open counts as seen (only while Chronicles is on screen)
      function markSeen() {
        if (!current || !viewActive() || document.visibilityState === 'hidden') return;
        var s = seen(), before = JSON.stringify(s);
        if (current === 'letters') letters().unlocked.forEach(function (id) { if (s.letters.indexOf(id) < 0) s.letters.push(id); });
        if (current === 'notebook') notebookIds().forEach(function (id) { if (s.notebook.indexOf(id) < 0) s.notebook.push(id); });
        if (current === 'mask' && hasMask()) s.mask = true;
        if (JSON.stringify(s) !== before) put(SEEN, JSON.stringify(s));
      }

      var menuDots = [];
      function menuDot(host) {
        if (!host) return;
        var d = document.createElement('span');
        d.className = 'chron-dot chron-dot--menu';
        d.setAttribute('aria-hidden', 'true');
        host.appendChild(d);
        menuDots.push(host);
      }
      menuDot(document.querySelector('.nav-menu-btn[data-view="' + VIEW + '"]'));
      menuDot(document.getElementById('btn-sidebar-open'));

      var lastSig = '';
      function refresh() {
        markSeen();
        var s = seen(), st = letters(), any = false, sig = [];
        TABS.forEach(function (t) {
          var b = tabOf(t), on = available(t), dot = on && unseen(t, s, st);
          if (!b) return;
          b.hidden = !on;
          b.classList.toggle('has-new', dot);
          any = any || dot;
          sig.push(t + (on ? 1 : 0) + (dot ? 1 : 0));
        });
        menuDots.forEach(function (h) {
          h.classList.toggle('chron-has-new', any);
          if (h.classList.contains('nav-menu-btn')) h.setAttribute('aria-label', 'Chronicles of the Raid' + (any ? ', something new' : ''));
        });
        if (current && !available(current)) show(pick(), false);
        lastSig = sig.join('|');
      }

      // The tab to open: a sealed letter first, then the last one she chose, then the notebook, then The Raid
      function pick(asked) {
        if (asked && TABS.indexOf(asked) >= 0 && available(asked)) return asked;
        var st = letters();
        if (st.shown && st.sealed.length) return 'letters';
        var last = get(LAST);
        if (last && TABS.indexOf(last) >= 0 && available(last)) return last;
        return notebookIds().length ? 'notebook' : 'raid';
      }

      function show(t, remember, focus) {
        if (!available(t)) t = pick();
        current = t;
        TABS.forEach(function (x) {
          var b = tabOf(x), p = panelOf(x), on = x === t;
          if (b) {
            b.setAttribute('aria-selected', on ? 'true' : 'false');
            b.classList.toggle('is-active', on);
          }
          if (p) p.hidden = !on;
        });
        if (remember) put(LAST, t);
        if (focus) { var b = tabOf(t); if (b) try { b.focus({ preventScroll: true }); } catch (e) {} }
        refresh();
      }

      // A tap on a tab: if the strip is stuck to the top of the screen, the new tab starts at its own top
      function choose(t, focus) {
        if (t === current) return;
        show(t, true, focus);
        var head = document.querySelector('#' + VIEW + ' .chronicles-head');   // (a stuck strip has no top of its own: measure under the title)
        var top = head ? head.getBoundingClientRect().bottom + window.scrollY : 0;
        if (head && window.scrollY > top) window.scrollTo({ top: top, behavior: 'instant' });
      }
      TABS.forEach(function (t) {
        var b = tabOf(t);
        if (b) b.addEventListener('click', function () { choose(t, false); });
      });
      // the arrow keys move along the tabs, Home and End go to the ends (every tab also stays in the Tab order)
      strip.addEventListener('keydown', function (e) {
        var vis = TABS.filter(function (t) { var b = tabOf(t); return b && !b.hidden; });
        var i = vis.indexOf(current), next = null;
        if (e.key === 'ArrowRight') next = vis[(i + 1) % vis.length];
        else if (e.key === 'ArrowLeft') next = vis[(i - 1 + vis.length) % vis.length];
        else if (e.key === 'Home') next = vis[0];
        else if (e.key === 'End') next = vis[vis.length - 1];
        if (!next) return;
        e.preventDefault();
        choose(next, true);
      });

      // Each time Chronicles comes on screen it opens on the right tab. A tab asked for by name (open(), or a link to
      // #chronicles-letters: hub-core.js routes it to Chronicles) wins once, for that opening only.
      function hashTab() {
        var m = /^#chronicles-(letters|notebook|raid|mask)$/.exec(location.hash || '');
        return m ? m[1] : null;
      }
      var asked = hashTab();
      var wasActive = viewActive();
      new MutationObserver(function () {
        var now = viewActive();
        if (now && !wasActive) { show(pick(asked), !!asked); asked = null; }
        wasActive = now;
      }).observe(document.body, { attributes: true, attributeFilter: ['data-active-view'] });
      window.addEventListener('hashchange', function () {
        var t = hashTab();
        if (!t) return;
        if (viewActive()) show(pick(t), true); else asked = t;   // (hub-core.js opens the view on the same hashchange)
      });

      show(pick(asked), false);
      if (wasActive) asked = null;
      document.addEventListener('visibilitychange', refresh);
      setInterval(refresh, POLL_MS);

      return {
        open: function (t) {
          asked = t || null;
          if (!viewActive() && typeof window.activateHubView === 'function') window.activateHubView(VIEW);
          else { show(pick(t), !!t); asked = null; }
        },
        current: function () { return current; },
        refresh: refresh,
        signature: function () { return lastSig; }
      };
    })();
