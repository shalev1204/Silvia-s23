    // 🔑 Answers (Carles only): inside any game, one button shows what it asks for, part by part, so the Operator can finish each room
    // fast and check the whole story himself. The answers live in tester-answers-data.js, which is fetched ONLY when the active seeker
    // is Carles (or the URL asks for ?admin=1 / ?tester=1, like every other tester aid): Silvia's browser never loads them.
    (function initTesterAnswers() {
      'use strict';
      var isTester = function () { return typeof window.isAdminTester === 'function' && window.isAdminTester(); };
      if (!isTester()) return;
      var DATA = null, loading = false, panel = null, btn = null, shownFor = '';

      function css() {
        if (document.getElementById('tester-answers-css')) return;
        var st = document.createElement('style'); st.id = 'tester-answers-css';
        st.textContent = [
          '#tester-answers-btn { position: fixed; left: 14px; bottom: 14px; z-index: 2147482000; display: none; min-height: 38px; padding: 0 13px; border-radius: 19px; opacity: 0.92;',
          '  border: 1px solid rgba(253, 230, 138, 0.7); background: rgba(24, 14, 6, 0.92); color: #fde68a; font: 600 0.76rem "Cinzel", Georgia, serif; letter-spacing: 0.06em; cursor: pointer;',
          '  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5); }',
          '#tester-answers-btn:hover, #tester-answers-btn:focus-visible { background: rgba(70, 44, 14, 0.96); outline: 2px solid #fde68a; outline-offset: 2px; }',
          '#tester-answers-btn[aria-expanded="true"] { background: rgba(212, 168, 83, 0.9); color: #1a0f05; }',
          '#tester-answers-panel { position: fixed; left: 14px; bottom: 60px; z-index: 2147482001; display: none; width: min(440px, calc(100vw - 28px)); max-height: min(72vh, 620px); overflow: auto;',
          '  padding: 14px 16px 16px; border-radius: 14px; border: 1px solid rgba(253, 230, 138, 0.55); background: rgba(14, 9, 4, 0.97); color: #eadcb8; font: 0.95rem/1.45 "EB Garamond", Georgia, serif;',
          '  box-shadow: 0 14px 40px rgba(0, 0, 0, 0.6); }',
          '#tester-answers-panel h3 { margin: 0 28px 8px 0; font: 600 0.9rem "Cinzel", Georgia, serif; letter-spacing: 0.08em; color: #fde68a; text-transform: uppercase; }',
          '#tester-answers-panel .ta-x { position: absolute; top: 6px; right: 6px; width: 40px; height: 40px; border: 0; background: none; color: #d4a853; font-size: 1.2rem; cursor: pointer; }',
          '#tester-answers-panel .ta-part { margin: 0 0 10px; padding: 8px 10px; border-radius: 10px; background: rgba(212, 168, 83, 0.08); border: 1px solid rgba(212, 168, 83, 0.22); }',
          '#tester-answers-panel .ta-name { display: block; font: 600 0.72rem "Cinzel", Georgia, serif; letter-spacing: 0.08em; color: #a8894f; text-transform: uppercase; }',
          '#tester-answers-panel .ta-ans { display: block; margin: 3px 0; font: 600 1.02rem/1.4 "Space Mono", ui-monospace, monospace; color: #fde68a; word-break: break-word; user-select: all; }',
          '#tester-answers-panel .ta-how { display: block; font-size: 0.88rem; color: #cbb98f; }',
          '#tester-answers-panel .ta-extra, #tester-answers-panel .ta-unsure { margin: 4px 0 0; padding-left: 18px; font-size: 0.86rem; color: #bda97c; }',
          '#tester-answers-panel .ta-unsure { color: #e7a58f; }',
          '#tester-answers-panel .ta-sub { margin: 10px 0 2px; font: 600 0.7rem "Cinzel", Georgia, serif; letter-spacing: 0.08em; color: #a8894f; text-transform: uppercase; }',
          '#tester-answers-panel .ta-empty { color: #cbb98f; font-style: italic; }'
        ].join('\n');
        document.head.appendChild(st);
      }

      function build() {
        if (btn) return;
        css();
        btn = document.createElement('button'); btn.type = 'button'; btn.id = 'tester-answers-btn'; btn.textContent = '🔑 Answers';
        btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'tester-answers-panel'); btn.title = 'Tester only: what this game asks for';
        panel = document.createElement('section'); panel.id = 'tester-answers-panel'; panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', 'Answers for this game');
        btn.addEventListener('click', function () { toggle(); });
        document.body.appendChild(panel); document.body.appendChild(btn);
      }

      function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

      function render(id) {
        panel.textContent = '';
        var entry = DATA && DATA[id];
        var x = el('button', 'ta-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close the answers'); x.addEventListener('click', function () { toggle(false); });
        panel.appendChild(x);
        panel.appendChild(el('h3', '', entry && entry.title ? entry.title : 'This game'));
        if (!entry) { panel.appendChild(el('p', 'ta-empty', 'No answers recorded for this room.')); return; }
        (entry.parts || []).forEach(function (p) {
          var box = el('div', 'ta-part');
          box.appendChild(el('span', 'ta-name', p.part || ''));
          box.appendChild(el('span', 'ta-ans', p.answer || ''));
          if (p.how) box.appendChild(el('span', 'ta-how', p.how));
          panel.appendChild(box);
        });
        [['extras', 'Also', 'ta-extra'], ['unsure', 'Notes · read from the code, not played', 'ta-unsure']].forEach(function (g) {
          var list = entry[g[0]]; if (!list || !list.length) return;
          panel.appendChild(el('div', 'ta-sub', g[1]));
          var ul = el('ul', g[2]); list.forEach(function (t) { ul.appendChild(el('li', '', t)); }); panel.appendChild(ul);
        });
      }

      function toggle(force) {
        var open = force === undefined ? panel.style.display !== 'block' : !!force;
        if (open && shownFor) render(shownFor);
        panel.style.display = open ? 'block' : 'none';
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      }

      // The game that is open right now: the last visible modal that has answers
      function openGame() {
        if (!DATA) return '';
        var found = '';
        Object.keys(DATA).forEach(function (id) {
          var m = document.getElementById(id);
          if (!m) return;
          var cs = getComputedStyle(m);
          if (cs.display !== 'none' && cs.visibility !== 'hidden' && m.getClientRects().length) found = id;
        });
        return found;
      }

      function tick() {
        if (!isTester()) { if (btn) { btn.style.display = 'none'; panel.style.display = 'none'; } return; }
        var id = openGame();
        if (id === shownFor) return;
        shownFor = id;
        if (!id) { if (btn) { btn.style.display = 'none'; panel.style.display = 'none'; btn.setAttribute('aria-expanded', 'false'); } return; }
        build();
        btn.style.display = 'block';
        if (panel.style.display === 'block') render(id);   // another game opened with the panel up: it follows
      }

      function load() {
        if (loading || DATA) return;
        loading = true;
        var s = document.createElement('script');
        s.src = './hub/js/tester-answers-data.js';
        s.onload = function () { DATA = window.TESTER_ANSWERS || null; setInterval(tick, 600); tick(); };
        s.onerror = function () { loading = false; };
        document.head.appendChild(s);
      }
      window.TesterAnswers = { open: function () { build(); toggle(true); }, game: function () { return shownFor; } };
      load();
    })();
