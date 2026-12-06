
    // =========================================================================
    // 🏜️ THE GRAND DESERT MAP CONTROLLER
    // =========================================================================
    (function initGrandDesertMapAndChasm() {
      const sfx = window.sfx || null;
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      // 1. Navigation & Path Switcher
      const tabConstellation = document.getElementById('btn-tab-path-constellation');
      const tabDesert = document.getElementById('btn-tab-path-desert');
      const constellationMapWrap = document.querySelector('.constellation-map-frame .map-canvas-wrap');
      const desertMapWrap = document.getElementById('desert-map-canvas-wrap');
      const stageMapWrap = document.getElementById('stage-map-canvas-wrap');
      const viewHeader = document.querySelector('#view-trail .view-header');
      const viewTagline = viewHeader ? viewHeader.querySelector('.view-tagline') : null;
      const viewTitle = viewHeader ? viewHeader.querySelector('.view-title') : null;
      const viewDesc = viewHeader ? viewHeader.querySelector('.view-desc') : null;

      // Progress and state shown on the two path cards
      function updatePathTabsUI() {
        const done = (key) => localStorage.getItem(key) === 'true';
        // Path III appears once the Oracle has given the WHEN (Station 19)
        const stageTab = document.getElementById('btn-tab-path-stage');
        // (a journey that won Station 19 with the farewell still to come sees it only once Hermes and Aurelia have left Tower II)
        const stageOpen = done('order_oracle_horizon_completed') && !(window.DesertFarewell && window.DesertFarewell.pending());
        if (stageTab) stageTab.style.display = stageOpen ? '' : 'none';
        // The return to Tower I appears once the mirror of Tower III is whole (Station 28)
        const isPeaksOpen = peaksOpen();
        const peaksTab = document.getElementById('btn-tab-path-peaks');
        if (peaksTab) peaksTab.style.display = isPeaksOpen ? '' : 'none';
        const tabsBar = document.getElementById('map-path-tabs-bar');
        if (tabsBar) tabsBar.classList.toggle('has-peaks-path', isPeaksOpen);
        const seeker = (window.currentSeeker || localStorage.getItem('the_eclipse_active_seeker') || 'Silvia').toLowerCase();
        const midnightVal = localStorage.getItem('seeker_' + seeker + '_midnight_completed');
        const midnightDone = midnightVal === null ? true : midnightVal === 'true';
        const cipherDone = typeof window.getSeekerCipherCompleted === 'function' ? window.getSeekerCipherCompleted() : false;

        // Stations 01 to 07 are canonically cleared before Station 08 (Midnight Calibration) and 09 (Celestial Cipher)
        const constellationDone = 7 + (midnightDone ? 1 : 0) + (cipherDone ? 1 : 0);
        const watchtowerDone = done('order_field_wire_completed') || (parseInt(localStorage.getItem('order_field_wire_step') || '0', 10) >= 4);
        const desertDone = (watchtowerDone ? 1 : 0) + [
          'order_cairn1_completed',
          'order_whispering_chasm_completed',
          'order_salt_playa_completed',
          'order_desert_lexicon_completed',
          'order_oasis_clepsydra_completed',
          'order_sun_monolith_completed',
          'order_sandstone_labyrinth_completed',
          'order_cairn_iv_completed',
          'order_arch_solstice_completed',
          'order_polybius_stele_completed',
          'order_oracle_horizon_completed'
        ].filter(done).length;

        const stageStations = window.StageMirror ? window.StageMirror.stations : [];
        const stageDone = stageStations.filter((st) => done(st.flag)).length;
        const paths = [
          { id: 'constellation', cleared: constellationDone, total: 9 },
          { id: 'desert', cleared: desertDone, total: 12 },
          { id: 'stage', cleared: stageDone, total: 9 },
          { id: 'peaks', cleared: (window.TowerDome ? window.TowerDome.rooms : []).filter((r) => done(r.flag)).length, total: 4 }
        ];
        paths.forEach((p) => {
          const fill = document.getElementById('path-progress-' + p.id);
          const count = document.getElementById('path-count-' + p.id);
          const state = document.getElementById('path-state-' + p.id);
          if (fill) fill.style.width = Math.round((p.cleared / p.total) * 100) + '%';
          if (count) count.textContent = p.cleared + ' of ' + p.total + ' trials cleared' + (p.cleared === p.total ? ' ✓' : '');
          if (state) state.textContent = (currentMapPath === p.id) ? 'You are here' : (p.cleared === p.total ? 'Revisit' : 'Open path');
        });
        updateFooterLoreCrest(currentMapPath);
      }

      function updateFooterLoreCrest(path) {
        const p = path || currentMapPath || document.documentElement.getAttribute('data-map-path') || 'constellation';
        const crests = document.querySelectorAll('.footer-lore-crest');
        const isDesert = (p === 'desert');
        const isStage = (p === 'stage');
        const isConst = (!isDesert && !isStage);
        crests.forEach((el) => {
          const s1 = el.querySelector('.crest-star-1');
          const s2 = el.querySelector('.crest-star-2');
          const s3 = el.querySelector('.crest-star-3');
          if (s1 && s2 && s3) {
            s1.textContent = isConst ? '✦' : '✧';
            s2.textContent = isDesert ? '✦' : '✧';
            s3.textContent = isStage ? '✦' : '✧';
            s1.classList.toggle('active', isConst);
            s2.classList.toggle('active', isDesert);
            s3.classList.toggle('active', isStage);
          } else {
            el.textContent = isDesert ? '✧ ✦ ✧' : (isStage ? '✧ ✧ ✦' : '✦ ✧ ✧');
          }
        });
      }
      window.updateFooterLoreCrest = updateFooterLoreCrest;

      function canSwitchToPath(path) {
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        if (path === 'desert') {
          return localStorage.getItem('order_cipher_completed') === 'true'
            || localStorage.getItem('order_desert_completed') === 'true'
            || localStorage.getItem('order_whispering_chasm_completed') === 'true';
        }
        if (path === 'stage') {
          return localStorage.getItem('order_oracle_horizon_completed') === 'true'
            && !(window.DesertFarewell && window.DesertFarewell.pending());
        }
        if (path === 'peaks') {
          return localStorage.getItem('order_mirror_stage_completed') === 'true';
        }
        return true;
      }

      let currentMapPath = 'constellation';
      try {
        const savedPath = localStorage.getItem('order_active_map_path');
        if (savedPath === 'desert' && canSwitchToPath('desert')) currentMapPath = 'desert';
        else if (savedPath === 'stage' && canSwitchToPath('stage')) currentMapPath = 'stage';
        else if (savedPath === 'peaks' && canSwitchToPath('peaks')) currentMapPath = 'peaks';
      } catch (e) {}

      // Tower I, the return (map nodes 49–52: Stations 29–31 and the last door): open once the mirror is whole
      function peaksOpen() { return localStorage.getItem('order_mirror_stage_completed') === 'true' && !!window.TowerDome; }
      // Next room of the Stage Path (map nodes 40–48 are Stations 20–28)
      function getNextStageNodeId() {
        const stations = window.StageMirror ? window.StageMirror.stations : [];
        const next = stations.find((st) => localStorage.getItem(st.flag) !== 'true');
        return next ? next.node : 48;
      }
      // Each built room registers how to open its game: window.STAGE_OPENERS[node] = fn
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.selectStageStation = function (node) {
        if (!window.StageMirror) return;
        const st = window.StageMirror.stations.find((x) => x.node === node);
        if (!st) return;
        if (typeof window.selectMapNode === 'function') window.selectMapNode(node, true);
        // The rooms are played in order (hub/js/stage-pause.js, before)
        const first = window.EclipseStagePause && window.EclipseStagePause.before ? window.EclipseStagePause.before(node) : null;
        if (first && !(typeof window.isAdminTester === 'function' && window.isAdminTester())) {
          showDesertToast('Station ' + st.station + ' · ' + st.room + ': its door opens once Station ' + first.station + ', ' + first.room + ', is won.');
          return;
        }
        // A pause after the last fragment (hub/js/stage-pause.js): the card shows the hour, the room stays shut
        const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(node) : '';
        if (wait && !(typeof window.isAdminTester === 'function' && window.isAdminTester())) {
          showDesertToast('Station ' + st.station + ' · ' + st.room + ': its door opens in ' + wait + '.');
          return;
        }
        // Then the seal on its sheet (hub/js/sheet-seals.js)
        const face = window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(node) : '';
        if (face && !(typeof window.isAdminTester === 'function' && window.isAdminTester())) {
          showDesertToast('Station ' + st.station + ' · ' + st.room + ': its door opens with the seal on ' + window.EclipseSheetSeals.page(node) + '. Scan it with your camera.');
          return;
        }
        const opener = window.STAGE_OPENERS[node];
        if (typeof opener === 'function') opener();
        else showDesertToast('Station ' + st.station + ' · ' + st.room + ': the Mirror Speaker has not opened this room yet.');
      };

      // Next pending Desert Path station (internal node ids: 10 Chasm, 21 Salt Playa, 11 Lexicon, 12 Clepsydra,
      // 23–26 Stations 14–17, 13 the Polybius Stele, 14 the Oracle)
      function getNextDesertNodeId() {
        if (localStorage.getItem('order_whispering_chasm_completed') !== 'true') return typeof window.getDawnNodeId === 'function' ? window.getDawnNodeId() : 10;
        if (localStorage.getItem('order_polybius_stele_completed') === 'true') return 14;
        if (localStorage.getItem('order_arch_solstice_completed') === 'true') return 13;
        if (localStorage.getItem('order_cairn_iv_completed') === 'true') return 26;
        if (localStorage.getItem('order_sandstone_labyrinth_completed') === 'true') return 25;
        if (localStorage.getItem('order_sun_monolith_completed') === 'true') return 24;
        if (localStorage.getItem('order_gates_scene_completed') === 'true') return 23;
        if (localStorage.getItem('order_oasis_clepsydra_completed') === 'true') return 27;
        if (localStorage.getItem('order_desert_lexicon_completed') === 'true') return 12;
        return localStorage.getItem('order_salt_playa_completed') === 'true' ? 11 : 21;
      }
      window.getNextDesertNodeId = getNextDesertNodeId;

      // The Desert Path has one view: the 3D unlit map (Three.js), mounted on stage.
      function ensureDesert3D() {
        const stage = document.getElementById('desert3d-stage');
        if (!stage) return;
        if (window.Desert3D) {
          if (!stage.__d3) {
            window.Desert3D.mount(stage);
          } else {
            window.Desert3D.refresh();
          }
        }
      }
      window.ensureDesert3D = ensureDesert3D;

      function showDesertMap(autoSelect = false) {
        const layerOverview = document.getElementById('desert-layer-overview');
        if (layerOverview) layerOverview.style.display = 'block';

        updateDesertMapMarkers();
        ensureDesert3D();

        if (autoSelect && typeof window.selectMapNode === 'function') {
          window.selectMapNode(getNextDesertNodeId(), false);
        }
      }
      window.showDesertMap = showDesertMap;

      function switchMapPath(path, autoSelectNode = true) {
        if (!canSwitchToPath(path)) {
          const msg = path === 'desert'
            ? '✦ LOCKED PATH ✦ Complete Station 09 (The Celestial Cipher) to cross into the Desert Path.'
            : path === 'stage'
              ? '✦ LOCKED PATH ✦ Complete Station 19 (The Oracle’s Horizon) to open the Stage Path.'
              : '✦ LOCKED PATH ✦ Complete Station 28 (The Stage of the Mirror Speaker) to return to Tower I.';
          if (typeof showDesertToast === 'function') showDesertToast(msg);
          return;
        }
        currentMapPath = path;
        try { localStorage.setItem('order_active_map_path', path); } catch (e) {}
        document.documentElement.setAttribute('data-map-path', path === 'desert' || path === 'stage' || path === 'peaks' ? path : 'constellation');
        updatePathTabsUI();

        if (tabConstellation) tabConstellation.classList.toggle('active', path === 'constellation');
        if (tabDesert) tabDesert.classList.toggle('active', path === 'desert');
        const tabStageBtn = document.getElementById('btn-tab-path-stage');
        if (tabStageBtn) tabStageBtn.classList.toggle('active', path === 'stage');
        if (stageMapWrap) stageMapWrap.style.display = path === 'stage' ? 'block' : 'none';
        const tabPeaksBtn = document.getElementById('btn-tab-path-peaks');
        if (tabPeaksBtn) tabPeaksBtn.classList.toggle('active', path === 'peaks');
        const peaksMapWrap = document.getElementById('peaks-map-canvas-wrap');
        if (peaksMapWrap) peaksMapWrap.style.display = path === 'peaks' ? 'block' : 'none';

        if (path === 'peaks') {
          if (constellationMapWrap) constellationMapWrap.style.display = 'none';
          if (desertMapWrap) desertMapWrap.style.display = 'none';
          if (viewTagline) viewTagline.textContent = '✦ The Return · The Alpine Observatory ✦';
          if (viewTitle) viewTitle.textContent = 'The Cold Dome';
          const divLabel = document.querySelector('.map-divider-label');
          if (divLabel) divLabel.textContent = '✦ The Dome of Tower I ✦';
          if (window.TowerDome) window.TowerDome.mount(document.getElementById('peaks-dome-mount'));
          if (autoSelectNode && typeof window.selectMapNode === 'function' && window.TowerDome) window.selectMapNode(window.TowerDome.next(), false);
        } else if (path === 'stage') {
          if (constellationMapWrap) constellationMapWrap.style.display = 'none';
          if (desertMapWrap) desertMapWrap.style.display = 'none';
          if (viewTagline) viewTagline.textContent = '✦ Stage Progression · The Mirror Sanctuary ✦';
          if (viewTitle) viewTitle.textContent = 'The Velvet Stage';
          const divLabel = document.querySelector('.map-divider-label');
          if (divLabel) divLabel.textContent = '✦ The Mirror of Tower III ✦';
          if (window.StageMirror) window.StageMirror.mount(document.getElementById('stage-mirror-mount'));
          if (autoSelectNode && typeof window.selectMapNode === 'function') window.selectMapNode(getNextStageNodeId(), false);
        } else if (path === 'desert') {
          if (constellationMapWrap) constellationMapWrap.style.display = 'none';
          if (desertMapWrap) desertMapWrap.style.display = 'block';

          if (viewTagline) viewTagline.textContent = '✦ Desert Progression · Terra Deserta ✦';
          if (viewTitle) viewTitle.textContent = 'The Grand Desert Map';
          const divLabel = document.querySelector('.map-divider-label');
          if (divLabel) divLabel.textContent = '✦ The Grand Desert Map ✦';

          const activeId = getNextDesertNodeId();

          showDesertMap(false);

          if (autoSelectNode && typeof window.selectMapNode === 'function') {
            window.selectMapNode(activeId, false);
          }
        } else {
          if (constellationMapWrap) constellationMapWrap.style.display = 'block';
          if (desertMapWrap) desertMapWrap.style.display = 'none';

          if (viewTagline) viewTagline.textContent = '✦ Celestial Progression ✦';
          if (viewTitle) viewTitle.textContent = 'The Constellation Trail';
          const divLabel = document.querySelector('.map-divider-label');
          if (divLabel) divLabel.textContent = '✦ Celestial Route Map ✦';

          if (autoSelectNode && typeof window.selectMapNode === 'function') {
            const isCipherDone = typeof getSeekerCipherCompleted === 'function' ? getSeekerCipherCompleted() : false;
            window.selectMapNode(isCipherDone ? 9 : 8, false);
          }
        }
      }

      function showDesertToast(msg) {
        let toast = document.getElementById('desert-toast-banner');
        if (!toast) {
          toast = document.createElement('div');
          toast.id = 'desert-toast-banner';
          toast.className = 'desert-toast-banner';
          document.body.appendChild(toast);
        }
        // Where she is decides where it shows (it never covers a card of the map nor the header of the Wire):
        //   · a room is open: at the top, as always (the room has its own header under it)
        //   · the Field Wire: just under the chapter strip, and "Hermes is waiting for you on the Field Wire" is not said, she is there
        //   · the map and the rest of the Hub: at the foot of the screen
        const view = document.body.getAttribute('data-active-view');
        const roomOpen = Array.prototype.some.call(document.querySelectorAll('[id^="modal-"]'), (m) => m.offsetWidth > 0 && getComputedStyle(m).display !== 'none');
        const strip = document.getElementById('wire-chapter-strip');
        toast.classList.remove('at-foot'); toast.style.top = '';
        if (!roomOpen && view === 'view-field-wire') {
          msg = String(msg).replace(/\s*Hermes is waiting for you on the Field Wire\.?/, '');
          const r = strip && strip.offsetWidth ? strip.getBoundingClientRect() : null;
          if (r && r.bottom > 0) toast.style.top = Math.round(Math.min(r.bottom + 10, window.innerHeight * 0.5)) + 'px';
        } else if (!roomOpen) toast.classList.add('at-foot');
        toast.textContent = msg;
        toast.classList.add('show');
        if (window._desertToastTimer) clearTimeout(window._desertToastTimer);
        window._desertToastTimer = setTimeout(() => {
          toast.classList.remove('show');
        }, 3400);
      }
      window.showDesertToast = showDesertToast;

      function selectDesertStation(id) {
        if (!cue('tick') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();

        let targetId = id;
        if (id === 15) targetId = 10;
        else if (id === 16) targetId = 12;
        else if (id === 17) targetId = 14;

        if (targetId === 10) {
          window.selectMapNode(10, true);
          const isCairnDone = localStorage.getItem('order_cairn1_completed') === 'true';
          const isCairnBypassed = localStorage.getItem('order_cairn1_bypassed') === 'true';
          const isDawnDone = parseInt(localStorage.getItem('order_dawn_step') || '0', 10) >= 3;
          const isChasmUnlocked = isCairnDone || isCairnBypassed || isDawnDone;
          const isChasmAlreadyDone = localStorage.getItem('order_whispering_chasm_completed') === 'true';
          const isTester = (typeof window.isAdminTester === 'function' && window.isAdminTester()) || (typeof isCarlesTester === 'function' && isCarlesTester());
          const marchOver = typeof window.isChasmMarchOver === 'function' ? window.isChasmMarchOver() : true;

          if ((isChasmUnlocked && marchOver) || isChasmAlreadyDone || isTester) {
            if (window.openWhisperingChasmModal) {
              window.openWhisperingChasmModal();
            } else {
              showDesertToast('Station 10: The Whispering Chasm · Open the page “The Whispering Chasm” of your journal.');
            }
          } else if (!isChasmUnlocked) {
            showDesertToast('✦ BASECAMP · WATCHTOWER VI ✦ Hermes is at Watchtower VI. Open the Field Wire to review his dawn dispatch.');
          } else if (!marchOver) {
            showDesertToast(typeof window.isChasmCamped === 'function' && window.isChasmCamped()
              ? '✦ CAMP BY THE NORTH PORTAL ✦ Hermes is resting before the descent. He will call you on the Field Wire when he is ready.'
              : '✦ 26-HOUR TREK IN PROGRESS ✦ Hermes is trekking toward the North Portal. Follow his beacon on the map.');
          }
        } else if (targetId === 22) {
          window.selectMapNode(22, true);
          const isBypassed = localStorage.getItem('order_cairn1_bypassed') === 'true';
          const isLockedTemp = localStorage.getItem('order_cairn1_locked_until_3_cairns') === 'true';
          if (isBypassed) {
            if (isLockedTemp) {
              showDesertToast('Wadi al-Hajar: The river is quiet. You must first secure other cairn seals.');
            } else {
              showDesertToast('Wadi al-Hajar: You chose not to explore this bend of the dry river at dawn.');
            }
          } else {
            const cairnFound = parseInt(localStorage.getItem('order_dawn_step') || '0', 10) >= 2 || localStorage.getItem('order_cairn1_completed') === 'true';
            if (cairnFound && window.openCairnOneModal) window.openCairnOneModal();
            else showDesertToast('Hermes is still walking the dry river. Keep the wire open.');
          }
        } else if (targetId === 21) {
          window.selectMapNode(21, true);
          if (window.openSaltPlayaModal) {
            window.openSaltPlayaModal();
          } else {
            showDesertToast('Station 11: The Salt Playa · Open the page “The Salt Playa (Dry Basin)” of your journal.');
          }
        } else if (targetId === 11) {
          window.selectMapNode(11, true);
          if (window.openDesertLexiconModal) {
            window.openDesertLexiconModal();
          } else {
            showDesertToast('Station 12: The Desert Lexicon & Al-Qibla · Open its page in your journal.');
          }
        } else if (targetId === 12) {
          window.selectMapNode(12, true);
          if (localStorage.getItem('order_oasis_clepsydra_completed') !== 'true' && typeof window.openOasisVisions === 'function') {
            window.openOasisVisions();
          } else if (window.openOasisClepsydraModal) {
            window.openOasisClepsydraModal();
          } else {
            showDesertToast('Station 13: The Oasis Clepsydra · Open its page in your journal.');
          }
        } else if (targetId === 27) {
          window.selectMapNode(27, true);
          if (window.openGatesTowerIIModal) window.openGatesTowerIIModal();
          else showDesertToast('At the Gates of Tower II · The Sandstone Sanctuary of the Oracle · the page “At the Gates of Tower II”.');
        } else if (targetId === 23) {
          window.selectMapNode(23, true);
          if (window.openSunMonolithModal) window.openSunMonolithModal();
          else showDesertToast('Station 14: The Sun Monolith · Open the page “The Sun Monolith & Cairn II” of your journal.');
        } else if (targetId === 24) {
          window.selectMapNode(24, true);
          if (window.openLabyrinthModal) window.openLabyrinthModal();
          else showDesertToast('Station 15: The Sandstone Labyrinth · Open the page “The Sandstone Labyrinth & Cairn III” of your journal.');
        } else if (targetId === 25) {
          window.selectMapNode(25, true);
          if (window.openCairnFourModal) window.openCairnFourModal();
          else showDesertToast('Station 16: Cairn IV, Sentry of the Canyon · Open its page in your journal.');
        } else if (targetId === 26) {
          window.selectMapNode(26, true);
          if (window.openSolsticeModal) window.openSolsticeModal();
          else showDesertToast('Station 17: The Arch of the Solstice · Open the page “Arch of the Solstice & The Solar Altar” of your journal.');
        } else if (targetId === 13) {
          window.selectMapNode(13, true);
          if (window.openSteleModal) window.openSteleModal();
          else showDesertToast('Station 18: The Polybius Stele (Tower II atrium) · Open its page in your journal.');
        } else if (targetId === 14) {
          window.selectMapNode(14, true);
          if (window.openOracleModal) window.openOracleModal();
          else showDesertToast('Station 19: Tower II · The Sandstone Sanctuary of the Desert Oracle · Open the page “The Oracle\'s Horizon” of your journal.');
        }
      }
      window.selectDesertStation = selectDesertStation;

      function updateDesertMapMarkers() {
        const isChasmDone = localStorage.getItem('order_whispering_chasm_completed') === 'true';
        const isLexiconDone = localStorage.getItem('order_desert_lexicon_completed') === 'true';

        const isPlayaDone = localStorage.getItem('order_salt_playa_completed') === 'true';
        const banners = [
          ['node-10-banner-text', isChasmDone, '✓ 10 · WHISPERING CHASM (CLEARED)', '✦ 10 · WHISPERING CHASM ➔'],
          ['node-21-banner-text', isPlayaDone, '✓ 11 · THE SALT PLAYA (CROSSED)', '✦ 11 · THE SALT PLAYA ➔'],
          ['node-11-banner-text', isLexiconDone, '✓ 12 · NOMAD RUINS (SOLVED)', '✦ 12 · NOMAD RUINS (LEXICON) ➔']
        ];
        updatePathTabsUI();
        if (typeof window.updateDawnMapLayer === 'function') window.updateDawnMapLayer();
        if (window.Desert3D && typeof window.Desert3D.refresh === 'function') {
          window.Desert3D.refresh();
        }
        banners.forEach(([id, done, doneText, openText]) => {
          const el = document.getElementById(id);
          if (!el) return;
          el.textContent = done ? doneText : openText;
          el.setAttribute('fill', done ? '#a7f3d0' : '#fde68a');
        });
      }
      window.updateDesertMapMarkers = updateDesertMapMarkers;
      window.updatePathTabsUI = updatePathTabsUI;

      if (tabConstellation) tabConstellation.addEventListener('click', () => {
        if (!cue('paper') && sfx) sfx.playMechanicalClick();
        switchMapPath('constellation', true);
      });

      if (tabDesert) tabDesert.addEventListener('click', () => {
        if (!cue('paper') && sfx) sfx.playMechanicalClick();
        switchMapPath('desert', true);
      });

      const tabStage = document.getElementById('btn-tab-path-stage');
      if (tabStage) tabStage.addEventListener('click', () => {
        if (!cue('paper') && sfx) sfx.playMechanicalClick();
        switchMapPath('stage', true);
      });

      const tabPeaks = document.getElementById('btn-tab-path-peaks');
      if (tabPeaks) tabPeaks.addEventListener('click', () => {
        if (!cue('paper') && sfx) sfx.playMechanicalClick();
        switchMapPath('peaks', true);
      });

      document.querySelectorAll('.footer-lore-crest .crest-star').forEach((star) => {
        star.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetPath = star.getAttribute('data-path');
          if (targetPath) {
            if (!canSwitchToPath(targetPath)) return;
            if (!cue('paper') && sfx) sfx.playMechanicalClick();
            switchMapPath(targetPath, true);
          }
        });
      });

      window.switchMapPath = switchMapPath;

      // 2. The Whispering Chasm itself lives in hub/js/stations/s10-whispering-chasm.js (the walk behind Hermes)

      // Initial Path Evaluation on load:
      // Silvia: desert once Station 09 / storm / desert unlock is live (shows Transceiver Offline).
      // Carles: only if saved/forced desert (tester keeps free path choice).
      const wireDone = localStorage.getItem('order_field_wire_completed') === 'true';
      const desertUnlocked = localStorage.getItem('order_desert_path_unlocked') === 'true';
      const sandstormLive =
        localStorage.getItem('order_sandstorm_active') === 'true' ||
        localStorage.getItem('seeker_silvia_sandstorm_active') === 'true';
      const cipherDone =
        typeof window.getSeekerCipherCompleted === 'function'
          ? window.getSeekerCipherCompleted()
          : localStorage.getItem('order_cipher_completed') === 'true';
      const activeSeeker = (window.currentSeeker || localStorage.getItem('the_eclipse_active_seeker') || 'Silvia');
      const isCarles = activeSeeker.toLowerCase() === 'carles';
      const urlParams = new URLSearchParams(window.location.search);
      const forceDesert = urlParams.get('path') === 'desert';
      const silviaDesertLive = !isCarles && (wireDone || desertUnlocked || sandstormLive || cipherDone);
      const stageOpen = localStorage.getItem('order_oracle_horizon_completed') === 'true';
      if ((urlParams.get('path') === 'peaks' || currentMapPath === 'peaks') && peaksOpen()) {
        switchMapPath('peaks', true);
      } else if (urlParams.get('path') === 'stage' && stageOpen) {
        switchMapPath('stage', true);
      } else if (currentMapPath === 'stage' || (stageOpen && !isCarles && !forceDesert)) {
        switchMapPath('stage', true);
      } else if (forceDesert || currentMapPath === 'desert' || silviaDesertLive) {
        switchMapPath('desert', true);
      } else {
        switchMapPath('constellation', false);
      }

    })();
