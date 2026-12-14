    // The printed page of the journal, on the screen (14-12-2026): one viewer for every room that offers its page (the
    // "Page" chip of the Stage and Tower I frames, the 📖 in Hermes's bubble, the "Your page" pills, the Wire's cards).
    // The page fills the screen as large as it fits, centred and whole; pinch, double-tap, the wheel or + / − look
    // closer and a drag moves the paper; "Fit" puts it back. A room whose sheet has two faces it needs gets two tabs.
    // Escape, ✕ or a tap beside the paper close it; the focus stays inside and returns where it came from; the Hub
    // behind does not scroll, and the room underneath keeps its state (a room that pauses while a page is open asks
    // isOpen(), or keeps the handle open() returns until its onClose runs).
    //   JournalPageViewer.open({ faces: [{ src, title, label }], start, from, tip, onClose }) → the viewer element
    //   JournalPageViewer.close() · JournalPageViewer.isOpen()
    // Styles: hub/css/workshop-chat.css (.journal-page-viewer).
    window.JournalPageViewer = (function () {
      'use strict';
      var MAX = 5, STEP = 1.6;
      var cur = null;   // { root, stage, img, faces, i, z, x, y, w, h, back, onClose, pointers, ... }

      function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
      function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
      var ICON = '<svg class="jpv-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        + '<path d="M6 2.5h8.6L19 6.9v14.6H6z"/><path d="M14.6 2.5v4.4H19"/><path d="M8.7 10.4h7.6M8.7 13.4h7.6M8.7 16.4h4.8"/><path d="M15.3 19.4l1.6-1.6M17.2 19.4l1-1" stroke-width="1"/></svg>';

      // ---- geometry: the page at zoom 1 fits the stage whole; x, y are the top-left corner of the paper in the stage
      function natural() { var im = cur.img; return { w: im.naturalWidth || 1200, h: im.naturalHeight || 1703 }; }
      function base() {
        var n = natural(), sw = cur.stage.clientWidth, sh = cur.stage.clientHeight;
        return Math.max(0.01, Math.min(sw / n.w, sh / n.h));
      }
      function clamp() {
        var n = natural(), k = base() * cur.z, w = n.w * k, h = n.h * k, sw = cur.stage.clientWidth, sh = cur.stage.clientHeight;
        cur.x = w <= sw ? (sw - w) / 2 : Math.min(0, Math.max(sw - w, cur.x));
        cur.y = h <= sh ? (sh - h) / 2 : Math.min(0, Math.max(sh - h, cur.y));
        cur.w = w; cur.h = h;
      }
      function paint(smooth) {
        if (!cur) return;
        clamp();
        var im = cur.img;
        im.style.transition = smooth && !reduced() ? 'transform 0.22s ease-out' : 'none';
        im.style.width = Math.round(natural().w) + 'px'; im.style.height = Math.round(natural().h) + 'px';
        im.style.transform = 'translate(' + cur.x.toFixed(1) + 'px,' + cur.y.toFixed(1) + 'px) scale(' + (base() * cur.z).toFixed(5) + ')';
        cur.root.classList.toggle('is-zoomed', cur.z > 1.001);
        var fit = cur.root.querySelector('.jpv-fit'), out = cur.root.querySelector('.jpv-out'), inn = cur.root.querySelector('.jpv-in');
        if (fit) fit.disabled = cur.z <= 1.001;
        if (out) out.disabled = cur.z <= 1.001;
        if (inn) inn.disabled = cur.z >= MAX - 0.001;
      }
      // zoom to z keeping the stage point (px, py) on the same spot of the paper
      function zoomTo(z, px, py, smooth) {
        if (!cur) return;
        z = Math.max(1, Math.min(MAX, z));
        if (px == null) { px = cur.stage.clientWidth / 2; py = cur.stage.clientHeight / 2; }
        var r = z / cur.z;
        cur.x = px - (px - cur.x) * r; cur.y = py - (py - cur.y) * r; cur.z = z;
        paint(smooth);
      }
      function fit(smooth) { if (!cur) return; cur.z = 1; cur.x = 0; cur.y = 0; paint(smooth); }
      function local(e) { var b = cur.stage.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }

      function showFace(i) {
        if (!cur || !cur.faces[i]) return;
        cur.i = i;
        var f = cur.faces[i];
        cur.img.alt = 'The printed page ' + f.title;
        if (cur.img.getAttribute('src') !== f.src) { cur.img.src = f.src; }
        var title = cur.root.querySelector('.jpv-name');
        if (title) title.textContent = '“' + f.title + '”';
        cur.root.setAttribute('aria-label', 'Your journal: the page ' + f.title);
        Array.prototype.forEach.call(cur.root.querySelectorAll('.jpv-face'), function (b, k) {
          b.classList.toggle('is-on', k === i); b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1;
        });
        fit(false);
      }

      function focusables() {
        return Array.prototype.filter.call(cur.root.querySelectorAll('button, [tabindex]'), function (b) { return !b.disabled && b.tabIndex >= 0 && b.offsetParent !== null; });
      }

      function close() {
        if (!cur) return;
        var c = cur; cur = null;
        window.removeEventListener('resize', c.onResize);
        document.documentElement.style.overflow = c.htmlOverflow;
        c.root.remove();
        if (c.back && c.back.focus && document.contains(c.back)) { try { c.back.focus({ preventScroll: true }); } catch (e) {} }
        if (typeof c.onClose === 'function') { try { c.onClose(); } catch (e) {} }
      }

      function open(o) {
        o = o || {};
        var faces = (o.faces || []).filter(function (f) { return f && f.src; });
        if (!faces.length) return null;
        var back = o.from && o.from.getClientRects && o.from.getClientRects().length ? o.from : document.activeElement;   // (a hidden copy cannot take the focus back)
        if (cur) close();
        var root = document.createElement('div');
        root.className = 'journal-page-viewer' + (faces.length > 1 ? ' has-faces' : '');
        root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
        var tabs = faces.length > 1 ? '<div class="jpv-faces" role="tablist" aria-label="The faces of the sheet">' + faces.map(function (f, k) {
          return '<button type="button" class="jpv-face" role="tab" data-i="' + k + '">' + esc(f.label || f.title) + '</button>';
        }).join('<span class="jpv-dot" aria-hidden="true">·</span>') + '</div>' : '';
        root.innerHTML = '<div class="jpv-bar">'
          + '<div class="jpv-title">' + ICON + '<span class="jpv-kicker">Your journal</span><span class="jpv-name"></span></div>'
          + tabs
          + '<div class="jpv-tools">'
          + '<button type="button" class="jpv-tool jpv-out" aria-label="Look less close">−</button>'
          + '<button type="button" class="jpv-tool jpv-fit" aria-label="Fit the whole page on the screen">Fit</button>'
          + '<button type="button" class="jpv-tool jpv-in" aria-label="Look closer">+</button>'
          + '<button type="button" class="jpv-close" aria-label="Close the page">✕ Close</button></div></div>'
          + '<div class="jpv-stage"><img class="jpv-page" draggable="false" decoding="async" alt=""></div>'
          + '<div class="jpv-tip">' + esc(o.tip || 'Pinch or double-tap to look closer, drag to move the paper. The paper in your hands is the real one.') + '</div>';
        document.body.appendChild(root);
        cur = { root: root, stage: root.querySelector('.jpv-stage'), img: root.querySelector('.jpv-page'), faces: faces, i: 0, z: 1, x: 0, y: 0, w: 0, h: 0,
          back: back, onClose: o.onClose, pointers: {}, pinch: null, drag: null, moved: false, lastTap: 0, htmlOverflow: document.documentElement.style.overflow };
        var me = cur;
        document.documentElement.style.overflow = 'hidden';
        me.img.addEventListener('load', function () { if (cur === me) fit(false); });
        me.onResize = function () { if (cur === me) paint(false); };
        window.addEventListener('resize', me.onResize);

        root.querySelector('.jpv-close').addEventListener('click', close);
        root.querySelector('.jpv-fit').addEventListener('click', function () { fit(true); });
        root.querySelector('.jpv-in').addEventListener('click', function () { zoomTo(me.z * STEP, null, null, true); });
        root.querySelector('.jpv-out').addEventListener('click', function () { zoomTo(me.z / STEP, null, null, true); });
        Array.prototype.forEach.call(root.querySelectorAll('.jpv-face'), function (b) {
          b.addEventListener('click', function () { showFace(+b.getAttribute('data-i')); });
        });
        // a tap beside the paper (on the dark) closes; a tap on the paper does not
        root.addEventListener('click', function (e) {
          if (me.moved) { me.moved = false; return; }
          if (!(e.target === root || e.target === me.stage || e.target.classList.contains('jpv-tip'))) return;
          // (the stage holds the pointer while it is pressed, so a tap on the paper arrives here as a click on the stage: ask where it fell)
          var r = me.img.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
          close();
        });
        me.stage.addEventListener('wheel', function (e) {
          e.preventDefault();
          var p = local(e), d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
          zoomTo(me.z * Math.exp(-d * (e.ctrlKey ? 0.01 : 0.0018)), p.x, p.y, false);
        }, { passive: false });
        root.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });   // the Hub behind never scrolls

        // pointers: one finger (or the mouse) drags the zoomed paper, two pinch; a double tap toggles close / whole
        me.stage.addEventListener('pointerdown', function (e) {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          me.pointers[e.pointerId] = local(e);
          try { me.stage.setPointerCapture(e.pointerId); } catch (err) {}
          var ids = Object.keys(me.pointers);
          if (ids.length === 2) {
            var a = me.pointers[ids[0]], b = me.pointers[ids[1]];
            me.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: me.z, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
            me.drag = null;
          } else if (ids.length === 1) {
            var p = me.pointers[ids[0]];
            me.drag = { x: p.x, y: p.y, ox: me.x, oy: me.y, t: Date.now() };
            me.moved = false;
          }
        });
        me.stage.addEventListener('pointermove', function (e) {
          if (!me.pointers[e.pointerId]) return;
          me.pointers[e.pointerId] = local(e);
          var ids = Object.keys(me.pointers);
          if (me.pinch && ids.length >= 2) {
            var a = me.pointers[ids[0]], b = me.pointers[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
            var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            me.x += mx - me.pinch.mx; me.y += my - me.pinch.my; me.pinch.mx = mx; me.pinch.my = my;   // two fingers also move the paper
            zoomTo(me.pinch.z * d / me.pinch.d, mx, my, false);
            me.moved = true;
          } else if (me.drag) {
            var p = me.pointers[e.pointerId], dx = p.x - me.drag.x, dy = p.y - me.drag.y;
            if (Math.abs(dx) + Math.abs(dy) > 6) me.moved = true;
            if (me.z > 1.001) { me.x = me.drag.ox + dx; me.y = me.drag.oy + dy; paint(false); }
          }
        });
        function lift(e) {
          if (!me.pointers[e.pointerId]) return;
          var p = me.pointers[e.pointerId];
          delete me.pointers[e.pointerId];
          var left = Object.keys(me.pointers);
          if (me.pinch) {
            if (left.length < 2) me.pinch = null;
            if (left.length === 1) { var q = me.pointers[left[0]]; me.drag = { x: q.x, y: q.y, ox: me.x, oy: me.y, t: Date.now() }; }
            return;
          }
          if (!me.drag) return;
          var wasTap = !me.moved && Date.now() - me.drag.t < 350;
          me.drag = null;
          if (!wasTap || e.type === 'pointercancel') return;
          var now = Date.now();
          if (now - me.lastTap < 320) {   // the double tap: closer where she tapped, or the whole page again
            me.lastTap = 0; me.moved = true;   // (the click that follows must not close the viewer)
            if (me.z > 1.001) fit(true); else zoomTo(2.5, p.x, p.y, true);
          } else me.lastTap = now;
        }
        me.stage.addEventListener('pointerup', lift);
        me.stage.addEventListener('pointercancel', lift);

        showFace(Math.max(0, Math.min(faces.length - 1, o.start | 0)));
        var c = root.querySelector('.jpv-close'); if (c) c.focus({ preventScroll: true });
        return root;
      }

      // The keyboard belongs to the page while it is open: Escape closes it and never reaches the room (window capture
      // runs before every listener of the document), Tab stays inside, + − 0 and the arrows zoom and move the paper.
      function keys(e) {
        if (!cur) return;
        e.stopImmediatePropagation();
        if (e.type !== 'keydown') return;
        var k = e.key;
        if (k === 'Escape') { e.preventDefault(); close(); return; }
        if (k === 'Tab') {
          var f = focusables(); if (!f.length) return;
          var i = f.indexOf(document.activeElement);
          if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && (i < 0 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
          return;
        }
        if (k === '+' || k === '=') { e.preventDefault(); zoomTo(cur.z * STEP, null, null, true); return; }
        if (k === '-' || k === '_') { e.preventDefault(); zoomTo(cur.z / STEP, null, null, true); return; }
        if (k === '0') { e.preventDefault(); fit(true); return; }
        var tab = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('jpv-face');
        if (tab && (k === 'ArrowLeft' || k === 'ArrowRight')) {
          e.preventDefault();
          var n = (cur.i + (k === 'ArrowRight' ? 1 : cur.faces.length - 1)) % cur.faces.length;
          showFace(n); var t = cur.root.querySelectorAll('.jpv-face')[n]; if (t) t.focus();
          return;
        }
        var mv = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[k];
        if (mv && cur.z > 1.001) { e.preventDefault(); cur.x += mv[0]; cur.y += mv[1]; paint(true); }
      }
      window.addEventListener('keydown', keys, true);
      window.addEventListener('keyup', keys, true);
      // the focus never leaves the page for the room underneath
      document.addEventListener('focusin', function (e) {
        if (cur && !cur.root.contains(e.target)) { var c = cur.root.querySelector('.jpv-close'); if (c) c.focus({ preventScroll: true }); }
      }, true);

      return {
        open: open, close: close,
        isOpen: function () { return !!cur; },
        state: function () { return cur ? { face: cur.i, faces: cur.faces.length, zoom: +cur.z.toFixed(3), x: Math.round(cur.x), y: Math.round(cur.y), w: Math.round(cur.w), h: Math.round(cur.h),
          stage: { w: cur.stage.clientWidth, h: cur.stage.clientHeight }, src: cur.img.getAttribute('src') } : null; }
      };
    })();
