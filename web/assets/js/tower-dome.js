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
    { node: 49, station: 29, room: 'The Cold Dome', flag: 'order_cold_dome_completed', numeral: 'I' },
    { node: 50, station: 30, room: 'The Burnt Chart', flag: 'order_burnt_chart_completed', numeral: 'II' },
    { node: 51, station: 31, room: 'The Alignment', flag: 'order_alignment_completed', numeral: 'III' },
    { node: 52, station: 0, room: 'The Fourth Door', flag: 'order_fourth_door_completed', numeral: 'IV' }
  ];
  var BEFORE = 'order_mirror_stage_completed';   // the chapter opens when the mirror of Tower III is whole
  var PHOTO = './assets/peaks/dome_inside.webp';   // the photograph of the inside of the dome, under the engraved gores
  var ART = { pages: false };                    // true once the printed pages 27A, 28A and 28B are in assets/journal_pages/ (page_27a_cold_dome, page_28a_burnt_chart, page_28b_fourth_door .webp) (the rooms then offer “Your page”)
  var CX = 350, CY = 350, R0 = 74, R1 = 300;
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
  // the engraving of each room, drawn around (0,0) in a box of about 110
  var ENGRAVING = {
    49: function (g) {   // a round mirror in its yoke on a brass stand, and the thread of light it turns
      el('ellipse', { cx: 0, cy: -14, rx: 34, ry: 24, transform: 'rotate(-18 0 -14)' }, g);
      el('ellipse', { cx: 0, cy: -14, rx: 26, ry: 17, transform: 'rotate(-18 0 -14)' }, g);
      el('path', { d: 'M-36 -6 Q-40 26 0 28 Q40 26 34 -24 M0 28 V46 M-26 52 H26 M-18 46 H18' }, g);
      el('path', { d: 'M-70 -58 L-2 -14 L66 -46', 'class': 'td-ray' }, g);
    },
    50: function (g) {   // the round chart, broken, with its six stars
      el('circle', { cx: 0, cy: 0, r: 46 }, g);
      el('path', { d: 'M-46 0 L-14 -8 L-6 -45 M-14 -8 L4 18 L44 12 M4 18 L-10 45' }, g);
      [[0, 0], [14, 19], [2, 21], [11, 36], [32, -6], [-31, -14]].forEach(function (s) { el('circle', { cx: s[0], cy: s[1], r: 2.6, 'class': 'td-star' }, g); });
    },
    51: function (g) {   // three rings, a rule and the plumb line
      [46, 34, 22].forEach(function (r) { el('circle', { cx: 0, cy: -4, r: r }, g); });
      el('path', { d: 'M-44 10 L44 -18 M0 -4 V52 M-5 52 L0 62 L5 52 Z' }, g);
    }
  };

  function draw() {
    var wrap = mountEl;
    if (!wrap) return;
    wrap.textContent = '';
    wrap.className = 'td-wrap';
    var fig = document.createElement('div'); fig.className = 'td-figure'; wrap.appendChild(fig);
    var svg = el('svg', { viewBox: '0 0 700 700', 'class': 'td-svg', role: 'group', 'aria-label': 'The dome of the Alpine Observatory, seen from the floor' }, fig);
    var defs = el('defs', {}, svg);
    var gDark = el('radialGradient', { id: 'td-dark', cx: '50%', cy: '50%', r: '50%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#0b1524' }, gDark); el('stop', { offset: '1', 'stop-color': '#1a2a40' }, gDark);
    var gLit = el('radialGradient', { id: 'td-lit', cx: '50%', cy: '50%', r: '50%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#6b4b16' }, gLit); el('stop', { offset: '0.7', 'stop-color': '#3a2a12' }, gLit); el('stop', { offset: '1', 'stop-color': '#1d1a1c' }, gLit);
    var gSky = el('radialGradient', { id: 'td-sky', cx: '50%', cy: '20%', r: '80%' }, defs);
    el('stop', { offset: '0', 'stop-color': '#27407a' }, gSky); el('stop', { offset: '1', 'stop-color': '#070c1c' }, gSky);
    var clip = el('clipPath', { id: 'td-clip' }, defs); el('circle', { cx: CX, cy: CY, r: R1 }, clip);

    // the stone ring of the wall, then the dome
    el('circle', { cx: CX, cy: CY, r: R1 + 26, 'class': 'td-wall' }, svg);
    el('circle', { cx: CX, cy: CY, r: R1 + 8, 'class': 'td-rim' }, svg);
    if (PHOTO) el('image', { href: PHOTO, x: CX - R1, y: CY - R1, width: 2 * R1, height: 2 * R1, 'clip-path': 'url(#td-clip)', preserveAspectRatio: 'xMidYMid slice', 'class': 'td-photo' }, svg);

    var rooms = ROOMS.slice(0, 3), won = 0;
    rooms.forEach(function (room, i) {
      var s = state(room.node), a0 = i * 120 + 3.2, a1 = (i + 1) * 120 - 3.2, mid = i * 120 + 60;
      if (s === 'won') won++;
      var g = el('g', { 'class': 'td-gore is-' + s, tabindex: '0', role: 'button', 'data-node': room.node,
        'aria-label': 'Station ' + room.station + ', ' + room.room + '. ' + line(room) }, svg);
      el('path', { d: sector(a0, a1, R0, R1), 'class': 'td-plate' }, g);
      // plate seams and rivets, so that a dark gore still reads as copper
      [0.36, 0.68].forEach(function (t) { el('path', { d: 'M' + f(pt(R0 + (R1 - R0) * t, a0)) + ' A' + (R0 + (R1 - R0) * t) + ' ' + (R0 + (R1 - R0) * t) + ' 0 0 1 ' + f(pt(R0 + (R1 - R0) * t, a1)), 'class': 'td-seam' }, g); });
      for (var k = 0; k < 9; k++) { var p = pt(R1 - 12, a0 + 4 + k * (a1 - a0 - 8) / 8); el('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 1.8, 'class': 'td-rivet' }, g); }
      var c = pt(188, mid), art = el('g', { 'class': 'td-art', transform: 'translate(' + c[0].toFixed(1) + ' ' + (c[1] - 14).toFixed(1) + ')' }, g);
      ENGRAVING[room.node](art);
      var t1 = el('text', { x: c[0].toFixed(1), y: (c[1] + 72).toFixed(1), 'class': 'td-name' }, g); t1.textContent = room.room;
      var t2 = el('text', { x: c[0].toFixed(1), y: (c[1] + 92).toFixed(1), 'class': 'td-state' }, g); stateLabel(t2, line(room), c[0].toFixed(1));
      bind(g, room.node);
    });

    // the brass ribs and the slit, open to the north
    [0, 120, 240].forEach(function (a) { el('path', { d: 'M' + f(pt(R0 - 6, a)) + ' L' + f(pt(R1 + 6, a)), 'class': 'td-rib' }, svg); });
    el('path', { d: sector(-2.6, 2.6, R0 + 44, R1 + 2), fill: 'url(#td-sky)', 'class': 'td-slit' }, svg);
    var star = pt(R1 - 66, 0), sg = el('g', { 'class': 'td-polaris', transform: 'translate(' + f(star).replace(' ', ' ') + ')' }, svg);
    el('path', { d: 'M0 -11 L2.4 -2.4 L11 0 L2.4 2.4 L0 11 L-2.4 2.4 L-11 0 L-2.4 -2.4 Z' }, sg);
    if (won) el('path', { d: 'M' + f(star) + ' L' + f(pt(R0 + 20, 0)), 'class': 'td-thread' }, svg);

    // the crown of the dome: the last place
    var door = ROOMS[3], ds = state(door.node);
    var dg = el('g', { 'class': 'td-crown is-' + ds, tabindex: '0', role: 'button', 'data-node': door.node, 'aria-label': door.room + '. ' + line(door) }, svg);
    el('circle', { cx: CX, cy: CY, r: R0 - 8, 'class': 'td-crown-ring' }, dg);
    el('circle', { cx: CX, cy: CY, r: R0 - 22, 'class': 'td-crown-eye' }, dg);
    if (ds !== 'shut') {   // six small rings in a row: the door
      for (var d = 0; d < 6; d++) el('circle', { cx: CX - 30 + d * 12, cy: CY, r: 4.4, 'class': 'td-dial' }, dg);
    }
    bind(dg, door.node);

    // beside the dome: the watches of the night
    var side = document.createElement('div'); side.className = 'td-side'; wrap.appendChild(side);
    var h = document.createElement('h4'); h.className = 'td-title'; h.textContent = 'The watches of the night'; side.appendChild(h);
    var sub = document.createElement('p'); sub.className = 'td-sub';
    sub.textContent = won === 3 ? 'The dome is lit again. One road is left, and it goes down.' : 'Three rooms under one dome. Each one won lights its part of the copper.';
    side.appendChild(sub);
    var ol = document.createElement('ol'); ol.className = 'td-list'; side.appendChild(ol);
    ROOMS.forEach(function (room) {
      var s = state(room.node), li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'td-row is-' + s; b.setAttribute('data-node', room.node);
      var n = document.createElement('span'); n.className = 'td-row-num'; n.textContent = room.numeral;
      var body = document.createElement('span'); body.className = 'td-row-body';
      var nm = document.createElement('span'); nm.className = 'td-row-name'; nm.textContent = room.room;
      var st = document.createElement('span'); st.className = 'td-row-state'; st.textContent = line(room);
      body.appendChild(nm); body.appendChild(st); b.appendChild(n); b.appendChild(body);
      if (s === 'watch') {   // the lamp of the watch: as low as the wait that is left
        var hours = window.EclipsePeakWatch.HOURS[room.node] || 1, left = window.EclipsePeakWatch.remaining(room.node) / (hours * 3600000);
        var lamp = document.createElement('span'); lamp.className = 'td-lamp'; lamp.style.setProperty('--left', Math.max(0.08, Math.min(1, left)).toFixed(2)); b.appendChild(lamp);
      }
      b.addEventListener('click', function () { window.selectPeakStation(room.node); });
      li.appendChild(b); ol.appendChild(li);
    });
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
