# -*- coding: utf-8 -*-
"""Tower I, the return: the fourth path of the Hub ('peaks'). Adds its tab, its map wrap and its scripts to
web/index.html, teaches the path switcher (s10-desert-map-and-chasm.js) the new path, and gives hub-core.js the cards of
nodes 49 to 52. Idempotent: run it again and nothing changes.
    python3 scratch/verifications/tower_build/lead/integrate_path.py"""
import os
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))


def patch(rel, edits):
    p = os.path.join(ROOT, rel)
    s = open(p, encoding="utf-8").read()
    n = 0
    for marker, old, new in edits:
        if marker in s:
            continue
        assert s.count(old) == 1, (rel, old[:70], s.count(old))
        s = s.replace(old, new)
        n += 1
    open(p, "w", encoding="utf-8").write(s)
    print("%s: %d edit(s)" % (rel, n))


# ---------------------------------------------------------------- web/index.html
TAB = '''          <button type="button" class="map-path-tab-btn is-peaks" id="btn-tab-path-peaks" data-path="peaks" style="display: none;">
            <span class="path-tab-emblem">🔭</span>
            <span class="path-tab-body">
              <span class="path-tab-kicker">The return · The Alpine Observatory</span>
              <span class="path-tab-name">The Cold Dome</span>
              <span class="path-tab-progress">
                <span class="path-tab-bar"><span class="path-tab-bar-fill" id="path-progress-peaks"></span></span>
                <span class="path-tab-count" id="path-count-peaks">—</span>
              </span>
            </span>
            <span class="path-tab-state" id="path-state-peaks">Open path</span>
          </button>
'''
STAGE_TAB_END = '''            <span class="path-tab-state" id="path-state-stage">Open path</span>
          </button>
'''
WRAP_OLD = '''          <div id="stage-map-canvas-wrap" style="display: none;">
            <div id="stage-mirror-mount"></div>
          </div>
'''
WRAP_NEW = WRAP_OLD + '''
          <!-- Tower I, the return: the dome of the Alpine Observatory seen from the floor (assets/js/tower-dome.js) -->
          <div id="peaks-map-canvas-wrap" style="display: none;">
            <div id="peaks-dome-mount"></div>
          </div>
'''
patch("web/index.html", [
    ("savedPath === 'peaks'",
     "(savedPath === 'desert' || savedPath === 'stage') ? savedPath : 'constellation');",
     "(savedPath === 'desert' || savedPath === 'stage' || savedPath === 'peaks') ? savedPath : 'constellation');"),
    ('id="btn-tab-path-peaks"', STAGE_TAB_END, STAGE_TAB_END + TAB),
    ('id="peaks-map-canvas-wrap"', WRAP_OLD, WRAP_NEW),
    ('./assets/js/tower-dome.js',
     '  <script src="./assets/js/stage-mirror.js"></script>\n',
     '  <script src="./assets/js/stage-mirror.js"></script>\n  <script src="./assets/js/tower-dome.js"></script>\n'),
    ('./hub/css/tower-dome.css',
     '  <link rel="stylesheet" href="./hub/css/living-mirror.css">\n',
     '  <link rel="stylesheet" href="./hub/css/living-mirror.css">\n  <link rel="stylesheet" href="./hub/css/tower-dome.css">\n'),
    ('./hub/css/tower-frame.css',
     '  <link rel="stylesheet" href="./hub/css/stage-frame.css">\n',
     '  <link rel="stylesheet" href="./hub/css/stage-frame.css">\n  <link rel="stylesheet" href="./hub/css/tower-frame.css">\n'),
    ('./hub/js/tower-frame.js',
     '  <script src="./hub/js/stage-frame.js"></script>\n',
     '  <script src="./hub/js/stage-frame.js"></script>\n  <script src="./hub/js/tower-frame.js"></script>\n'),
    ('./hub/js/peak-watch.js',
     '  <script src="./hub/js/stage-pause.js"></script>\n',
     '  <script src="./hub/js/stage-pause.js"></script>\n  <script src="./hub/js/peak-watch.js"></script>\n'),
])

# ---------------------------------------------------------------- the path switcher
S10 = "web/hub/js/stations/s10-desert-map-and-chasm.js"
patch(S10, [
    ("btn-tab-path-peaks",
     "        if (stageTab) stageTab.style.display = stageOpen ? '' : 'none';\n",
     "        if (stageTab) stageTab.style.display = stageOpen ? '' : 'none';\n"
     "        // The return to Tower I appears once the mirror of Tower III is whole (Station 28)\n"
     "        const peaksTab = document.getElementById('btn-tab-path-peaks');\n"
     "        if (peaksTab) peaksTab.style.display = peaksOpen() ? '' : 'none';\n"),
    ("{ id: 'peaks', cleared:",
     "          { id: 'stage', cleared: stageDone, total: 9 }\n",
     "          { id: 'stage', cleared: stageDone, total: 9 },\n"
     "          { id: 'peaks', cleared: (window.TowerDome ? window.TowerDome.rooms : []).filter((r) => done(r.flag)).length, total: 4 }\n"),
    ("savedPath === 'peaks'",
     "        else if (savedPath === 'stage' && localStorage.getItem('order_oracle_horizon_completed') === 'true') currentMapPath = 'stage';\n",
     "        else if (savedPath === 'stage' && localStorage.getItem('order_oracle_horizon_completed') === 'true') currentMapPath = 'stage';\n"
     "        else if (savedPath === 'peaks' && localStorage.getItem('order_mirror_stage_completed') === 'true') currentMapPath = 'peaks';\n"),
    ("function peaksOpen()",
     "      // Next room of the Stage Path (map nodes 40–48 are Stations 20–28)\n",
     "      // Tower I, the return (map nodes 49–52: Stations 29–31 and the last door): open once the mirror is whole\n"
     "      function peaksOpen() { return localStorage.getItem('order_mirror_stage_completed') === 'true' && !!window.TowerDome; }\n"
     "      // Next room of the Stage Path (map nodes 40–48 are Stations 20–28)\n"),
    ("path === 'peaks' ? path",
     "        document.documentElement.setAttribute('data-map-path', path === 'desert' || path === 'stage' ? path : 'constellation');\n",
     "        document.documentElement.setAttribute('data-map-path', path === 'desert' || path === 'stage' || path === 'peaks' ? path : 'constellation');\n"),
    ("peaksMapWrap.style.display",
     "        if (stageMapWrap) stageMapWrap.style.display = path === 'stage' ? 'block' : 'none';\n\n        if (path === 'stage') {\n",
     "        if (stageMapWrap) stageMapWrap.style.display = path === 'stage' ? 'block' : 'none';\n"
     "        const tabPeaksBtn = document.getElementById('btn-tab-path-peaks');\n"
     "        if (tabPeaksBtn) tabPeaksBtn.classList.toggle('active', path === 'peaks');\n"
     "        const peaksMapWrap = document.getElementById('peaks-map-canvas-wrap');\n"
     "        if (peaksMapWrap) peaksMapWrap.style.display = path === 'peaks' ? 'block' : 'none';\n\n"
     "        if (path === 'peaks') {\n"
     "          if (constellationMapWrap) constellationMapWrap.style.display = 'none';\n"
     "          if (desertMapWrap) desertMapWrap.style.display = 'none';\n"
     "          if (viewTagline) viewTagline.textContent = '✦ The Return · The Alpine Observatory ✦';\n"
     "          if (viewTitle) viewTitle.textContent = 'The Cold Dome';\n"
     "          const divLabel = document.querySelector('.map-divider-label');\n"
     "          if (divLabel) divLabel.textContent = '✦ The Dome of Tower I ✦';\n"
     "          if (window.TowerDome) window.TowerDome.mount(document.getElementById('peaks-dome-mount'));\n"
     "          if (autoSelectNode && typeof window.selectMapNode === 'function' && window.TowerDome) window.selectMapNode(window.TowerDome.next(), false);\n"
     "        } else if (path === 'stage') {\n"),
    ("switchMapPath('peaks', true);\n      });",
     "      document.querySelectorAll('.footer-lore-crest .crest-star').forEach((star) => {\n",
     "      const tabPeaks = document.getElementById('btn-tab-path-peaks');\n"
     "      if (tabPeaks) tabPeaks.addEventListener('click', () => {\n"
     "        if (!cue('paper') && sfx) sfx.playMechanicalClick();\n"
     "        switchMapPath('peaks', true);\n"
     "      });\n\n"
     "      document.querySelectorAll('.footer-lore-crest .crest-star').forEach((star) => {\n"),
    ("urlParams.get('path') === 'peaks'",
     "      if (urlParams.get('path') === 'stage' && stageOpen) {\n        switchMapPath('stage', true);\n",
     "      if ((urlParams.get('path') === 'peaks' || currentMapPath === 'peaks') && peaksOpen()) {\n"
     "        switchMapPath('peaks', true);\n"
     "      } else if (urlParams.get('path') === 'stage' && stageOpen) {\n        switchMapPath('stage', true);\n"),
])

# ---------------------------------------------------------------- hub-core.js: the cards of nodes 49 to 52
CARDS = r'''        // Tower I, the return · Stations 29–31 and the last door (nodes 49–52; assets/js/tower-dome.js). A built room adds to its card through PEAK_CARDS.
        ...(() => {
          const cards = {};
          const teasers = {
            49: ['27A', 'The Cold Dome', 'Hermes’s own observatory, dark and cold. The mirrors are turned to the wall, but the slit still opens to the north.', [{ icon: '📖', label: 'Journal page “The Cold Dome”', desc: 'The plan of the room' }]],
            50: ['28A', 'The Burnt Chart', 'A chart Aurelia carried out of the fire, broken in eight, and a table of light to mend it on.', [{ icon: '📖', label: 'Journal page “The Burnt Chart”', desc: 'Six stars and their neighbours' }]],
            51: ['28A', 'The Burnt Chart', 'Three rings, one for each tower. Someone is waiting on the terrace beside them.', [{ icon: '📖', label: 'Journal page “The Burnt Chart”', desc: 'The three rings' }]],
            52: ['28B', 'The Fourth Door', 'A door with six rings and no keyhole.', [{ icon: '📖', label: 'Journal page “The Fourth Door”', desc: 'The last page of the journal' }]]
          };
          (window.TowerDome ? window.TowerDome.rooms : []).forEach((room) => {
            const node = room.node;
            cards[node] = () => {
              const D = window.TowerDome, s = D.state(node), t = teasers[node];
              const tester = typeof window.isAdminTester === 'function' && window.isAdminTester();
              const built = window.PEAK_CARDS && typeof window.PEAK_CARDS[node] === 'function' ? (window.PEAK_CARDS[node]() || {}) : {};
              const open = () => (typeof (window.PEAK_OPENERS || {})[node] === 'function' ? window.PEAK_OPENERS[node]() : (window.showDesertToast && window.showDesertToast(room.room + ': Hermes has not reached it yet.')));
              const card = {
                badge: (room.station ? 'STATION ' + room.station : 'THE LAST DOOR') + ' // THE RETURN',
                status: s === 'won' ? (built.status || 'WON ✓') : D.line(room).toUpperCase() + ' ✦',
                statusClass: s === 'won' ? 'status-done-badge' : 'status-live-badge',
                title: built.title || room.room,
                thumb: built.thumb || './assets/thumbnails/chronicle_station8_locked.webp',
                lore: (s === 'won' && built.note) || built.sub || t[2],
                rewards: built.rewards || t[3],
                btnText: s === 'won' ? 'Go back in ➔' : s === 'open' ? '✦ ENTER ➔' : '🔒 ' + D.line(room),
                btnDisabled: !(s === 'won' || s === 'open'),
                action: s === 'won' || s === 'open' ? open : () => null
              };
              if (tester && card.btnDisabled) {
                card.btnText = '⏩ Tester: open it now'; card.btnDisabled = false;
                card.action = () => { if (window.EclipsePeakWatch) window.EclipsePeakWatch.skip(node); if (window.EclipseSheetSeals && window.EclipseSheetSeals.skip) window.EclipseSheetSeals.skip(node); return open(); };
              }
              if (s === 'seal') card.lore = t[2] + ' Its door opens with the seal printed on “' + t[1] + '”. Scan it with your camera.';
              if (s === 'watch') card.lore = t[2] + ' Hermes and Aurelia are keeping watch in the cold: ' + D.line(room).toLowerCase() + '.';
              return card;
            };
          });
          return cards;
        })(),
'''
patch("web/hub/js/hub-core.js", [
    ("Tower I, the return · Stations 29–31 and the last door",
     "        // Station 19 · The Oracle's Horizon (node id 14)\n        14: () => {\n",
     CARDS + "        // Station 19 · The Oracle's Horizon (node id 14)\n        14: () => {\n"),
])
