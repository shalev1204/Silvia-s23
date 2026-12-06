// 🛠 Tester console (Carles only; the Operator's decisions of 6-12-2026, scratch/verifications/tester_console/BRIEF.md).
// A small button opens a side drawer with:
//   · Mirror Silvia: Carles's journey becomes an exact copy of her latest cloud save (read-only RPC; her rows and her vault
//     are never written). Carles keeps his identity (the device keys); her seeker_silvia_* keys become seeker_carles_*.
//   · The timeline: every station "At the door" or "Just won", and "Back to the start". A jump starts from Silvia's save
//     (fresh, else the copy the last Mirror kept, else the journey as it is), rewinds it to the target or completes the
//     stations after her point by canon (hub/js/tester-ledger.js), then reloads. After any jump nothing has been seen.
//   · Skip waits: the Stage intervals, the Tower watches and the walks under way end at once (a device setting).
//   · «Previously on…».
// Nothing here loads or acts for Silvia: the script stops at once unless isAdminTester(), and every write needs Carles active.
(function initTesterConsole() {
  'use strict';
  if (!(typeof window.isAdminTester === 'function' && window.isAdminTester())) return;

  var SKIP_KEY = 'eclipse_cloud_tester_skip_waits';   // device keys (eclipse_cloud_*): never synced, kept across profile swaps
  var CACHE_KEY = 'eclipse_cloud_tester_silvia';
  var OPEN_KEY = 'eclipse_tester_open_node';            // sessionStorage: the map node to show after a jump
  var DEVICE_KEYS = ['the_eclipse_active_seeker', 'the_eclipse_gate_ok_at', 'hub_sidebar_collapsed'];
  var LS = window.localStorage;
  function get(k) { try { return LS.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { LS.setItem(k, v); } catch (e) {} }
  function del(k) { try { LS.removeItem(k); } catch (e) {} }
  function json(k, d) { try { var v = JSON.parse(get(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function isDevice(k) { return DEVICE_KEYS.indexOf(k) >= 0 || k.indexOf('eclipse_profile_vault_') === 0 || k.indexOf('eclipse_cloud_') === 0; }
  function carlesActive() { return String(get('the_eclipse_active_seeker') || '').toLowerCase() === 'carles'; }
  function journey() { var out = {}, i, k; for (i = 0; i < LS.length; i++) { k = LS.key(i); if (k && !isDevice(k)) out[k] = LS.getItem(k); } return out; }
  function toast(m) { if (typeof window.showDesertToast === 'function') window.showDesertToast(m); }

  // ---------------------------------------------------------------- Skip waits: a tester bypass of the existing gates
  function skipping() { return typeof window.testerSkipsWaits === 'function' && window.testerSkipsWaits(); }
  function wrapGate(api, onSkip) {
    if (!api || api.__tester) return;
    var remaining = api.remaining, opensIn = api.opensIn;
    api.remaining = function (node) { var ms = remaining.apply(api, arguments); if (ms > 0 && skipping()) { onSkip(node); return 0; } return ms; };
    api.opensIn = function (node) { var w = opensIn.apply(api, arguments); if (w && skipping()) { onSkip(node); return ''; } return w; };
    api.__tester = true;
  }
  wrapGate(window.EclipseStagePause, function (n) { window.EclipseStagePause.skip(n); });
  wrapGate(window.EclipsePeakWatch, function (n) { if (n === 49) set('order_peaks_march_bypassed', 'true'); else window.EclipsePeakWatch.skip(n); });

  // ---------------------------------------------------------------- Silvia's save (read-only)
  function fetchSilvia() {
    var cfg = window.ECLIPSE_CLOUD || {};
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') return Promise.reject(new Error('no cloud config'));
    return fetch(cfg.url.replace(/\/+$/, '') + '/rest/v1/rpc/eclipse_latest_save', {
      method: 'POST', headers: { 'apikey': cfg.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_seeker: 'silvia' })
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (res) {
        if (Array.isArray(res)) res = res[0];
        if (!res || !res.progress || typeof res.progress !== 'object' || !Object.keys(res.progress).length) throw new Error('no save for Silvia');
        return { saved_at: res.saved_at || '', progress: res.progress };
      });
  }
  function cached() { var c = json(CACHE_KEY, null); return c && c.progress && typeof c.progress === 'object' ? c : null; }
  function keepCache(save) { try { LS.setItem(CACHE_KEY, JSON.stringify({ saved_at: save.saved_at, progress: save.progress })); } catch (e) {} }
  // Her journey as Carles's: no device keys, and her seeker_silvia_* keys become his seeker_carles_* (hers win over any stale copy of his).
  // Her seeker_silvia_* keys stay too, as in her own journey (the Hub writes some of them on every boot); a profile swap packs them away.
  function asCarles(progress) {
    var out = {};
    Object.keys(progress).forEach(function (k) { if (!isDevice(k)) out[k] = String(progress[k]); });
    Object.keys(progress).forEach(function (k) { if (k.indexOf('seeker_silvia_') === 0) out['seeker_carles_' + k.slice(14)] = String(progress[k]); });
    return out;
  }
  // Stop the cloud (its last real changes go up first), then make the journey exactly `keys`
  function replaceJourney(keys) {
    if (window.EclipseCloud && window.EclipseCloud.hold) window.EclipseCloud.hold();
    Object.keys(journey()).forEach(del);
    Object.keys(keys).forEach(function (k) { set(k, keys[k]); });
  }
  function when(iso) {
    var d = new Date(iso);
    return isNaN(d) ? (iso || 'an unknown time') : d.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function mirror() {
    if (!carlesActive()) { toast('Switch to Carles first.'); return; }
    setBusy('Reading Silvia’s save…');
    fetchSilvia().then(function (save) {
      setBusy('');
      if (!window.confirm('Replace your progress with Silvia’s from ' + when(save.saved_at) + '?')) return;
      keepCache(save);
      replaceJourney(asCarles(save.progress));
      storyPointLived();
      reload(null);
    }).catch(function (e) { setBusy(''); toast('Could not read Silvia’s save: ' + (e && e.message || e)); });
  }

  // The one-shot story point (story-point.js) is marked as lived: a journey saved before it (the archive's 30 Nov save, an old
  // cached copy) would otherwise be put back on the story point at the reload, and the Mirror or the jump undone
  function storyPointLived() { set('order_story_stage_v4', 'done'); set('order_story_stage_v5', 'done'); }

  // ---------------------------------------------------------------- The jump engine (needs tester-ledger.js)
  function base() {
    return fetchSilvia().then(function (save) { keepCache(save); return { from: 'Silvia’s save of ' + when(save.saved_at), keys: asCarles(save.progress) }; })
      .catch(function () {
        var c = cached();
        if (c) return { from: 'the copy of ' + when(c.saved_at) + ' (offline)', keys: asCarles(c.progress) };
        return { from: 'your current progress (no copy of Silvia’s save)', keys: journey() };
      });
  }
  function games() { return window.TesterDesert.games; }
  function lastWon() { var g = games(), i; for (i = g.length - 1; i >= 0; i--) if (get(g[i].flag) === 'true') return i; return -1; }

  // Replays the satchel from the start up to rank T: the list, the spent list, and canon decisions for rooms she has not played
  function replayRelics(T, fromIdx) {
    var L = window.TesterLedger, list = L.BASE_RELICS.slice(), spent = [], have = {};
    list.forEach(function (id) { have[id] = true; });
    var owns = function (id) { return !!have[id] && spent.indexOf(id) < 0; };
    var D = function (k) { return get(k); };
    var apply = function (ops) {
      (ops || []).forEach(function (op) {
        var id = op[1];
        if (op[0] === 'gain') { have[id] = true; if (list.indexOf(id) < 0) list.push(id); }
        else if (op[0] === 'has') have[id] = true;
        else if (op[0] === 'spend') { if (spent.indexOf(id) < 0) spent.push(id); list = list.filter(function (x) { return x !== id; }); }
        else if (op[0] === 'unspend') spent = spent.filter(function (x) { return x !== id; });
      });
    };
    L.ORDER.forEach(function (id, i) {
      var s = L.S[id];
      if (4 * i + 2 > T) return;
      if (i >= fromIdx) canonDecisions(s, owns);
      var r = s.relics ? s.relics(D, owns) : {};
      apply(r.play);
      if (4 * i + 3 <= T) apply(r.road);
    });
    return { list: list, spent: spent };
  }
  // A room completed by canon takes her decision when she has made it, else the canon one
  function canonDecisions(s, owns) {
    (s.decide || []).forEach(function (k) {
      if (get(k) !== null) return;
      if (s.canonIf && s.canonIf[k]) { var v = s.canonIf[k](owns); if (v === true) v = (s.canon || {})[k]; if (typeof v === 'string') set(k, v); return; }
      if (s.canon && s.canon[k] != null) set(k, s.canon[k]);
    });
  }

  function trimWire(step, unreadFrom) {
    var W = window.TesterDesert.wire, hist = json('order_field_wire_choices', []);
    if (!Array.isArray(hist)) hist = [];
    hist = hist.slice(0, step);
    for (var s = hist.length; s < step; s++) hist.push(W.hasChoices(s) ? 0 : null);
    [2, 0, 1, 0].forEach(function (v, i) { if (i < step) hist[i] = v; });   // the storm replies are canon
    set('order_field_wire_step', String(step));
    set('order_field_wire_choices', JSON.stringify(hist));
    set('order_field_wire_completed', 'true');
    W.forgetFrom(unreadFrom);
    var times = json('order_wire_times', null);
    if (times && typeof times === 'object') {
      Object.keys(times).forEach(function (k) { var p = k.split(':'); if (p[0] === 'expedition' && parseInt(p[1], 10) >= unreadFrom) delete times[k]; });
      set('order_wire_times', JSON.stringify(times));
    }
    var starts = [0].concat(W.chapters()).sort(function (a, b) { return a - b; });
    ['order_wire_read2', 'order_wire_read'].forEach(function (key) {
      var r = json(key, null);
      if (!r || typeof r !== 'object') return;
      Object.keys(r).forEach(function (i) { if ((starts[+i] || 0) > step) delete r[i]; });
      set(key, JSON.stringify(r));
    });
  }

  // Makes the journey the story at `target` ({ id, at: 'door'|'won' }, or null for the start)
  function build(target) {
    var L = window.TesterLedger, TD = window.TesterDesert, g = games();
    var ti = target ? L.ORDER.indexOf(target.id) : -1;
    var T = target ? L.rank(target.id, target.at) : -1;
    var won = lastWon(), now = Date.now();
    // her own badge, if the journey already stands at a door (kept when the target is that same door)
    var had = { step: get('order_field_wire_step'), read: get('order_messenger_last_read_step'), unread: get('order_messenger_unread_count') };
    var clues = json('order_ashes_clues', {}) || {}, letters = json('order_aurelia_letters', {}) || {}, journal = json('order_journal', {}) || {};
    var wonAt = function (i) { return 4 * i + 2 <= T; };

    // 1. Rewind: every room won after the target is reset with what it set before and after (TesterDesert + the ledger)
    for (var i = g.length - 1; i >= 0; i--) {
      var s = L.S[g[i].id] || {};
      if (!wonAt(i)) { if (g[i].reset) g[i].reset(); (s.playKeys || []).concat(s.roadKeys || []).forEach(del); }
      else if (4 * i + 3 > T) (s.roadKeys || []).forEach(del);
    }
    if (!target) { TD.replayAll(); }
    // 2. Forward: rooms after her point, up to the target, won by canon
    for (i = won + 1; i <= ti; i++) {
      if (!wonAt(i)) break;
      var st = L.S[g[i].id];
      g[i].complete();
      (st.glyphs || []).forEach(function (l) { set('order_glyph_' + l, g[i].id); });
      (st.clues || []).forEach(function (c) { if (!clues[c]) clues[c] = now; });
      if (!journal[g[i].id]) journal[g[i].id] = { at: now - 86400000, fails: 0, notes: 0 };
      if (st.seal) set('order_sheet_seal_' + st.seal, 'true');
      if (st.pause) set('order_stage_pause_skipped_' + st.pause, 'true');
      if (st.watch) set('order_peak_watch_skipped_' + st.watch, 'true');
      var walk = (TD.arrival(g[i].id) || {}).walk; if (walk) set(walk, 'true');
    }
    // 3. The satchel, replayed from the start with her decisions (canon for rooms she has not played)
    var R = replayRelics(T, won + 1);
    set('order_inventory_relics', JSON.stringify(R.list));
    set('order_relics_spent', JSON.stringify(R.spent));
    ['seeker_carles_inventory_relics', 'seeker_silvia_inventory_relics'].forEach(function (k) { if (k === 'seeker_carles_inventory_relics' || get(k) !== null) set(k, JSON.stringify(R.list)); });
    if (!target) { del('order_inventory_relics'); del('order_relics_spent'); del('seeker_carles_inventory_relics'); }

    // 4. Where the story stands at the target
    var arr = target ? TD.arrival(target.id) : null, st0 = target ? L.S[target.id] : null, step = 0;
    if (target && target.at === 'door') {
      if (arr.walk) set(arr.walk, 'true');
      if (typeof arr.dawn === 'number') { set('order_dawn_step', String(arr.dawn)); set('order_cairn1_found', 'true'); }
      if (st0.pause) set('order_stage_pause_skipped_' + st0.pause, 'true');
      if (st0.watch) set('order_peak_watch_skipped_' + st0.watch, 'true');
      if (st0.seal) del('order_sheet_seal_' + st0.seal);
      if (ti > L.ORDER.indexOf('s14')) set('order_monolith_gate_seal1', String(get('order_seal_cairn_1') === 'true'));
      step = arr.wire;
      trimWire(step, step + 1);   // what was lived at the arrival step (the walk's events, its questions) stays
      // Hermes arrives as for Silvia (hub-core.js, the march events): she read the Wire when the walk began, and each
      // message of the walk that came while the chat was closed added one to the badge. Her own count when she stands here.
      set('order_messenger_last_read_step', String(step));
      var walkMsgs = (json('order_wire_marchev', {}) || {})[step] || [];
      var unread = had.step === String(step) && had.read === String(step) && parseInt(had.unread, 10) > 0 ? parseInt(had.unread, 10) : Math.max(1, walkMsgs.length);
      set('order_messenger_unread_count', String(unread));
    } else if (target) {
      // "just won": the room is won and the Wire waits at its door, unread, so opening it plays the debrief (step `floor`)
      var early = ti <= L.ORDER.indexOf('gates');
      step = early ? st0.floor : arr.wire;
      trimWire(step, early ? step : step + 1);
      del('order_messenger_last_read_step'); set('order_messenger_unread_count', '1');
      journal[target.id] = Object.assign({}, journal[target.id] || { fails: 0, notes: 0 }, { at: now });
      if (st0.node >= 49) set('order_peak_won_at_' + st0.node, String(now));
    }
    if (!target) step = 0;

    // 5. What the story had kept from after the target goes: glyphs, the Ashes' clues, Aurelia's letters, notebook pages, seals
    var rankOfId = function (id) { var k = L.ORDER.indexOf(id); return k < 0 ? -1 : 4 * k + 2; };
    Object.keys(journey()).forEach(function (k) {
      if (/^order_glyph_[a-z]$/.test(k) && rankOfId(get(k)) > T) del(k);
    });
    L.ORDER.forEach(function (id, k) {
      var s = L.S[id];
      (s.clues || []).forEach(function (c) { if (!wonAt(k)) delete clues[c]; });
      if (s.letter && !wonAt(k)) delete letters[s.letter];
      if (!wonAt(k)) delete journal[id];
      if (s.seal && !wonAt(k) && !(target && target.id === id && target.at === 'won')) del('order_sheet_seal_' + s.seal);
    });
    Object.keys(L.WIRE_CLUES).forEach(function (c) { if (step < L.WIRE_CLUES[c]) delete clues[c]; else if (!clues[c] && won < ti) clues[c] = now; });
    [['order_ashes_clues', clues], ['order_aurelia_letters', letters], ['order_journal', journal]].forEach(function (p) {
      if (Object.keys(p[1]).length) set(p[0], JSON.stringify(p[1])); else del(p[0]);
    });
    // the Ledger: the lines of rooms not won close, and a letter found only in them goes
    var eqs = TD.equations(), open = eqs.filter(function (e) { return !e.requires || get(e.requires) === 'true'; }), shut = eqs.filter(function (e) { return open.indexOf(e) < 0; });
    var keepL = {}; open.forEach(function (e) { keepL[e.l1] = keepL[e.l2] = true; });
    var dropL = {}; shut.forEach(function (e) { [e.l1, e.l2].forEach(function (l) { if (!keepL[l]) dropL[l] = true; }); });
    var lost = false;
    Object.keys(journey()).forEach(function (k) {
      var m = /^seeker_[a-z]+_(cipher_ledger|equations_resolved|equations_open_editors)$/.exec(k);
      if (!m) return;
      var o = json(k, null); if (!o || typeof o !== 'object') return;
      if (m[1] === 'cipher_ledger') Object.keys(dropL).forEach(function (l) { if (l in o) { delete o[l]; lost = true; } });
      else shut.forEach(function (e) { delete o[e.id]; });
      set(k, JSON.stringify(o));
    });
    if (lost) del('order_ledger_complete_seen');
    // the map opens on the path of the target
    set('order_active_map_path', ti >= L.ORDER.indexOf('s29') ? 'peaks' : ti >= L.ORDER.indexOf('s20') ? 'stage' : 'desert');
    del('order_stage_map_view');
    storyPointLived();

    // 6. Everything unseen: every film, How to play and gesture, before the target too; the mirror flashes the newest piece
    Object.keys(journey()).forEach(function (k) { if (L.SEEN.test(k) || L.SEEN_KEYS.indexOf(k) >= 0) del(k); });
    try { sessionStorage.removeItem('eclipse_previously_shown'); } catch (e) {}
    var frags = 0; L.ORDER.forEach(function (id, k) { if (L.S[id].fragment && wonAt(k)) frags++; });
    if (target && target.at === 'won' && st0.fragment) frags--;
    if (frags > 0) set('order_stage_mirror_seen', String(frags)); else del('order_stage_mirror_seen');
    return target ? (target.at === 'door' ? st0.node : null) : null;
  }

  function jump(target, label) {
    if (!carlesActive()) { toast('Switch to Carles first.'); return; }
    setBusy('Reading Silvia’s save…');
    Promise.all([base(), loadLedger()]).then(function (res) {
      var b = res[0];
      if (!window.confirm('Jump to ' + label + '?\nStarting from ' + b.from + '. Your progress is replaced.')) { setBusy(''); return; }
      replaceJourney(b.keys);
      var node = build(target);
      reload(node, target);
    }).catch(function (e) { setBusy(''); toast('Jump failed: ' + (e && e.message || e)); });
  }
  function reload(node, target) {
    try {
      if (node) sessionStorage.setItem(OPEN_KEY, JSON.stringify({ node: node, path: pathOf(target) }));
      sessionStorage.removeItem('eclipse_previously_shown');
    } catch (e) {}
    setTimeout(function () { window.location.reload(); }, 300);
  }
  function pathOf(target) {
    var L = window.TesterLedger, i = target && L ? L.ORDER.indexOf(target.id) : -1;
    return !L || i < 0 ? 'desert' : i >= L.ORDER.indexOf('s29') ? 'peaks' : i >= L.ORDER.indexOf('s20') ? 'stage' : 'desert';
  }
  // After a jump to a door, the map shows that station
  (function openAfterJump() {
    var want = null;
    try { want = JSON.parse(sessionStorage.getItem(OPEN_KEY) || 'null'); sessionStorage.removeItem(OPEN_KEY); } catch (e) { want = null; }
    if (!want || !want.node) return;
    window.addEventListener('load', function () {
      setTimeout(function () {
        try {
          if (typeof window.switchMapPath === 'function') window.switchMapPath(want.path, false);
          if (typeof window.selectMapNode === 'function') window.selectMapNode(want.node, true);
        } catch (e) {}
      }, 900);
    });
  })();

  var ledgerP = null;
  function loadLedger() {
    if (window.TesterLedger) return Promise.resolve();
    if (ledgerP) return ledgerP;
    ledgerP = new Promise(function (ok, ko) {
      var s = document.createElement('script'); s.src = './hub/js/tester-ledger.js'; s.async = true;
      s.onload = function () { ok(); }; s.onerror = function () { ledgerP = null; ko(new Error('ledger not loaded')); };
      document.head.appendChild(s);
    });
    return ledgerP;
  }

  // ---------------------------------------------------------------- The drawer
  var btn = null, drawer = null, statusEl = null, busyEl = null;
  function css() {
    if (document.getElementById('tester-console-css')) return;
    var l = document.createElement('link'); l.id = 'tester-console-css'; l.rel = 'stylesheet'; l.href = './hub/css/tester-console.css';
    document.head.appendChild(l);
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function setBusy(t) { if (busyEl) { busyEl.textContent = t; busyEl.hidden = !t; } }

  function pointText() {
    var g = games(), i = lastWon(), step = parseInt(get('order_field_wire_step') || '0', 10) || 0;
    if (i < 0) return step ? 'Before Cairn I' : 'The start';
    var a = window.TesterDesert.arrival(g[i].id) || {}, next = g[i + 1];
    if (!next) return g[i].tag + ' won';
    var na = window.TesterDesert.arrival(next.id) || {};
    if (step >= (na.wire || 999)) return next.tag + ' · at the door';
    return g[i].tag + ' · won' + (a.wire != null && step > a.wire + 1 ? ', on the road' : '');
  }
  function satchelCount() { try { return typeof window.getOwnedRelicIds === 'function' ? window.getOwnedRelicIds().length : 0; } catch (e) { return 0; } }
  function renderStatus() {
    if (!statusEl) return;
    statusEl.textContent = pointText() + ' · Wire ' + (get('order_field_wire_step') || 0) + ' · Satchel ' + satchelCount();
  }

  function build_ui() {
    if (btn) return;
    css();
    btn = el('button', 'tc-btn', '🛠'); btn.type = 'button'; btn.id = 'tester-console-btn';
    btn.title = 'Tester console'; btn.setAttribute('aria-label', 'Tester console'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'tester-console');
    drawer = el('aside', 'tc-drawer'); drawer.id = 'tester-console'; drawer.setAttribute('aria-label', 'Tester console'); drawer.hidden = true;
    var head = el('div', 'tc-head');
    head.appendChild(el('h2', '', 'Tester console'));
    var x = el('button', 'tc-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close the tester console'); x.addEventListener('click', function () { toggle(false); });
    head.appendChild(x);
    drawer.appendChild(head);
    statusEl = el('p', 'tc-status'); drawer.appendChild(statusEl);
    busyEl = el('p', 'tc-busy'); busyEl.hidden = true; busyEl.setAttribute('role', 'status'); drawer.appendChild(busyEl);
    if (!carlesActive()) drawer.appendChild(el('p', 'tc-warn', 'Switch to Carles to use the console.'));

    var top = el('div', 'tc-actions');
    var m = el('button', 'tc-act tc-mirror', '🪞 Mirror Silvia'); m.type = 'button'; m.title = 'Make your progress an exact copy of Silvia’s latest save'; m.addEventListener('click', mirror);
    top.appendChild(m);
    var prev = el('button', 'tc-act', '🎬 Show «Previously on…»'); prev.type = 'button'; prev.id = 'tester-previously';
    prev.addEventListener('click', function () { toggle(false); if (window.EclipsePreviously && window.EclipsePreviously.show) window.EclipsePreviously.show(); });
    top.appendChild(prev);
    var sw = el('label', 'tc-toggle'); var cb = el('input'); cb.type = 'checkbox'; cb.id = 'tester-skip-waits'; cb.checked = get(SKIP_KEY) === '1';
    cb.addEventListener('change', function () { if (cb.checked) set(SKIP_KEY, '1'); else del(SKIP_KEY); toast(cb.checked ? 'Waits skipped.' : 'Waits as for Silvia.'); });
    sw.appendChild(cb); sw.appendChild(el('span', '', 'Skip waits (intervals, watches, walks)'));
    top.appendChild(sw);
    drawer.appendChild(top);

    drawer.appendChild(el('h3', '', 'Jump to'));
    var list = el('ol', 'tc-line');
    var start = el('li', 'tc-row'); start.appendChild(el('span', 'tc-name', 'The start'));
    var sb = el('button', 'tc-go', 'Back to the start'); sb.type = 'button'; sb.addEventListener('click', function () { jump(null, 'the start'); });
    start.appendChild(sb); list.appendChild(start);
    var here = lastWon();
    games().forEach(function (g, i) {
      var li = el('li', 'tc-row' + (i <= here ? ' is-won' : ''));
      li.appendChild(el('span', 'tc-name', g.tag.replace('Station ', 'S') + ' · ' + g.label.split(' · ')[0]));
      [['door', 'At the door'], ['won', 'Just won']].forEach(function (a) {
        var b = el('button', 'tc-go', a[1]); b.type = 'button'; b.dataset.id = g.id; b.dataset.at = a[0];
        b.addEventListener('click', function () { jump({ id: g.id, at: a[0] }, g.tag + ' (' + a[1].toLowerCase() + ')'); });
        li.appendChild(b);
      });
      list.appendChild(li);
    });
    drawer.appendChild(list);
    drawer.appendChild(el('p', 'tc-note', 'Jumps start from Silvia’s latest save: her choices up to her point, the story’s canon after it. Films and How to play show again.'));

    btn.addEventListener('click', function () { toggle(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) toggle(false); });
    document.body.appendChild(drawer); document.body.appendChild(btn);
  }
  function toggle(force) {
    var open = force === undefined ? drawer.hidden : !!force;
    drawer.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('tester-console-open', open);
    if (open) { renderStatus(); loadLedger().catch(function () {}); }
  }

  // for the smoke and the proofs (scratch/verifications/tester_console/)
  window.TesterConsole = { build: build, replayRelics: replayRelics, asCarles: asCarles, mirror: mirror, jump: jump, loadLedger: loadLedger, pointText: pointText, toggle: function (f) { build_ui(); toggle(f); } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build_ui); else build_ui();
})();
