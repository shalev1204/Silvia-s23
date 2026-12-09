// The map of Tower I, the return: the dome of the Alpine Observatory seen from the floor, looking straight up.
// Three gores of the dome are the three rooms of the chapter (Stations 29 to 31): dark and frosted until their room is
// won, then lit in gold with their engraving. The slit at the top shows Polaris. When the three are lit, the crown of the
// dome opens on the last place of the journey. Beside it, "The watches of the night": the four places and their state.
//   window.TowerDome.rooms            [{ node, station, room, flag, numeral }]   (also read by peak-watch.js and hub-core.js)
//   window.TowerDome.mount(el)        draws the map into el (again on every call: it is cheap)
//   window.TowerDome.state(node)      'won' | 'open' | 'watch' | 'seal' | 'shut'
//   window.TowerDome.next()           the node she should go to now
//   window.selectPeakStation(node)    the card of that place, and its door if it is open
// Rooms register themselves in window.PEAK_OPENERS[node] (how to open) and window.PEAK_CARDS[node] (their card).
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var ROOMS = [
    { node: 49, station: 29, room: 'The Cold Dome', flag: 'order_cold_dome_completed', numeral: 'I', thumb: './assets/thumbnails/cold_dome_preview.webp' },
    { node: 50, station: 30, room: 'The Burnt Chart', flag: 'order_burnt_chart_completed', numeral: 'II', thumb: './assets/thumbnails/burnt_chart_preview.webp' },
    { node: 51, station: 31, room: 'The Alignment', flag: 'order_alignment_completed', numeral: 'III', thumb: './assets/thumbnails/alignment_preview.webp' },
    { node: 52, station: 32, room: 'The Fourth Door', flag: 'order_fourth_door_completed', numeral: 'IV', thumb: './assets/thumbnails/fourth_door_preview.webp' }
  ];
  var BEFORE = 'order_mirror_stage_completed';   // the chapter opens when the mirror of Tower III is whole
  var PHOTO = './assets/peaks/dome_inside.webp';   // the photograph of the inside of the dome, under the engraved gores
  var ART = { pages: true };                     // printed pages 27A, 28A and 28B are in assets/journal_pages/ (page_27a_cold_dome, page_28a_burnt_chart, page_28b_fourth_door .webp)
  var CX = 350, CY = 350, R0 = 78, R1 = 300;
  var mountEl = null, timer = 0;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function done(k) { return get(k) === 'true'; }
  function tester() { return typeof window.isAdminTester === 'function' && window.isAdminTester(); }
  function open() { return done(BEFORE); }

  function state(node) {
    var i = ROOMS.findIndex(function (r) { return r.node === node; });
    if (i < 0) return 'shut';
    if (done(ROOMS[i].flag)) return 'won';
    if (!done(i ? ROOMS[i - 1].flag : BEFORE)) return 'shut';
    if (node === 49 && window.EclipsePeakWatch && window.EclipsePeakWatch.notSetOut && window.EclipsePeakWatch.notSetOut()) return 'climb';
    if (window.EclipsePeakWatch && window.EclipsePeakWatch.remaining(node)) return 'watch';
    if (window.EclipseSheetSeals && window.EclipseSheetSeals.missing(node)) return 'seal';
    return 'open';
  }
  function next() {
    var r = ROOMS.find(function (x) { return !done(x.flag); });
    return r ? r.node : 52;
  }
  function line(room) {
    var s = state(room.node), last = room.node === 52;
    if (s === 'won') return last ? 'Open' : 'Won';
    if (s === 'climb') return 'Hermes is still at Tower III';
    if (s === 'watch') return (room.node === 49 ? 'Hermes arrives in ' : 'The watch ends in ') + window.EclipsePeakWatch.opensIn(room.node);
    if (s === 'seal') return 'Its seal is on the page';
    if (s === 'open') return last ? 'A lamp is lit below' : 'Hermes is at the door';
    return last ? 'No road down yet' : 'Still dark';
  }

  // ---- drawing
  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  // a long state ("Hermes arrives in 3 h 00 min") would run under the hub of the dome: in the two side gores, past 18 letters
  // it takes two lines (the bottom gore is wide, and its rim is close below)
  function stateLabel(t, s, x) {
    var cut = -1, mid = s.length / 2;
    if (s.length > 18 && Math.abs(x - CX) > 1) for (var k = 0; k < s.length; k++) if (s[k] === ' ' && (cut < 0 || Math.abs(k - mid) < Math.abs(cut - mid))) cut = k;
    if (cut < 0) { t.textContent = s; return; }
    el('tspan', { x: x, dy: 0 }, t).textContent = s.slice(0, cut);
    el('tspan', { x: x, dy: 15 }, t).textContent = s.slice(cut + 1);
  }
  function pt(r, deg) { var a = deg * Math.PI / 180; return [CX + r * Math.sin(a), CY - r * Math.cos(a)]; }
  function f(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
  function sector(a0, a1, r0, r1) {
    return 'M' + f(pt(r1, a0)) + ' A' + r1 + ' ' + r1 + ' 0 0 1 ' + f(pt(r1, a1)) + ' L' + f(pt(r0, a1)) + ' A' + r0 + ' ' + r0 + ' 0 0 0 ' + f(pt(r0, a0)) + ' Z';
  }

  function draw() {
    var wrap = mountEl;
    if (!wrap) return;
    wrap.textContent = '';
    wrap.className = 'td-wrap';
    var fig = document.createElement('div'); fig.className = 'td-figure'; wrap.appendChild(fig);
    var svg = el('svg', { viewBox: '0 0 700 700', 'class': 'td-svg', role: 'group', 'aria-label': 'The dome of the Alpine Observatory, seen from the floor' }, fig);
    var defs = el('defs', {}, svg);

    // Subtle dark sapphire patina for locked/dark sectors & molten amber wash for won sectors so dome_inside.webp shines through
    var gDark = el('radialGradient', { id: 'td-dark', cx: '50%', cy: '45%', r: '60%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#091428', 'stop-opacity': '0.58' }, gDark);
    el('stop', { offset: '0.72', 'stop-color': '#0d1a33', 'stop-opacity': '0.72' }, gDark);
    el('stop', { offset: '1', 'stop-color': '#060c1a', 'stop-opacity': '0.84' }, gDark);

    var gOpen = el('radialGradient', { id: 'td-open', cx: '50%', cy: '45%', r: '60%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#2a4d8f', 'stop-opacity': '0.44' }, gOpen);
    el('stop', { offset: '0.75', 'stop-color': '#13264d', 'stop-opacity': '0.58' }, gOpen);
    el('stop', { offset: '1', 'stop-color': '#091228', 'stop-opacity': '0.76' }, gOpen);

    var gLit = el('radialGradient', { id: 'td-lit', cx: '50%', cy: '48%', r: '65%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#f3c158', 'stop-opacity': '0.32' }, gLit);
    el('stop', { offset: '0.55', 'stop-color': '#9b6d21', 'stop-opacity': '0.38' }, gLit);
    el('stop', { offset: '1', 'stop-color': '#2d1c09', 'stop-opacity': '0.52' }, gLit);

    var gSky = el('linearGradient', { id: 'td-sky', x1: '0%', y1: '0%', x2: '0%', y2: '100%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#183269' }, gSky);
    el('stop', { offset: '0.55', 'stop-color': '#0b1838' }, gSky);
    el('stop', { offset: '1', 'stop-color': '#040814' }, gSky);

    var gBezel = el('linearGradient', { id: 'td-bezel', x1: '0%', y1: '0%', x2: '100%', y2: '100%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#ffe7a8' }, gBezel);
    el('stop', { offset: '0.35', 'stop-color': '#b9903b' }, gBezel);
    el('stop', { offset: '0.7', 'stop-color': '#6e521b' }, gBezel);
    el('stop', { offset: '1', 'stop-color': '#dcb55a' }, gBezel);

    var clip = el('clipPath', { id: 'td-clip' }, defs); el('circle', { cx: CX, cy: CY, r: R1 }, clip);
    var coreClip = el('clipPath', { id: 'td-clip-core' }, defs); el('circle', { cx: CX, cy: CY, r: R0 - 24 }, coreClip);

    // Architectural stone masonry ring + double brushed brass astrolabe rim
    el('circle', { cx: CX, cy: CY, r: R1 + 36, 'class': 'td-wall-outer' }, svg);
    el('circle', { cx: CX, cy: CY, r: R1 + 26, 'class': 'td-wall' }, svg);
    el('circle', { cx: CX, cy: CY, r: R1 + 11, 'class': 'td-rim-outer' }, svg);
    el('circle', { cx: CX, cy: CY, r: R1 + 4, 'class': 'td-rim' }, svg);

    // 72 engraved astrolabe degree ticks (every 5 degrees) + four cardinal markers
    var ticks = el('g', { 'class': 'td-ticks' }, svg);
    for (var deg = 0; deg < 360; deg += 5) {
      var major = deg % 15 === 0;
      var pA = pt(R1 + (major ? 14 : 18), deg), pB = pt(R1 + (major ? 25 : 23), deg);
      el('line', { x1: pA[0].toFixed(1), y1: pA[1].toFixed(1), x2: pB[0].toFixed(1), y2: pB[1].toFixed(1), 'class': major ? 'td-tick-major' : 'td-tick-minor' }, ticks);
    }
    [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(function (card) {
      var cp = pt(R1 + 32, card[1]);
      var ct = el('text', { x: cp[0].toFixed(1), y: (cp[1] + 4).toFixed(1), 'class': 'td-cardinal' + (card[0] === 'N' ? ' is-north' : '') }, svg);
      ct.textContent = card[0];
    });

    // Real riveted copper dome interior photograph, clipped cleanly inside R1
    if (PHOTO) el('image', { href: PHOTO, x: CX - R1, y: CY - R1, width: 2 * R1, height: 2 * R1, 'clip-path': 'url(#td-clip)', preserveAspectRatio: 'xMidYMid slice', 'class': 'td-photo' }, svg);

    // Subtle concentric celestial altitude hairlines inside the dome
    [136, 206, 266].forEach(function (rr) {
      el('circle', { cx: CX, cy: CY, r: rr, 'class': 'td-alt-ring' }, svg);
    });

    var rooms = ROOMS.slice(0, 3), won = 0;
    rooms.forEach(function (room, i) {
      var s = state(room.node), a0 = i * 120 + 2.8, a1 = (i + 1) * 120 - 2.8, mid = i * 120 + 60;
      if (s === 'won') won++;
      var clipId = 'td-clip-lens-' + room.node;
      var lClip = el('clipPath', { id: clipId }, defs);
      el('circle', { cx: 0, cy: 0, r: 46 }, lClip);

      var g = el('g', { 'class': 'td-gore is-' + s, tabindex: '0', role: 'button', 'data-node': room.node,
        'aria-label': 'Station ' + room.station + ', ' + room.room + '. ' + line(room) }, svg);
      el('path', { d: sector(a0, a1, R0, R1), 'class': 'td-plate' }, g);

      // Architectural copper seams & rivets
      [0.34, 0.67].forEach(function (t) { el('path', { d: 'M' + f(pt(R0 + (R1 - R0) * t, a0)) + ' A' + (R0 + (R1 - R0) * t) + ' ' + (R0 + (R1 - R0) * t) + ' 0 0 1 ' + f(pt(R0 + (R1 - R0) * t, a1)), 'class': 'td-seam' }, g); });
      for (var k = 0; k < 11; k++) { var p = pt(R1 - 11, a0 + 4 + k * (a1 - a0 - 8) / 10); el('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 1.7, 'class': 'td-rivet' }, g); }

      // Framed circular PBR oculus medallion for each chamber inside the gore
      var mc = pt(192, mid), my = (mc[1] - 16).toFixed(1), mx = mc[0].toFixed(1);
      var med = el('g', { 'class': 'td-medallion', transform: 'translate(' + mx + ' ' + my + ')' }, g);
      el('circle', { cx: 0, cy: 0, r: 50, 'class': 'td-med-backing' }, med);
      el('image', { href: room.thumb, x: -46, y: -46, width: 92, height: 92, 'clip-path': 'url(#' + clipId + ')', preserveAspectRatio: 'xMidYMid slice', 'class': 'td-med-img' }, med);
      el('circle', { cx: 0, cy: 0, r: 46, 'class': 'td-med-veil' }, med);
      // Astronomical reticle crosshairs & inner degree arc
      el('path', { d: 'M-46 0 H-32 M32 0 H46 M0 -46 V-32 M0 32 V46', 'class': 'td-med-reticle' }, med);
      el('circle', { cx: 0, cy: 0, r: 46, 'class': 'td-med-bezel-inner' }, med);
      el('circle', { cx: 0, cy: 0, r: 51, 'class': 'td-med-bezel' }, med);
      // Small Roman numeral crest jewel at the crown of the oculus
      el('circle', { cx: 0, cy: -50, r: 11, 'class': 'td-med-jewel' }, med);
      el('text', { x: 0, y: -46.5, 'class': 'td-med-num' }, med).textContent = room.numeral;

      // Dark translucent museum nameplate behind name + status so typography pops crisply over copper
      var ny = (mc[1] + 54);
      el('rect', { x: (mc[0] - 88).toFixed(1), y: (ny - 15).toFixed(1), width: 176, height: s === 'watch' || s === 'climb' ? 54 : 40, rx: 10, 'class': 'td-plate-label' }, g);
      var t1 = el('text', { x: mx, y: (ny + 3).toFixed(1), 'class': 'td-name' }, g); t1.textContent = room.room;
      var t2 = el('text', { x: mx, y: (ny + 20).toFixed(1), 'class': 'td-state' }, g); stateLabel(t2, line(room), mx);
      bind(g, room.node);
    });

    // Brass structural ribs & Polaris northern sky slit
    [0, 120, 240].forEach(function (a) { el('path', { d: 'M' + f(pt(R0 - 6, a)) + ' L' + f(pt(R1 + 6, a)), 'class': 'td-rib' }, svg); });
    el('path', { d: sector(-2.8, 2.8, R0 + 36, R1 + 2), fill: 'url(#td-sky)', 'class': 'td-slit' }, svg);
    var star = pt(R1 - 64, 0), keep = keepsake();
    if (won) el('path', { d: 'M' + f(keep ? pt(R1 - 151, 0) : star) + ' L' + f(pt(R0 + 18, 0)), 'class': 'td-thread' }, svg);
    if (keep) drawKeepsake(svg, keep);
    else {
      // Decorative faint stars along the slit
      [[0, -14], [-3, -44], [3, -26], [-2, 18]].forEach(function (st) {
        var sp = pt(R1 - 74 + st[1], st[0]);
        el('circle', { cx: sp[0].toFixed(1), cy: sp[1].toFixed(1), r: 1.2, 'class': 'td-slit-star' }, svg);
      });
      var sg = el('g', { 'class': 'td-polaris', transform: 'translate(' + f(star) + ')' }, svg);
      el('circle', { cx: 0, cy: 0, r: 14, 'class': 'td-polaris-halo' }, sg);
      el('path', { d: 'M0 -13 L2.6 -2.6 L13 0 L2.6 2.6 L0 13 L-2.6 2.6 L-13 0 L-2.6 -2.6 Z' }, sg);
    }

    // Crown of the dome: The Fourth Door (concentric 6-ring astrolabe vault seal, no plain "OOOOOO")
    var door = ROOMS[3], ds = state(door.node);
    var dg = el('g', { 'class': 'td-crown is-' + ds, tabindex: '0', role: 'button', 'data-node': door.node, 'aria-label': door.room + '. ' + line(door) }, svg);
    el('circle', { cx: CX, cy: CY, r: R0 - 6, 'class': 'td-crown-ring' }, dg);
    el('circle', { cx: CX, cy: CY, r: R0 - 20, 'class': 'td-crown-eye' }, dg);
    if (ds !== 'shut') {
      el('image', { href: door.thumb, x: CX - (R0 - 22), y: CY - (R0 - 22), width: (R0 - 22) * 2, height: (R0 - 22) * 2, 'clip-path': 'url(#td-clip-core)', preserveAspectRatio: 'xMidYMid slice', 'class': 'td-crown-img' }, dg);
    }
    // 6 concentric bronze dial rings + central Order Eclipse emblem
    for (var d = 0; d < 6; d++) {
      var dr = R0 - 26 - d * 6.5;
      el('circle', { cx: CX, cy: CY, r: dr.toFixed(1), 'class': 'td-dial' + (d % 2 === 1 ? ' is-dashed' : '') }, dg);
    }
    var eclipse = el('g', { 'class': 'td-crown-sigil', transform: 'translate(' + CX + ' ' + CY + ')' }, dg);
    el('circle', { cx: 0, cy: 0, r: 9.5, 'class': 'td-sigil-ring' }, eclipse);
    el('path', { d: 'M0 -9.5 A9.5 9.5 0 0 1 0 9.5 Z', 'class': 'td-sigil-half' }, eclipse);
    bind(dg, door.node);

    // Beside the dome: Tower I astronomical watch dossier
    var side = document.createElement('div'); side.className = 'td-side'; wrap.appendChild(side);
    var kicker = document.createElement('div'); kicker.className = 'td-kicker'; kicker.textContent = 'TOWER I · THE ALPINE OBSERVATORY'; side.appendChild(kicker);
    var h = document.createElement('h4'); h.className = 'td-title'; h.textContent = 'The watches of the night'; side.appendChild(h);
    var sub = document.createElement('p'); sub.className = 'td-sub';
    var keepFig = keepsake();
    sub.textContent = keepFig ? 'The dome is lit again, and the door under the bridge stands open.' : won === 3 ? 'The dome is lit again. One road is left, and it goes down.' : 'Three rooms under one dome. Each one won lights its part of the copper.';
    side.appendChild(sub);
    if (keepFig) {
      var kn = document.createElement('p'); kn.className = 'td-keepsake-note';
      kn.textContent = '✦ In the slit of the dome, the stars the Vault drew for you: ' + keepFig.fig + '.';
      side.appendChild(kn);
    }
    var ol = document.createElement('ol'); ol.className = 'td-list'; side.appendChild(ol);
    ROOMS.forEach(function (room) {
      var s = state(room.node), li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'td-row is-' + s; b.setAttribute('data-node', room.node);
      var n = document.createElement('span'); n.className = 'td-row-num'; n.textContent = room.numeral;
      var thumb = document.createElement('span'); thumb.className = 'td-row-thumb'; thumb.setAttribute('aria-hidden', 'true');
      var img = document.createElement('img'); img.src = room.thumb; img.alt = ''; img.loading = 'lazy';
      thumb.appendChild(img);
      var body = document.createElement('span'); body.className = 'td-row-body';
      var nm = document.createElement('span'); nm.className = 'td-row-name'; nm.textContent = room.room;
      var st = document.createElement('span'); st.className = 'td-row-state'; st.textContent = line(room);
      body.appendChild(nm); body.appendChild(st);
      b.appendChild(n); b.appendChild(thumb); b.appendChild(body);
      if (s === 'watch') {   // the lamp of the watch: as low as the wait that is left
        var hours = window.EclipsePeakWatch.HOURS[room.node] || 1, left = window.EclipsePeakWatch.remaining(room.node) / (hours * 3600000);
        var lamp = document.createElement('span'); lamp.className = 'td-lamp'; lamp.style.setProperty('--left', Math.max(0.08, Math.min(1, left)).toFixed(2)); b.appendChild(lamp);
      }
      b.addEventListener('click', function () { window.selectPeakStation(room.node); });
      li.appendChild(b); ol.appendChild(li);
    });
  }
  // After the finale (the door open and the Book of Seekers signed), the slit of the dome opens into an iris on her own figure of
  // stars: the one the ceiling of the Vault drew for her, by her tone (s32-fourth-door.js keeps the data and the drawing:
  // window.FourthDoorSky). Before that, nothing here changes.
  function keepsake() {
    try { return done('order_fourth_door_completed') && window.FourthDoorSky && window.FourthDoorSky.figure ? window.FourthDoorSky.figure() : null; } catch (e) { return null; }
  }
  function drawKeepsake(svg, fig) {
    var c = pt(R1 - 80, 0), r = 62, html = '';
    try { html = window.FourthDoorSky.svg('td-keepsake-sky'); } catch (e) { html = ''; }
    if (!html) return;
    var g = el('g', { 'class': 'td-keepsake', role: 'img', 'aria-label': 'In the slit of the dome, your own constellation: ' + fig.fig + ', with your name under it' }, svg);
    el('circle', { cx: c[0].toFixed(1), cy: c[1].toFixed(1), r: r + 9, 'class': 'td-keepsake-rim' }, g);
    var iris = el('g', { 'class': 'td-keepsake-iris', style: 'transform-origin: ' + c[0].toFixed(1) + 'px ' + c[1].toFixed(1) + 'px' }, g);
    var doc = null;
    try { doc = new DOMParser().parseFromString('<svg xmlns="' + NS + '">' + html + '</svg>', 'image/svg+xml'); } catch (e) { doc = null; }
    var inner = doc && doc.documentElement && doc.documentElement.firstElementChild;
    if (!inner || doc.getElementsByTagName('parsererror').length) { svg.removeChild(g); return; }
    inner = document.importNode(inner, true);
    inner.removeAttribute('role'); inner.removeAttribute('aria-label'); inner.setAttribute('aria-hidden', 'true');
    inner.setAttribute('x', (c[0] - r).toFixed(1)); inner.setAttribute('y', (c[1] - r).toFixed(1));
    inner.setAttribute('width', 2 * r); inner.setAttribute('height', 2 * r);
    iris.appendChild(inner);
    el('circle', { cx: c[0].toFixed(1), cy: c[1].toFixed(1), r: r + 2, 'class': 'td-keepsake-bezel' }, g);
  }

  // a gore whose door is open only shows its card under the map, as a fragment of the Stage mirror does: the card's button
  // opens the room; a gore still shut says why, as before
  function pick(node) {
    var s = state(node);
    if ((s === 'open' || s === 'won') && typeof window.selectMapNode === 'function') { window.selectMapNode(node, true); return; }
    window.selectPeakStation(node);
  }
  function bind(g, node) {
    g.addEventListener('click', function () { pick(node); });
    g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(node); } });
  }

  function mount(target) {
    if (target) mountEl = target;
    draw();
    if (!timer) timer = setInterval(function () {   // the watch runs down while she looks at it
      if (mountEl && mountEl.offsetParent !== null && !document.hidden && ROOMS.some(function (r) { return state(r.node) === 'watch'; })) draw();
    }, 30000);
  }

  window.PEAK_OPENERS = window.PEAK_OPENERS || {};
  window.PEAK_CARDS = window.PEAK_CARDS || {};
  window.selectPeakStation = function (node) {
    var room = ROOMS.find(function (r) { return r.node === node; });
    if (!room) return;
    if (typeof window.selectMapNode === 'function') window.selectMapNode(node, true);
    var s = state(node), toast = window.showDesertToast || function () {};
    var name = (room.station ? 'Station ' + room.station + ' · ' : '') + room.room;
    if (s === 'shut' && !tester()) { toast(name + ': ' + (node === 52 ? 'there is no road down yet.' : 'that part of the tower is still dark.')); return; }
    if (s === 'climb' && !tester()) { toast(name + ': Hermes is still at Tower III. Answer him on the Field Wire, and he sets out.'); return; }
    if (s === 'watch' && !tester()) { toast(name + (node === 49 ? ': Hermes is climbing the pass. He arrives in ' : ': the watch ends in ') + window.EclipsePeakWatch.opensIn(node) + '.'); return; }
    if (s === 'seal' && !tester()) { toast(name + ': its door opens with the seal on ' + window.EclipseSheetSeals.page(node) + '. Scan it with your camera.'); return; }
    var opener = window.PEAK_OPENERS[node];
    if (typeof opener === 'function') opener();
    else toast(name + ': Hermes has not reached it yet.');
  };

  window.TowerDome = { art: ART, rooms: ROOMS, mount: mount, refresh: draw, state: state, next: next, line: line, open: open };
})();
