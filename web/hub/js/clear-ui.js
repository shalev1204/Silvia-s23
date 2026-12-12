    // The clear games (Operator, 11-12-2026; tried first in Station 23, then S24 to the end if he likes it).
    // A station opts in with data-clear-ui on its modal. Silvia did not read the small lines on screen: too many, too long,
    // gone too soon. Here, everything a game says goes through four channels, each big and each with one job:
    //  - the Wire over the scene: short lines from Hermes and Aurelia, as chat bubbles, one or two at a time, left long
    //    enough to read (game-radio.js sends its lines here for these stations);
    //  - hints: a bubble of its own in the Wire, gold and embossed like a seal, with its own chime; it stays until she taps
    //    it, and is kept in Notes;
    //  - a coach mark on the real thing to touch, with a few words, while that is what she has to do (the guide no longer
    //    fades from memory the moment it closes);
    //  - Notes: the goal, what to do now, and the hints so far. Nothing else.
    // The right/wrong notices of the scene (calm-panel.js) are made bigger and stay longer in these stations too.
    window.ClearUI = (function () {
      'use strict';
      const on = (modal) => !!modal && modal.hasAttribute('data-clear-ui');
      const F = !!window.__radioFast;
      const shown = (n) => !!n && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden';
      const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const state = new WeakMap();
      function st(modal) {
        let s = state.get(modal);
        if (!s) { s = { hints: [], queue: [], coach: null, notes: null }; state.set(modal, s); }
        return s;
      }
      // something else has the screen: a film, the How to play, a reward
      function busy(modal) {
        if (modal.querySelector('.chasm3d-stage.is-cine')) return true;
        const cine = document.getElementById('cinematic-layer');
        if (cine && !cine.hidden) return true;
        const b = modal.querySelectorAll('.chasm3d-howto:not([hidden]), .chasm3d-reward.is-on');
        for (let i = 0; i < b.length; i++) if (shown(b[i])) return true;
        return false;
      }

      // ---- sounds (made here: no file to load) ----
      let ctx = null;
      function audio() {
        try {
          if (window.EclipseAmbience && window.EclipseAmbience.state && window.EclipseAmbience.state().muted) return null;
          if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
          if (ctx.state === 'suspended') ctx.resume();
          return ctx;
        } catch (e) { return null; }
      }
      function tone(c, f, t, dur, vol, type) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
      }
      // a line on the Wire: two soft telegraph ticks
      function tick() {
        const c = audio(); if (!c) return;
        const t = c.currentTime + 0.01;
        tone(c, 1850, t, 0.05, 0.05, 'square'); tone(c, 1850, t + 0.09, 0.05, 0.04, 'square');
      }
      // a hint: a small rising bell figure, warm and unmistakable (never used for anything else)
      function hintChime() {
        const c = audio(); if (!c) return;
        const t = c.currentTime + 0.02;
        [[659.25, 0], [880, 0.13], [1318.5, 0.26]].forEach(([f, d]) => {
          tone(c, f, t + d, 1.4, 0.11); tone(c, f * 2.01, t + d, 0.7, 0.03);
        });
      }

      // ---- the Wire over the scene ----
      function feed(modal) {
        const stage = modal.querySelector('.chasm3d-stage');
        if (!stage) return null;
        let f = stage.querySelector(':scope > .cu-wire');
        if (!f) {
          f = document.createElement('div');
          f.className = 'cu-wire';
          f.setAttribute('role', 'log');
          f.setAttribute('aria-live', 'polite');
          f.setAttribute('aria-label', 'The Wire: Hermes and Aurelia');
          stage.appendChild(f);
        }
        return f;
      }
      const small = () => window.innerWidth <= 760 || window.innerHeight <= 520;   // a phone: the line stays up less long
      const onFor = (text, kind) => (F ? 1200 : kind === 'hint' ? 45000 : small() ? Math.min(10000, 5000 + String(text).length * 60) : Math.min(16000, 7500 + String(text).length * 90));
      // wire(modal, { who: 'Hermes' | 'Aurelia', text, kind: 'line' | 'hint', n })
      // one plain line on screen at a time (two covered what she had to watch): a new one waits until the last has been up
      // long enough to read, then takes its place; a hint has its own place beside it and stays until she taps it
      const MIN_READ = F ? 0 : 4200;
      function wire(modal, entry) {
        if (!on(modal) || !entry || !entry.text) return false;
        const s = st(modal);
        if (entry.kind !== 'hint' && s.line && !s.line.classList.contains('is-gone')) {
          const wait = MIN_READ - (Date.now() - s.lineT);
          if (wait > 0) {
            if (entry.low && s.next && !s.next.low) return false;   // small talk never pushes out a line the room is waiting to say
            s.next = entry;   // only the newest waiting line is kept: what happens now matters more than what happened
            clearTimeout(s.nextT); s.nextT = setTimeout(() => { const e = s.next; s.next = null; if (e && modal.style.display !== 'none') wire(modal, e); }, wait);
            return true;
          }
          gone(s.line);
        }
        if (busy(modal)) {   // the line waits for the film or the guide to go, then comes
          s.queue.push(entry);
          if (!s.qT) s.qT = setInterval(() => {
            if (modal.style.display === 'none') { clearInterval(s.qT); s.qT = 0; s.queue = []; return; }
            if (busy(modal)) return;
            clearInterval(s.qT); s.qT = 0;
            const q = s.queue.splice(0); q.forEach((e, i) => setTimeout(() => wire(modal, e), i * 900));
          }, 800);
          return true;
        }
        const f = feed(modal);
        if (!f) return false;
        const who = entry.who === 'Aurelia' ? 'Aurelia' : 'Hermes', hint = entry.kind === 'hint';
        const b = document.createElement('div');
        b.className = 'cu-msg' + (who === 'Aurelia' ? ' is-aurelia' : '') + (hint ? ' is-hint' : '');
        b.innerHTML = '<span class="cu-av" aria-hidden="true">' + who[0] + '</span>'
          + '<div class="cu-body"><div class="cu-who">' + (hint ? '✦ Hint' + (entry.n ? ' ' + entry.n + ' of 3' : '') + ' · ' : '') + who + '</div>'
          + '<div class="cu-text"><span class="cu-dots" aria-hidden="true"><i></i><i></i><i></i></span></div></div>'
          + (hint ? '<button type="button" class="cu-got">Got it</button>' : '');
        f.appendChild(b);
        if (!hint) { s.line = b; s.lineT = Date.now(); }
        else Array.prototype.forEach.call(f.querySelectorAll('.cu-msg.is-hint:not(.is-gone)'), (n) => { if (n !== b) gone(n); });   // the newest hint only
        requestAnimationFrame(() => b.classList.add('is-on'));
        const text = b.querySelector('.cu-text');
        const write = () => { text.textContent = entry.text; b.classList.add('is-said'); };
        // a breath of "typing…" first, as on the Wire, then the words
        if (reduced() || F) write(); else setTimeout(write, 650);
        if (hint) { hintChime(); remember(modal, entry); } else tick();
        let left = onFor(entry.text, entry.kind), t0 = Date.now(), tm = 0;
        const arm = () => { clearTimeout(tm); t0 = Date.now(); tm = setTimeout(() => gone(b), left); };
        b.addEventListener('pointerenter', () => { clearTimeout(tm); left = Math.max(2500, left - (Date.now() - t0)); });
        b.addEventListener('pointerleave', arm);
        b.addEventListener('click', () => gone(b));
        arm();
        // a film, the guide or the reward comes up while the line is on: the line goes (it covered the picture and the reward's title)
        const watch = setInterval(() => {
          if (!document.contains(b) || b.classList.contains('is-gone')) { clearInterval(watch); return; }
          if (modal.style.display === 'none' || busy(modal)) { clearInterval(watch); gone(b); }
        }, 500);
        window.__clearWire = (window.__clearWire || []).concat({ who, text: entry.text, kind: entry.kind || 'line' }).slice(-30);   // for the smoke test
        return true;
      }
      function gone(b) {
        if (!b || b.classList.contains('is-gone')) return;
        b.classList.add('is-gone'); b.classList.remove('is-on');
        setTimeout(() => b.remove(), 450);
      }
      function clearWire(modal) {
        const s = st(modal);
        s.queue = []; if (s.qT) { clearInterval(s.qT); s.qT = 0; }
        clearTimeout(s.nextT); s.next = null; s.line = null;
        const f = modal.querySelector('.cu-wire');
        if (f) f.innerHTML = '';
      }

      // ---- Notes: the goal, what to do now, the hints so far ----
      function notesBox(modal) {
        const s = st(modal);
        if (s.notes && document.contains(s.notes)) return s.notes;
        const pane = modal.querySelector('.calm-notes');
        if (!pane) return null;
        const box = document.createElement('div');
        box.className = 'cu-notes';
        box.innerHTML = '<div class="cu-n-block"><div class="cu-n-h">🎯 Goal</div><p class="cu-n-goal"></p></div>'
          + '<div class="cu-n-block is-now"><div class="cu-n-h">👉 Now</div><p class="cu-n-now"></p></div>'
          + '<div class="cu-n-block is-hints"><div class="cu-n-h">✦ Hints</div><ol class="cu-n-hints"></ol><p class="cu-n-none">No hints yet. If you are stuck for a while, Hermes sends one.</p></div>';
        const head = pane.querySelector('.calm-notes-head');
        if (head && head.nextSibling) pane.insertBefore(box, head.nextSibling); else pane.appendChild(box);
        s.notes = box;
        return box;
      }
      function notes(modal, d) {
        if (!on(modal)) return;
        const box = notesBox(modal);
        if (!box) return;
        if (d.goal != null) box.querySelector('.cu-n-goal').textContent = d.goal;
        if (d.now != null) box.querySelector('.cu-n-now').textContent = d.now;
        if (d.hints) { st(modal).hints = d.hints.slice(); paintHints(modal); }
      }
      function remember(modal, entry) {
        const s = st(modal);
        if (s.hints.indexOf(entry.text) < 0) s.hints.push(entry.text);
        paintHints(modal);
      }
      function paintHints(modal) {
        const box = notesBox(modal);
        if (!box) return;
        const s = st(modal), ol = box.querySelector('.cu-n-hints');
        ol.innerHTML = s.hints.map((h) => '<li>' + esc(h) + '</li>').join('');
        box.querySelector('.cu-n-none').hidden = s.hints.length > 0;
        const tab = modal.querySelector('.calm-tab:nth-child(2)');
        if (tab) tab.classList.toggle('cu-has-hints', s.hints.length > 0);
      }

      // ---- the coach mark: a ring on the real thing to touch, and a few words beside it ----
      // coach(modal, { id, text, target: element | () => element | () => ({ x, y, r } or { x, y, w, h }) (viewport px), side: 'top'|'bottom'|'left'|'right' })
      function coach(modal, c) {
        if (!on(modal)) return;
        const s = st(modal);
        if (s.coach && s.coach.id === c.id && s.coach.text === c.text) { s.coach.target = c.target; return; }
        uncoach(modal);
        const win = modal.querySelector('.chasm3d-window') || modal.firstElementChild;
        const n = document.createElement('div');
        n.className = 'cu-coach';
        n.setAttribute('aria-hidden', 'true');
        n.innerHTML = '<i class="cu-ring"></i><span class="cu-tip">' + esc(c.text) + '</span>';
        win.appendChild(n);
        s.coach = { id: c.id, text: c.text, target: c.target, side: c.side || 'top', n };
        const loop = () => {
          if (!s.coach || s.coach.n !== n) return;
          place(modal, s.coach);
          s.coach.raf = requestAnimationFrame(loop);
        };
        loop();
        requestAnimationFrame(() => n.classList.add('is-on'));
      }
      function place(modal, c) {
        let r = null;
        try {
          let t = typeof c.target === 'function' ? c.target() : c.target;
          if (t && t.getBoundingClientRect) {
            const b = t.getBoundingClientRect();
            if (b.width > 0 && shown(t)) r = { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height };
          } else if (t && t.x != null) r = { x: t.x, y: t.y, w: t.w || (t.r || 30) * 2, h: t.h || (t.r || 30) * 2 };
        } catch (e) { r = null; }
        const win = c.n.parentNode, wb = win.getBoundingClientRect();
        const vis = !!r && !busy(modal) && modal.style.display !== 'none';
        c.n.classList.toggle('is-hidden', !vis);
        if (!vis) return;
        const pad = 8, w = r.w + pad * 2, h = r.h + pad * 2;
        const ring = c.n.firstChild, tip = c.n.lastChild;
        ring.style.cssText = 'left:' + (r.x - wb.left - w / 2) + 'px;top:' + (r.y - wb.top - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px';
        const tw = tip.offsetWidth, th = tip.offsetHeight, gap = 16;
        let x, y, side = c.side;
        if (side === 'top' && r.y - h / 2 - th - gap < wb.top + 6) side = 'bottom';
        if (side === 'left' && r.x - w / 2 - tw - gap < wb.left + 6) side = 'right';
        if (side === 'top') { x = r.x - tw / 2; y = r.y - h / 2 - th - gap; }
        else if (side === 'bottom') { x = r.x - tw / 2; y = r.y + h / 2 + gap; }
        else if (side === 'left') { x = r.x - w / 2 - tw - gap; y = r.y - th / 2; }
        else { x = r.x + w / 2 + gap; y = r.y - th / 2; }
        x = Math.max(wb.left + 6, Math.min(wb.right - tw - 6, x)); y = Math.max(wb.top + 6, Math.min(wb.bottom - th - 6, y));
        tip.style.left = (x - wb.left) + 'px'; tip.style.top = (y - wb.top) + 'px';
        tip.dataset.side = side;
      }
      function uncoach(modal, id) {
        const s = st(modal);
        if (!s.coach || (id && s.coach.id !== id)) return;
        cancelAnimationFrame(s.coach.raf);
        const n = s.coach.n;
        s.coach = null;
        n.classList.remove('is-on');
        setTimeout(() => n.remove(), 300);
      }
      const coachId = (modal) => { const s = st(modal); return s.coach ? s.coach.id : ''; };

      return { on, wire, clearWire, notes, coach, uncoach, coachId, hintChime };
    })();
