    // One brass toolbar in the header of every game (Operator's choice, 21 Nov 2026): the radio, the sound, the fold of the
    // side panel, the full screen and the ✕, in one row, the same size and the same drawing (hub/css/game-toolbar.css).
    // While a game is open the speaker of the ambient sound leaves its corner and joins the row; it goes back when the game closes.
    // Loaded after ambience.js, game-frame.js and game-radio.js, which make the buttons; nothing here changes what they do.
    (function () {
      'use strict';
      function shown(m) { return m.style.display !== 'none' && getComputedStyle(m).display !== 'none'; }
      function setup(modal) {
        var head = modal.querySelector('.chasm-header-bar');
        var tools = head && head.querySelector('.gf-tools');
        if (!tools || head.classList.contains('gt-bar')) return;
        head.classList.add('gt-bar');
        var radio = head.querySelector('.gr-toggle');
        if (radio && radio.parentNode !== tools) tools.insertBefore(radio, tools.firstChild);
        function place() {
          var speaker = document.getElementById('ambience-toggle');
          if (!speaker) return;
          if (shown(modal)) {
            var after = tools.querySelector('.gr-toggle');
            var ref = after ? after.nextSibling : tools.firstChild;
            if (speaker.parentNode !== tools || speaker.previousSibling !== after) tools.insertBefore(speaker, ref);
          } else if (modal.contains(speaker)) {
            document.body.appendChild(speaker);
          }
        }
        new MutationObserver(place).observe(modal, { attributes: true, attributeFilter: ['style', 'class'] });
        // a station that moves the speaker itself (the Chasm, the Playa, the Lexicon) does it as it opens: put it back in the row
        new MutationObserver(function () { if (shown(modal)) place(); }).observe(head, { childList: true });
        place();
      }
      function init() { [].forEach.call(document.querySelectorAll('.chasm-modal-backdrop'), setup); }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
    })();
