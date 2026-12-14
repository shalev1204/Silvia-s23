/* The Order's glyphs, a page of Hermes's notebook inside the Cipher Ledger (#cipher-glyphs-card, the Operator's design C,
   14-12-2026). Every glyph she holds is inked with its letter; tapping one marks it «Written in my journal»
   (EclipseGlyphCard.setNoted). The glyphs still to come are pencilled with «= ?»: no letter, no room, and in road order,
   never alphabetical, so their place gives nothing away. Never a number of the cipher (Rule 9). */
(function () {
  'use strict';
  const grid = document.getElementById('glyph-page-grid');
  const count = document.getElementById('glyph-page-count');
  if (!grid || !count) return;
  const G = () => window.EclipseGlyphCard;
  const INK = '#3b2a14';
  const QUILL = '<svg class="gp-quill" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 3c-6 1-11 6-13 13l-2 5 2-1c1-3 3-5 5-6l-2-1c3-1 6-3 8-6l-2 0c2-1 3-2 4-4z" fill="currentColor"/></svg>';

  function cell(l, held) {
    const g = G();
    if (!held) {
      return '<div class="gp-cell is-missing" role="listitem" aria-label="A glyph not yet in your hands">'
        + '<div class="gp-seal">' + g.svg(l, INK) + '</div><span class="gp-eq">= ?</span></div>';
    }
    const noted = g.noted(l);
    return '<button type="button" class="gp-cell is-held' + (noted ? ' is-noted' : '') + '" role="listitem" data-letter="' + l + '"'
      + ' aria-pressed="' + noted + '" aria-label="Glyph = ' + l + (noted ? '. Written in my journal' : '. Not yet in my journal') + '">'
      + '<div class="gp-seal">' + g.svg(l, INK) + '<span class="gp-blot" aria-hidden="true"></span></div>'
      + '<span class="gp-eq">= ' + l + '</span>'
      + '<span class="gp-noted" aria-hidden="true">' + QUILL + '<i>in my journal</i></span></button>';
  }

  function render() {
    const g = G();
    if (!g || !g.road) return;
    const held = g.road.filter((l) => g.owned(l));
    const missing = g.road.filter((l) => !g.owned(l));
    count.textContent = held.length === g.road.length ? 'All 26 glyphs in your hands.'
      : held.length + ' of ' + g.road.length + ' glyphs in your hands.';
    grid.setAttribute('role', 'list');
    grid.innerHTML = held.map((l) => cell(l, true)).join('') + missing.map((l) => cell(l, false)).join('');
  }

  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.gp-cell.is-held');
    if (!b || !G()) return;
    const l = b.dataset.letter;
    const on = !G().noted(l);
    G().setNoted(l, on);
    b.classList.toggle('is-noted', on);
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', 'Glyph = ' + l + (on ? '. Written in my journal' : '. Not yet in my journal'));
    b.classList.remove('is-blot');
    if (on) { void b.offsetWidth; b.classList.add('is-blot'); }
    try { window.dispatchEvent(new CustomEvent('eclipse:glyph-noted', { detail: { letter: l, noted: on, source: 'page' } })); } catch (err) { /* old browser */ }
  });

  window.addEventListener('eclipse:glyph', render);
  window.addEventListener('eclipse:glyph-noted', (e) => { if (!(e.detail && e.detail.source === 'page')) render(); });
  window.addEventListener('storage', (e) => { if (!e.key || /^order_(glyph_|.*_completed$)/.test(e.key)) render(); });
  new MutationObserver(() => {
    if (document.body.getAttribute('data-active-view') === 'view-cipher') render();
  }).observe(document.body, { attributes: true, attributeFilter: ['data-active-view'] });
  window.EclipseGlyphPage = { render };
  render();
})();
