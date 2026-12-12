    // The calm side panel of the games, from Station 17 on (Operator's choice, 21 Nov 2026).
    // A panel that opts in with data-calm="icon|icon|icon" (one icon per part) is rearranged once, when the page loads:
    //  - one step at a time: only the part she is playing shows, as a card; parts behind her fold into ✓ chips at the top
    //    (a tap on one recalls how it ended), parts ahead stay hidden;
    //  - Hermes in a bubble: his last line, two lines tall, with "more" when it is longer, and the journal page as a 📖 button;
    //  - two tabs: Now (Hermes, the step, the hints, How to play) and Notes (the page, the laws, everything said so far);
    //  - the status lines (right, wrong, what happens) appear on the scene for a few seconds instead of piling up in the panel.
    // It only moves and dresses the station's own elements: no game state is read or written here, and every id stays.
    (function () {
      'use strict';
      var NUMS = ['I', 'II', 'III', 'IV', 'V'];

      function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
      function txt(n) { return n ? String(n.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
      function shown(n) { return !!n && n.style.display !== 'none' && !n.hidden; }
      function mk(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }

      function setup(panel) {
        if (panel.dataset.calmReady) return;
        panel.dataset.calmReady = '1';
        var modal = panel.closest('.chasm-modal-backdrop');
        var stage = modal && modal.querySelector('.chasm3d-stage');
        var icons = String(panel.dataset.calm || '').split('|');
        var kids = Array.prototype.slice.call(panel.children);
        var label = panel.querySelector(':scope > .chasm3d-voice-label');
        var voice = panel.querySelector(':scope > .chasm3d-voice');
        // a part is a .laby3d-sigil / .laby3d-game (locked by .is-locked), or a wrapper with data-calm-step (locked while hidden by its station)
        var steps = kids.filter(function (c) { return c.classList.contains('laby3d-sigil') || c.classList.contains('laby3d-game') || c.hasAttribute('data-calm-step'); });
        var victory = panel.querySelector(':scope > .drw-done, :scope > .chasm-victory-card');
        var howto = panel.querySelector(':scope > .chasm3d-help');
        var laws = kids.filter(function (c) { return c.matches('details.chasm3d-laws'); });
        var pagePill = panel.querySelector('.station-page-pill');
        var feeds = Array.prototype.slice.call(panel.querySelectorAll('.monolith-feedback[role="status"]'));
        var uid = (modal && modal.id) || ('calm' + Math.random().toString(36).slice(2, 7));
        panel.classList.add('calm-panel');

        // ---- the tabs
        var tabs = mk('div', 'calm-tabs');
        tabs.setAttribute('role', 'tablist');
        tabs.setAttribute('aria-label', 'The panel');
        var tNow = mk('button', 'calm-tab is-on', '<span aria-hidden="true">◐</span> Now');
        var tNotes = mk('button', 'calm-tab', '<span aria-hidden="true">📜</span> Notes');
        var pNow = mk('div', 'calm-now'), pNotes = mk('div', 'calm-notes');
        [[tNow, pNow, 'now'], [tNotes, pNotes, 'notes']].forEach(function (t) {
          t[0].type = 'button'; t[0].id = uid + '-tab-' + t[2]; t[0].setAttribute('role', 'tab');
          t[1].id = uid + '-' + t[2]; t[1].setAttribute('role', 'tabpanel'); t[1].setAttribute('aria-labelledby', t[0].id);
          t[0].setAttribute('aria-controls', t[1].id);
          tabs.appendChild(t[0]);
        });
        function pick(which) {
          var notes = which === 'notes';
          tNow.classList.toggle('is-on', !notes); tNotes.classList.toggle('is-on', notes);
          tNow.setAttribute('aria-selected', String(!notes)); tNotes.setAttribute('aria-selected', String(notes));
          tNow.tabIndex = notes ? -1 : 0; tNotes.tabIndex = notes ? 0 : -1;
          pNow.hidden = notes; pNotes.hidden = !notes;
          panel.scrollTop = 0;
        }
        tNow.addEventListener('click', function () { pick('now'); });
        tNotes.addEventListener('click', function () { pick('notes'); });
        tabs.addEventListener('keydown', function (e) {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          var to = tNow.classList.contains('is-on') ? 'notes' : 'now';
          pick(to); (to === 'notes' ? tNotes : tNow).focus(); e.preventDefault();
        });

        // ---- Hermes in a bubble
        var bubble = mk('div', 'calm-bubble');
        var medal = mk('span', 'calm-medal', '📻'); medal.setAttribute('aria-hidden', 'true');
        var body = mk('div', 'calm-bubble-body');
        var more = mk('button', 'calm-more', 'more ▸'); more.type = 'button'; more.hidden = true;
        more.setAttribute('aria-expanded', 'false');
        bubble.appendChild(medal); bubble.appendChild(body);
        if (label) { label.textContent = label.textContent.replace(/^\s*📻\s*/, ''); body.appendChild(label); }
        if (voice) { voice.classList.add('is-clamped'); body.appendChild(voice); }
        body.appendChild(more);
        var pill = pagePill && pagePill.querySelector('.journal-ref-pill');
        if (pill) {
          var book = pill.cloneNode(true);
          var name = txt(pill).replace(/^📖\s*/, '');
          book.className = 'journal-ref-pill calm-book'; book.removeAttribute('id');   // (a copy: the room's own button keeps its id)
          book.innerHTML = '<span aria-hidden="true">📖</span>';
          book.setAttribute('aria-label', 'Your page: “' + name + '”');
          book.title = 'Your page: “' + name + '”';
          bubble.appendChild(book);
        }
        function fit() {
          if (!voice) return;
          var open = more.getAttribute('aria-expanded') === 'true';
          voice.classList.add('is-clamped');
          var long = voice.scrollHeight > voice.clientHeight + 2;
          voice.classList.toggle('is-clamped', !open);
          more.hidden = !long && !open;
          more.textContent = open ? 'less ▴' : 'more ▸';
        }
        more.addEventListener('click', function () {
          more.setAttribute('aria-expanded', String(more.getAttribute('aria-expanded') !== 'true')); fit();
        });

        // ---- one step at a time
        var track = mk('div', 'calm-track');
        track.setAttribute('role', 'list');
        track.setAttribute('aria-label', 'The parts of this station');
        var peek = mk('div', 'calm-peek'); peek.hidden = true; peek.setAttribute('role', 'status');
        var info = steps.map(function (step, i) {
          var where = step.querySelector('.chasm3d-where');
          var raw = txt(where);
          var m = raw.match(/^([IVX]+)\s*·\s*([^:]+?)(?::\s*(.+))?$/);
          var num = m ? m[1] : (NUMS[i] || String(i + 1));
          var title = step.dataset.calmTitle || (m ? m[2] : raw);
          var desc = m && m[3] ? m[3] : '';
          if (where && m && !where.children.length) {
            where.classList.add('calm-head');
            where.innerHTML = '<span class="calm-head-icon" aria-hidden="true">' + esc(icons[i] || '✦') + '</span>' +
              '<span class="calm-head-text"><em class="calm-kicker">' + (steps.length > 1 ? 'Part ' + esc(num) + ' of ' + NUMS[steps.length - 1] : 'Your task') + '</em>' +
              '<b class="calm-head-title">' + esc(title.charAt(0).toUpperCase() + title.slice(1)) + '</b>' +
              (desc ? '<span class="calm-head-desc">' + esc(desc.charAt(0).toUpperCase() + desc.slice(1)) + '</span>' : '') + '</span>';
          }
          var chip = mk('button', 'calm-chip', '<span class="calm-chip-mark" aria-hidden="true"></span><span class="calm-chip-num">' + esc(num) + '</span><span class="calm-chip-name">' + esc(title) + '</span>');
          chip.type = 'button';
          chip.setAttribute('role', 'listitem');
          chip.addEventListener('click', function () {
            if (!chip.classList.contains('is-done')) return;
            var open = !peek.hidden && peek.dataset.i === String(i);
            info.forEach(function (o) { o.chip.setAttribute('aria-expanded', 'false'); });
            if (open) { peek.hidden = true; return; }
            var fb = Array.prototype.slice.call(step.querySelectorAll('.monolith-feedback[role="status"]')).map(txt).filter(Boolean).pop();
            peek.innerHTML = '<b>✓ Part ' + esc(num) + ' · ' + esc(title) + '</b>' + (fb ? '<span>' + esc(fb) + '</span>' : '');
            peek.dataset.i = String(i); peek.hidden = false;
            chip.setAttribute('aria-expanded', 'true');
          });
          track.appendChild(chip);
          return { step: step, chip: chip, num: num, title: title };
        });

        // ---- Notes: the page, the laws, and what has been said
        var notesHead = mk('div', 'calm-notes-head');
        if (pagePill) notesHead.appendChild(pagePill);
        var log = mk('ol', 'calm-log');
        log.setAttribute('aria-label', 'What has been said in this station');
        var logTitle = mk('div', 'calm-notes-title', 'What has been said');
        var logEmpty = mk('p', 'calm-log-empty', 'Nothing yet. Hermes’s words and what happens will gather here.');
        function remember(text, kind) {
          if (!text) return;
          var last = log.lastElementChild;
          if (last && last.dataset.t === text) return;
          var li = mk('li', 'calm-log-' + (kind || 'note'));
          li.dataset.t = text;
          li.textContent = text;
          log.appendChild(li);
          while (log.children.length > 60) log.removeChild(log.firstElementChild);
          logEmpty.hidden = true;
        }

        // ---- the scene's notices
        var toast = null;
        if (stage) {
          toast = mk('div', 'calm-toast');
          toast.setAttribute('aria-hidden', 'true');   // the panel's own status line, hidden but still live, speaks it
          toast.addEventListener('click', function () { toast.classList.remove('is-on'); });
          stage.appendChild(toast);
        }
        var openedAt = 0;
        function notice(text, kind) {
          if (!toast || !text) return;
          toast.textContent = text;
          toast.className = 'calm-toast is-on' + (kind ? ' is-' + kind : '');
          // one line at a time over the scene: Hermes's line on the radio (game-radio.js) steps aside if the notice lands on it
          var radio = stage.querySelector(':scope > .game-radio.is-on') || (modal && modal.querySelector('.game-radio.is-on'));
          if (radio) {
            var a = toast.getBoundingClientRect(), b = radio.getBoundingClientRect();
            if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) radio.classList.remove('is-on');
          }
          clearTimeout(notice.t);
          // a clear game (clear-ui.js): a small pill at the foot of the scene, gone in 2.5–4 s (the Operator, 12-12: the big
          // centre notice covered the game and stayed too long; the Notes keep the words)
          var clear = modal && modal.hasAttribute('data-clear-ui');
          notice.t = setTimeout(function () { toast.classList.remove('is-on'); }, clear ? Math.max(2500, Math.min(4000, 1800 + text.length * 40)) : Math.max(4500, Math.min(11000, 2600 + text.length * 60)));
        }
        feeds.forEach(function (f) {
          f.classList.add('calm-sr');
          var last = txt(f);
          new MutationObserver(function () {
            var t = txt(f);
            if (t === last) return;
            last = t;
            if (!t) return;
            var kind = f.classList.contains('is-error') ? 'error' : (f.classList.contains('is-ok') ? 'ok' : '');
            remember(t, kind || 'event');
            // a station marks a line data-calm-quiet when its scene already says it in a subtitle: kept in the panel, not shown twice,
            // and the notice still on screen is old news, so it goes too
            if (f.dataset.calmQuiet) { delete f.dataset.calmQuiet; if (toast) { clearTimeout(notice.t); toast.classList.remove('is-on'); } return; }
            if (modal && shown(modal) && Date.now() - openedAt > 900) notice(t, kind);
          }).observe(f, { childList: true, characterData: true, subtree: true });
        });
        if (voice) {
          var lastLine = txt(voice);
          if (lastLine) remember(lastLine, 'hermes');
          new MutationObserver(function () {
            var t = txt(voice);
            if (t === lastLine) return;
            lastLine = t;
            more.setAttribute('aria-expanded', 'false');
            if (t) { remember(t, 'hermes'); bubble.classList.remove('is-new'); void bubble.offsetWidth; bubble.classList.add('is-new'); }
            requestAnimationFrame(fit);
          }).observe(voice, { childList: true, characterData: true, subtree: true });
        }

        // ---- put it together: Now = bubble, chips, the step, the hints, the end, How to play; Notes = the rest
        pNow.appendChild(bubble);
        pNow.appendChild(track);
        pNow.appendChild(peek);
        kids.forEach(function (c) {
          if (c === label || c === voice || c === howto || laws.indexOf(c) >= 0) return;
          pNow.appendChild(c);   // the steps, the hint, the victory, and anything a station added of its own
        });
        if (howto) pNow.appendChild(howto);
        pNotes.appendChild(notesHead);
        laws.forEach(function (d) { d.open = true; pNotes.appendChild(d); });
        pNotes.appendChild(logTitle);
        pNotes.appendChild(logEmpty);
        pNotes.appendChild(log);
        panel.appendChild(tabs);
        panel.appendChild(pNow);
        panel.appendChild(pNotes);
        pick('now');

        // ---- which part is she in?
        var queued = false;
        function update() {
          queued = false;
          var won = shown(victory);
          var current = -1;
          info.forEach(function (o, i) {
            var next = info[i + 1];
            var open = i === 0 || !locked(o.step);
            var done = won || (next ? !locked(next.step) : false);
            var state = done ? 'done' : (open && current < 0 ? 'now' : 'ahead');
            if (state === 'now') current = i;
            o.step.classList.toggle('calm-off', state !== 'now');
            o.step.classList.toggle('calm-step', state === 'now');
            o.chip.classList.toggle('is-done', state === 'done');
            o.chip.classList.toggle('is-now', state === 'now');
            o.chip.classList.toggle('is-ahead', state === 'ahead');
            o.chip.disabled = state !== 'done';
            if (state === 'now') o.chip.setAttribute('aria-current', 'step'); else o.chip.removeAttribute('aria-current');
            o.chip.setAttribute('aria-label', 'Part ' + o.num + ', ' + o.title + (state === 'done' ? ': done' : state === 'now' ? ': now' : ': still ahead'));
            if (state === 'done') o.chip.setAttribute('aria-expanded', peek.dataset.i === String(i) && !peek.hidden ? 'true' : 'false');
            else o.chip.removeAttribute('aria-expanded');
          });
          if (!peek.hidden && !info[+peek.dataset.i].chip.classList.contains('is-done')) peek.hidden = true;
          panel.classList.toggle('calm-won', won);
        }
        function locked(s) { return s.classList.contains('is-locked') || (s.hasAttribute('data-calm-step') && !shown(s)); }
        function later() { if (!queued) { queued = true; requestAnimationFrame(update); } }
        var watch = new MutationObserver(later);
        steps.forEach(function (s) { watch.observe(s, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); });
        if (victory) watch.observe(victory, { attributes: true, attributeFilter: ['style', 'hidden'] });
        update();

        // ---- each time the station opens: the Now tab, and no notice for what the station writes while it sets itself up
        if (modal) {
          var wasShown = shown(modal);
          new MutationObserver(function () {
            var s = shown(modal);
            if (s && !wasShown) { openedAt = Date.now(); pick('now'); peek.hidden = true; update(); requestAnimationFrame(fit); }
            if (!s && toast) toast.classList.remove('is-on');
            wasShown = s;
          }).observe(modal, { attributes: true, attributeFilter: ['style', 'hidden', 'class'] });
          if (wasShown) openedAt = Date.now();
        }
        window.addEventListener('resize', function () { if (shown(modal)) fit(); });
        requestAnimationFrame(fit);
      }

      function init() { Array.prototype.forEach.call(document.querySelectorAll('.chasm3d-panel[data-calm]'), setup); }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
      window.CalmPanel = { setup: setup };
    })();
