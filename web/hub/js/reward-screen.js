    // The reward screen of a station (GAME_MASTER_GUIDE A-42), the one Station 20 drew by hand, as a piece any station can use:
    // the rays and sparks, a card with the kicker and the title, on the left what she did (a picture of the puzzle, a word,
    // the numbers of her game), on the right what it gave (the relics on a pedestal of light, opening their cards) and the
    // lines that came with it, then the way on: Hermes on the Field Wire, or stay in the room.
    // Styles: chasm3d-reward / rw-* (the desert's reward screens) and drw-* (hub/css/stations/desert-reward.css).
    //
    //   const rw = EclipseReward.create({ modal, label, onWire, back: () => element, cue });
    //   rw.show({ kicker, title, sub, mapLabel, map, word, stats: [[n, 'one', 'many'], ...], flawless,
    //             relics: [{ id, img, name, desc, isNew }], blocks: [{ label, lines: [...], paper? }], next, wire, stay });
    //   rw.hide(quietly) · rw.isOpen()   (a station's Escape handler asks isOpen() first, and hides it)
    // `map` is trusted markup built by the station; every other text is escaped here.
    window.EclipseReward = (function () {
      'use strict';
      function esc(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }
      function itemCardOpen() {
        var m = document.getElementById('modal-item-acquired');
        return !!m && m.style.display !== 'none';
      }

      function create(opts) {
        var box = null, back = null;
        var isOpen = function () { return !!box && !box.hidden; };

        function build(c) {
          var t = 4.6;   // the lines of the right-hand column come in one after another, after the relics
          var next = function () { var v = t.toFixed(2); t += 0.4; return v; };
          var word = c.word ? c.word.split('').map(function (ch, i) { return '<span class="drw-word" style="--t:' + (2.6 + i * 0.18).toFixed(2) + 's">' + esc(ch) + '</span>'; }).join('') : '';
          var stats = (c.stats || []).map(function (s) { return '<div><b>' + esc(s[0]) + '</b><span>' + esc(s[0] === 1 ? s[1] : s[2]) + '</span></div>'; }).join('');
          var relics = (c.relics || []).map(function (r) {
            return '<button type="button" class="drw-relic' + (r.isNew ? ' is-new' : '') + '" data-relic="' + esc(r.id) + '" aria-label="' + esc(r.name) + ': open the card">'
              + '<span class="drw-pic"><img src="' + esc(r.img) + '" alt="" width="140" height="140"></span>'
              + '<span class="drw-name"><b>' + esc(r.name) + '</b><small>' + esc(r.desc) + '</small></span></button>';
          }).join('');
          var blocks = (c.blocks || []).map(function (b) {
            if (b.paper) {   // the lines written by hand on a card of old paper (b.paper is its picture, blank)
              return '<div class="rw-label drw-label">' + esc(b.label) + '</div><figure class="rw-note" style="--t:' + next() + 's"><img src="' + esc(b.paper) + '" alt="" width="300" height="200">'
                + '<figcaption>' + b.lines.map(function (l) { return '<span>' + esc(l) + '</span>'; }).join('') + '</figcaption></figure>';
            }
            return '<div class="rw-label drw-label">' + esc(b.label) + '</div><ul class="drw-lines">'
              + b.lines.map(function (l) { return '<li style="--t:' + next() + 's">' + esc(l) + '</li>'; }).join('') + '</ul>';
          }).join('');
          return '<div class="rw-rays" aria-hidden="true"></div>'
            + '<div class="rw-sparks" aria-hidden="true">' + Array.from({ length: 18 }, function (_, i) { return '<i style="--a:' + ((i * 360 / 18) | 0) + 'deg;--d:' + (120 + (i % 5) * 36) + 'px;--t:' + (0.9 + (i % 4) * 0.2).toFixed(2) + 's"></i>'; }).join('') + '</div>'
            + '<div class="chasm3d-reward-card">'
            + '<div class="chasm3d-reward-kicker">' + esc(c.kicker) + '</div>'
            + '<h3 class="chasm3d-reward-title">' + esc(c.title) + '</h3>'
            + (c.sub ? '<p class="rw-sub">' + esc(c.sub) + '</p>' : '')
            + '<div class="rw-grid">'
            + '<section class="rw-map" aria-label="' + esc(c.mapLabel || 'What you did') + '">'
            + (c.mapLabel ? '<div class="rw-label">' + esc(c.mapLabel) + '</div>' : '')
            + (c.map || '')
            + (word ? '<div class="drw-words" aria-label="' + esc(c.word) + '">' + word + '</div>' : '')
            + (stats ? '<div class="chasm3d-reward-stats">' + stats + '</div>' : '')
            + (c.flawless ? '<div class="rw-flawless">' + esc(c.flawless) + '</div>' : '')
            + '</section>'
            + '<section class="rw-loot">'
            + (relics ? '<div class="drw-relics">' + relics + '</div>' : '')
            + (c.glyph && window.EclipseGlyphCard ? '<div class="rw-glyphbox"><div class="rw-label">A new glyph</div>' + window.EclipseGlyphCard.html(c.glyph) + '</div>' : '')
            + blocks
            + (c.next ? '<div class="rw-next">' + esc(c.next) + '</div>' : '')
            + '</section></div>'
            + '<div class="chasm3d-reward-actions">'
            + '<button type="button" class="chasm3d-reward-wire">' + esc(c.wire || '📻 Hermes is calling on the Field Wire') + '</button>'
            + '<button type="button" class="chasm3d-btn chasm3d-reward-stay">' + esc(c.stay || 'Stay here') + '</button>'
            + '</div></div>';
        }

        function show(c) {
          var body = opts.modal && opts.modal.querySelector('.chasm3d-body');
          if (!body || opts.modal.style.display === 'none') return false;
          if (!box) {
            box = document.createElement('div');
            box.className = 'chasm3d-reward' + (opts.className ? ' ' + opts.className : '');
            box.setAttribute('role', 'dialog');
            box.setAttribute('aria-label', opts.label || 'Your reward');
            box.hidden = true;
            body.appendChild(box);
            // a tap anywhere but a button skips the slow entrance
            box.addEventListener('pointerdown', function (e) { if (!(e.target.closest && e.target.closest('button'))) box.classList.add('is-fast'); });
            box.addEventListener('click', function (e) {
              var relic = e.target.closest && e.target.closest('[data-relic]');
              if (relic && typeof window.openItemAcquiredModal === 'function') {
                relic.classList.remove('is-new');
                if (opts.onRelic) opts.onRelic(relic.getAttribute('data-relic'));
                window.openItemAcquiredModal({ id: relic.getAttribute('data-relic') });
                return;
              }
              if (e.target.closest && e.target.closest('.chasm3d-reward-wire')) { hide(true); if (opts.onWire) opts.onWire(); return; }
              if (e.target.closest && e.target.closest('.chasm3d-reward-stay')) hide();
            });
          }
          box.innerHTML = build(c);
          if (!isOpen()) back = document.activeElement;
          box.hidden = false;
          box.scrollTop = 0;
          box.classList.remove('is-fast', 'is-on');
          void box.offsetWidth;   // restart the entrance
          box.classList.add('is-on');
          if (opts.cue) opts.cue();
          var go = box.querySelector('.chasm3d-reward-wire');
          if (go) go.focus({ preventScroll: true });
          return true;
        }

        function hide(quietly) {
          if (!isOpen()) return;
          box.hidden = true;
          var to = back; back = null;
          if (quietly) return;
          if (!(to && document.contains(to) && to.offsetParent) && opts.back) to = opts.back();
          if (to && to.focus) to.focus({ preventScroll: true });
        }

        return {
          show: show, hide: hide, isOpen: isOpen,
          // Escape: the item card on top keeps it; otherwise the reward goes away first
          escape: function () { if (!isOpen() || itemCardOpen()) return false; hide(); return true; },
          text: function () { return isOpen() ? box.innerText : ''; }
        };
      }

      return { create: create };
    })();
