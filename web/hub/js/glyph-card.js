/* The Order's 26 glyphs, one source for the web (drawings from assets/general/glyphs/ecl-*.svg). The Stage Path and Tower I
   grant theirs with a key (A-39: W in Station 20 … M in Station 27, then A E O T); the earlier ones are known from the room
   that taught them (ROOM below). .owned('K') answers both; .road is the order she meets them; .letters the 26.
   window.EclipseGlyphCard.grant('U', 's23') records it and shows the card "A new glyph" for a few seconds;
   .html('U') gives the same figure for a reward screen; .svg('U') the bare drawing; .has('U') / .list() the record.
   Only the drawing and its plain letter are ever shown: never a number (Rule 9). */
(function () {
  'use strict';
  const D = 'stroke="currentColor"';
  const ART = {
    W: '<path d="M6 22 L15 50 L24 28 L33 50 L42 22" ' + D + ' stroke-width="2.2" fill="none"/><circle cx="6" cy="22" r="2.5" fill="currentColor"/><circle cx="24" cy="28" r="3" fill="currentColor"/><circle cx="42" cy="22" r="2.5" fill="currentColor"/>',
    N: '<circle cx="24" cy="32" r="16" ' + D + ' stroke-width="2" fill="none"/><line x1="10" y1="18" x2="38" y2="46" ' + D + ' stroke-width="2.2"/><circle cx="10" cy="18" r="3.5" fill="currentColor"/><circle cx="38" cy="46" r="3.5" fill="currentColor"/>',
    S: '<path d="M36 14 Q10 22 24 32 Q38 42 12 50" ' + D + ' stroke-width="2.5" fill="none"/><circle cx="36" cy="14" r="3.5" fill="currentColor"/><circle cx="12" cy="50" r="3.5" fill="currentColor"/><circle cx="24" cy="32" r="2.5" fill="currentColor"/>',
    U: '<path d="M8 22 Q24 54 40 22" ' + D + ' stroke-width="2.5" fill="none"/><line x1="16" y1="14" x2="16" y2="32" ' + D + ' stroke-width="1.8"/><line x1="24" y1="10" x2="24" y2="40" ' + D + ' stroke-width="2"/><line x1="32" y1="14" x2="32" y2="32" ' + D + ' stroke-width="1.8"/><circle cx="24" cy="10" r="2.5" fill="currentColor"/>',
    Y: '<path d="M12 16 A16 16 0 0 1 36 28" ' + D + ' stroke-width="2.5" fill="none"/><line x1="24" y1="28" x2="24" y2="54" ' + D + ' stroke-width="2.5"/><line x1="14" y1="42" x2="34" y2="42" ' + D + ' stroke-width="2"/><circle cx="12" cy="16" r="3" fill="currentColor"/><circle cx="36" cy="28" r="3" fill="currentColor"/><circle cx="24" cy="54" r="3" fill="currentColor"/>',
    L: '<path d="M14 12 L14 50 L38 50" ' + D + ' stroke-width="2.5" fill="none"/><line x1="14" y1="26" x2="28" y2="26" ' + D + ' stroke-width="1.8"/><line x1="14" y1="38" x2="34" y2="38" ' + D + ' stroke-width="1.8"/><circle cx="38" cy="50" r="3.5" fill="currentColor"/><circle cx="14" cy="12" r="3.5" fill="currentColor"/>',
    H: '<line x1="12" y1="10" x2="12" y2="54" ' + D + ' stroke-width="2.5"/><line x1="36" y1="10" x2="36" y2="54" ' + D + ' stroke-width="2.5"/><circle cx="24" cy="32" r="8" ' + D + ' stroke-width="2" fill="none"/><circle cx="24" cy="32" r="3" fill="currentColor"/>',
    M: '<path d="M8 50 Q16 14 24 34 Q32 14 40 50" ' + D + ' stroke-width="2.2" fill="none"/><circle cx="16" cy="20" r="3" fill="currentColor"/><circle cx="32" cy="20" r="3" fill="currentColor"/><circle cx="24" cy="46" r="3" fill="currentColor"/>',
    A: '<polygon points="24,10 8,52 40,52" ' + D + ' stroke-width="2.2" fill="none"/><line x1="24" y1="10" x2="24" y2="44" ' + D + ' stroke-width="2"/><circle cx="24" cy="44" r="3.5" fill="currentColor"/><circle cx="24" cy="10" r="2.5" fill="currentColor"/>',
    E: '<circle cx="24" cy="32" r="14" ' + D + ' stroke-width="2" fill="none"/><line x1="6" y1="20" x2="42" y2="20" ' + D + ' stroke-width="2"/><line x1="6" y1="44" x2="42" y2="44" ' + D + ' stroke-width="2"/><circle cx="24" cy="32" r="4" fill="currentColor"/>',
    O: '<circle cx="24" cy="32" r="15" ' + D + ' stroke-width="2.5" fill="none"/><circle cx="24" cy="32" r="7" fill="currentColor"/><line x1="24" y1="8" x2="24" y2="13" ' + D + ' stroke-width="2.5"/><line x1="24" y1="51" x2="24" y2="56" ' + D + ' stroke-width="2.5"/><line x1="0" y1="32" x2="5" y2="32" ' + D + ' stroke-width="2.5"/><line x1="43" y1="32" x2="48" y2="32" ' + D + ' stroke-width="2.5"/>',
    T: '<line x1="24" y1="8" x2="24" y2="56" ' + D + ' stroke-width="2.5"/><line x1="10" y1="18" x2="38" y2="18" ' + D + ' stroke-width="2.2"/><ellipse cx="24" cy="34" rx="10" ry="4" ' + D + ' stroke-width="1.8" fill="none"/><circle cx="24" cy="56" r="3.5" fill="currentColor"/>',
    // The other 14 (14-12-2026): the same reference drawings (assets/general/glyphs/ecl-*.svg), so the web has one source for all 26
    B: '<line x1="24" y1="8" x2="24" y2="56" ' + D + ' stroke-width="2.5"/><path d="M24 16 Q10 24 24 32 Q10 40 24 48" ' + D + ' stroke-width="2" fill="none"/><path d="M24 16 Q38 24 24 32 Q38 40 24 48" ' + D + ' stroke-width="2" fill="none"/><circle cx="24" cy="32" r="3" fill="currentColor"/>',
    C: '<path d="M38 18 A16 16 0 0 0 14 32 A16 16 0 0 0 38 46" ' + D + ' stroke-width="2.5" fill="none"/><circle cx="26" cy="32" r="4" ' + D + ' stroke-width="1.8" fill="none"/><circle cx="10" cy="32" r="2.5" fill="currentColor"/>',
    D: '<line x1="34" y1="10" x2="34" y2="54" ' + D + ' stroke-width="2.5"/><path d="M34 16 Q12 24 34 32 Q12 40 34 48" ' + D + ' stroke-width="2" fill="none"/><circle cx="34" cy="32" r="3" fill="currentColor"/><circle cx="18" cy="32" r="2.5" fill="currentColor"/>',
    F: '<path d="M12 20 L36 20 L28 50 L20 50 Z" ' + D + ' stroke-width="2" fill="none"/><line x1="6" y1="20" x2="42" y2="20" ' + D + ' stroke-width="2"/><circle cx="24" cy="10" r="3" fill="currentColor"/><circle cx="24" cy="35" r="3" fill="currentColor"/>',
    G: '<circle cx="24" cy="32" r="18" ' + D + ' stroke-width="2" fill="none"/><path d="M24 14 A9 9 0 0 1 24 32 A9 9 0 0 0 24 50" ' + D + ' stroke-width="2.5" fill="none"/><circle cx="24" cy="14" r="2.5" fill="currentColor"/><circle cx="24" cy="50" r="2.5" fill="currentColor"/>',
    I: '<line x1="24" y1="8" x2="24" y2="56" ' + D + ' stroke-width="2.5"/><ellipse cx="24" cy="22" rx="14" ry="5" ' + D + ' stroke-width="1.8" fill="none"/><ellipse cx="24" cy="42" rx="14" ry="5" ' + D + ' stroke-width="1.8" fill="none"/><circle cx="24" cy="32" r="3" fill="currentColor"/>',
    J: '<path d="M34 16 Q14 20 14 36 Q14 52 28 52 Q36 52 36 42" ' + D + ' stroke-width="2.2" fill="none"/><polygon points="24,8 28,12 24,16 20,12" fill="currentColor"/><line x1="10" y1="26" x2="38" y2="26" ' + D + ' stroke-width="1.8"/>',
    K: '<polygon points="12,14 36,14 24,32" ' + D + ' stroke-width="2" fill="none"/><polygon points="12,50 36,50 24,32" ' + D + ' stroke-width="2" fill="none"/><circle cx="24" cy="32" r="3.5" fill="currentColor"/>',
    P: '<circle cx="24" cy="20" r="11" ' + D + ' stroke-width="2.2" fill="none"/><line x1="24" y1="31" x2="24" y2="56" ' + D + ' stroke-width="2.5"/><circle cx="24" cy="20" r="4" fill="currentColor"/><circle cx="24" cy="56" r="3.5" fill="currentColor"/>',
    Q: '<circle cx="20" cy="26" r="13" ' + D + ' stroke-width="2.2" fill="none"/><circle cx="20" cy="26" r="5" fill="currentColor"/><path d="M30 36 L44 50 M24 40 L36 52 M36 30 L46 40" ' + D + ' stroke-width="2"/>',
    R: '<polygon points="24,12 36,32 24,52 12,32" ' + D + ' stroke-width="2" fill="none"/><line x1="12" y1="32" x2="36" y2="32" ' + D + ' stroke-width="2"/><line x1="24" y1="12" x2="24" y2="52" ' + D + ' stroke-width="2"/><circle cx="24" cy="32" r="4" fill="currentColor"/>',
    V: '<path d="M10 16 L24 50 L38 16" ' + D + ' stroke-width="2.5" fill="none"/><line x1="14" y1="28" x2="34" y2="28" ' + D + ' stroke-width="2"/><circle cx="24" cy="50" r="3.5" fill="currentColor"/><circle cx="24" cy="20" r="3" fill="currentColor"/>',
    X: '<line x1="12" y1="16" x2="36" y2="48" ' + D + ' stroke-width="2"/><line x1="36" y1="16" x2="12" y2="48" ' + D + ' stroke-width="2"/><circle cx="24" cy="32" r="8" ' + D + ' stroke-width="1.8" fill="none"/><circle cx="24" cy="32" r="3" fill="currentColor"/>',
    Z: '<path d="M12 18 L36 18 L12 46 L36 46" ' + D + ' stroke-width="2.2" fill="none"/><circle cx="24" cy="32" r="4" fill="currentColor"/><circle cx="12" cy="18" r="2.5" fill="currentColor"/><circle cx="36" cy="46" r="2.5" fill="currentColor"/>',
  };
  const KEY = (l) => 'order_glyph_' + l.toLowerCase();
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } };
  const up = (l) => String(l || '').trim().toUpperCase();

  function svg(letter, color) {
    const l = up(letter);
    if (!ART[l]) return '';
    return '<svg viewBox="0 0 48 64" style="color:' + (color || '#ffe9d6') + '" fill="none" aria-hidden="true">' + ART[l] + '</svg>';
  }
  function html(letter, color) {
    const l = up(letter);
    if (!ART[l]) return '';
    return '<figure class="rw-glyph" aria-label="The glyph of the letter ' + l + ' in the Order\'s secret alphabet equals the letter ' + l + '">'
      + '<div class="rw-seal" aria-hidden="true">' + svg(l, color) + '</div>'
      + '<figcaption><span>Glyph</span><u>=</u><i class="rw-letter">' + l + '</i></figcaption></figure>';
  }

  let styled = false;
  function style() {
    if (styled) return; styled = true;
    const s = document.createElement('style');
    s.textContent = ''
      + '.egc-card{position:fixed;left:50%;top:max(18px,env(safe-area-inset-top));z-index:100050;transform:translate(-50%,-24px);opacity:0;'
      + 'display:flex;align-items:center;gap:14px;min-width:min(340px,calc(100vw - 32px));max-width:calc(100vw - 32px);padding:12px 18px 12px 14px;'
      + 'border-radius:18px;background:radial-gradient(120% 140% at 0% 0%,rgba(92,58,20,.96),rgba(26,16,8,.97));border:1.5px solid rgba(253,230,138,.55);'
      + 'box-shadow:0 18px 48px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.4) inset;color:#fbeed2;cursor:pointer;transition:transform .5s cubic-bezier(.2,.9,.25,1.2),opacity .45s ease}'
      + '.egc-card.is-on{transform:translate(-50%,0);opacity:1}'
      + '.egc-seal{flex:none;width:58px;height:74px;display:grid;place-items:center;border-radius:12px;background:rgba(0,0,0,.35);border:1px solid rgba(253,230,138,.35)}'
      + '.egc-seal svg{width:40px;height:54px;filter:drop-shadow(0 0 6px rgba(255,214,140,.65))}'
      + '.egc-card.is-on .egc-seal svg{animation:egc-glow 2.4s ease-in-out 1}'
      + '.egc-text{display:flex;flex-direction:column;gap:2px;min-width:0}'
      + '.egc-kicker{font:700 .7rem "Cinzel",serif;letter-spacing:.22em;text-transform:uppercase;color:#f3d9a8}'
      + '.egc-title{font:700 1.15rem "Cinzel",serif;color:#fff3d6}'
      + '.egc-line{font:400 .92rem/1.35 "EB Garamond","Georgia",serif;color:#ecd9b4}'
      + '@keyframes egc-glow{0%{transform:scale(.6);opacity:0}40%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}'
      // on a phone it rises from the foot, smaller, so the room's header and its close button stay in sight (a tap sends it away)
      + '@media (max-width:760px){.egc-card{pointer-events:none;top:auto;bottom:max(14px,env(safe-area-inset-bottom));transform:translate(-50%,24px);min-width:0;gap:10px;padding:8px 14px 8px 9px;border-radius:14px}'
      + '.egc-card.is-on{transform:translate(-50%,0)}.egc-seal{width:42px;height:54px;border-radius:9px}.egc-seal svg{width:29px;height:39px}.egc-title{font-size:.98rem}.egc-line{font-size:.82rem}}'
      + '@media (prefers-reduced-motion: reduce){.egc-card{transition:opacity .2s}.egc-card.is-on .egc-seal svg{animation:none}}';
    document.head.appendChild(s);
  }

  let current = null;
  function hide() {
    const c = current; current = null;
    if (!c) return;
    c.classList.remove('is-on');
    setTimeout(() => c.remove(), 500);
  }
  function show(l, waited) {
    // a film is playing: the card waits for it to end (up to a minute), so it never covers the film's header
    if ((waited || 0) < 120 && document.querySelector('.chasm3d-stage.is-cine')) { setTimeout(() => show(l, (waited || 0) + 1), 500); return; }
    style();
    hide();
    const c = document.createElement('div');
    c.className = 'egc-card';
    c.setAttribute('role', 'status');
    c.setAttribute('aria-live', 'polite');
    c.dataset.glyph = l;
    c.innerHTML = '<div class="egc-seal">' + svg(l) + '</div><div class="egc-text"><div class="egc-kicker">A new glyph</div>'
      + '<div class="egc-title">Glyph = ' + l + '</div><div class="egc-line">One more letter of the Order\'s alphabet, into your Cipher Ledger.</div></div>';
    c.addEventListener('click', hide);
    document.body.appendChild(c);
    current = c;
    requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('is-on')));
    setTimeout(() => { if (current === c) hide(); }, window.matchMedia && window.matchMedia('(max-width: 760px)').matches ? 5000 : 7000);
  }

  function grant(letter, station) {
    const l = up(letter);
    if (!ART[l]) return false;
    const first = !get(KEY(l));
    if (first) put(KEY(l), String(station || '1'));
    try { window.dispatchEvent(new CustomEvent('eclipse:glyph', { detail: { letter: l, station: station || null, first } })); } catch (e) { /* old browser */ }
    if (first) show(l);
    return first;
  }

  // ---- A card owed (the Operator, 14-12-2026): the S25 reward only named the glyph L in a line of text, so the next time
  // Silvia opens the Hub (gate open, nothing else on screen) a card shows it large, once, so she can copy it into her
  // journal. "I wrote it in my journal" also marks it noted (order_glyph_<x>_noted), for the glyph page of the Ledger.
  const OWED = ['L'];
  const SEEN = (l) => 'order_glyph_' + l.toLowerCase() + '_card';
  const NOTED = (l) => 'order_glyph_' + l.toLowerCase() + '_noted';
  function owed() { return OWED.filter((l) => !!get(KEY(l)) && !get(SEEN(l))); }
  function busy() {
    if (typeof window.__gateIsOpen === 'function' && !window.__gateIsOpen()) return true;
    if (document.querySelector('.previously-overlay, .egc-owed')) return true;
    const open = Array.prototype.some.call(document.querySelectorAll('[role="dialog"], .modal, .modal-overlay, .chasm3d-stage, .rw-overlay'), (m) => {
      const cs = getComputedStyle(m); return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0' && m.getClientRects().length > 0;
    });
    return open;
  }
  function owedStyle() {
    if (document.getElementById('egc-owed-style')) return;
    const s = document.createElement('style'); s.id = 'egc-owed-style';
    s.textContent = ''
      + '.egc-owed{position:fixed;inset:0;z-index:100060;display:grid;place-items:center;padding:20px;background:rgba(8,5,2,.72);backdrop-filter:blur(3px);opacity:0;transition:opacity .4s ease}'
      + '.egc-owed.is-on{opacity:1}'
      + '.egc-owed-card{width:min(380px,100%);padding:26px 24px 22px;border-radius:22px;text-align:center;color:#fbeed2;'
      + 'background:radial-gradient(120% 120% at 50% 0%,rgba(92,58,20,.98),rgba(26,16,8,.98));border:1.5px solid rgba(253,230,138,.55);box-shadow:0 24px 60px rgba(0,0,0,.6);'
      + 'transform:translateY(18px) scale(.96);transition:transform .55s cubic-bezier(.2,.9,.25,1.2)}'
      + '.egc-owed.is-on .egc-owed-card{transform:none}'
      + '.egc-owed-kicker{font:700 .72rem "Cinzel",serif;letter-spacing:.24em;text-transform:uppercase;color:#f3d9a8}'
      + '.egc-owed-seal{width:132px;height:170px;margin:16px auto 12px;display:grid;place-items:center;border-radius:18px;background:rgba(0,0,0,.35);border:1px solid rgba(253,230,138,.4)}'
      + '.egc-owed-seal svg{width:92px;height:122px;filter:drop-shadow(0 0 10px rgba(255,214,140,.7))}'
      + '.egc-owed.is-on .egc-owed-seal svg{animation:egc-glow 2.4s ease-in-out 1}'
      + '.egc-owed-title{font:700 1.6rem "Cinzel",serif;color:#fff3d6}'
      + '.egc-owed-line{margin:8px 0 18px;font:400 1.02rem/1.4 "EB Garamond","Georgia",serif;color:#ecd9b4}'
      + '.egc-owed-btn{display:block;width:100%;padding:12px 16px;border-radius:12px;border:1px solid #fbbf24;background:rgba(251,191,36,.2);color:#fde68a;font:700 .86rem "Cinzel",serif;letter-spacing:.08em;cursor:pointer}'
      + '.egc-owed-later{margin-top:10px;background:none;border:0;color:#d6c3a0;font:400 .9rem "EB Garamond",serif;text-decoration:underline;cursor:pointer}'
      + '@keyframes egc-glow{0%{transform:scale(.6);opacity:0}40%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}'
      + '@media (prefers-reduced-motion: reduce){.egc-owed,.egc-owed-card{transition:none}.egc-owed.is-on .egc-owed-seal svg{animation:none}}';
    document.head.appendChild(s);
  }
  function showOwed(l) {
    owedStyle();
    const o = document.createElement('div');
    o.className = 'egc-owed'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-labelledby', 'egc-owed-title');
    o.dataset.glyph = l;
    o.innerHTML = '<div class="egc-owed-card"><div class="egc-owed-kicker">A new glyph · The Shadow Theatre</div>'
      + '<div class="egc-owed-seal">' + svg(l) + '</div>'
      + '<div class="egc-owed-title" id="egc-owed-title">Glyph = ' + l + '</div>'
      + '<div class="egc-owed-line">Won in the theatre, behind the linen. Copy it into your journal, beside your Cipher Ledger.</div>'
      + '<button type="button" class="egc-owed-btn">✎ I wrote it in my journal</button>'
      + '<button type="button" class="egc-owed-later">Later</button></div>';
    const close = (noted) => {
      put(SEEN(l), 'seen');
      if (noted) put(NOTED(l), 'true');
      try { window.dispatchEvent(new CustomEvent('eclipse:glyph-noted', { detail: { letter: l, noted: !!noted } })); } catch (e) { /* old browser */ }
      o.classList.remove('is-on'); setTimeout(() => { o.remove(); next(); }, 420);
    };
    o.querySelector('.egc-owed-btn').addEventListener('click', () => close(true));
    o.querySelector('.egc-owed-later').addEventListener('click', () => close(false));
    document.body.appendChild(o);
    requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add('is-on')));
    setTimeout(() => { try { o.querySelector('.egc-owed-btn').focus(); } catch (e) { /* */ } }, 300);
  }
  let tries = 0;
  function next() {
    const list = owed();
    if (!list.length) return;
    if (busy()) { if (++tries < 400) setTimeout(next, 1500); return; }
    showOwed(list[0]);
  }
  function arrive() {
    let wd = false; try { wd = navigator.webdriver === true && !window.__eclipseGlyphOwedOn; } catch (e) { /* */ }
    if (wd) return;
    setTimeout(next, 4500);
  }
  if (document.readyState === 'complete') arrive(); else window.addEventListener('load', arrive);

  // The glyphs taught before the Stage Path have no key of their own: the room's win is the proof (INVENTORY §1)
  const ROOM = {
    D: 'order_flower_completed', C: 'order_flower_completed', P: 'order_matrix_completed', K: 'order_zodiac_completed',
    V: 'order_midnight_completed', B: 'order_cipher_completed', G: 'order_cipher_completed', F: 'order_cipher_completed',
    X: 'order_whispering_chasm_completed', R: 'order_whispering_chasm_completed', Q: 'order_salt_playa_completed',
    Z: 'order_desert_lexicon_completed', I: 'order_oracle_horizon_completed', J: 'order_oracle_horizon_completed'
  };
  // The road: the order the rooms give them (S03 … S31)
  const ROAD = ['D', 'C', 'P', 'K', 'V', 'B', 'G', 'F', 'X', 'R', 'Q', 'Z', 'I', 'J', 'W', 'N', 'S', 'U', 'Y', 'L', 'H', 'M', 'A', 'E', 'O', 'T'];
  function owned(letter) {
    const l = up(letter);
    if (!ART[l]) return false;
    if (get(KEY(l))) return true;
    if (l === 'V' && get('order_cipher_completed') === 'true') return true;
    return !!ROOM[l] && get(ROOM[l]) === 'true';
  }

  window.EclipseGlyphCard = {
    grant, svg, html, hide, owed, showOwed, checkOwed: () => { tries = 0; next(); },
    noted: (l) => get(NOTED(up(l))) === 'true',
    setNoted: (l, v) => put(NOTED(up(l)), v ? 'true' : ''),
    has: (l) => !!get(KEY(up(l))),
    list: () => Object.keys(ART).filter((l) => !!get(KEY(l))),
    owned,
    road: ROAD.slice(),
    letters: Object.keys(ART).sort()
  };
})();
