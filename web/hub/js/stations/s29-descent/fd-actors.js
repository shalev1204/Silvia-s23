/* The Frozen Descent · actors (window.FDActors). Two procedural figures on sleds, built from simple solids and posed by a
   handful of eased channels (no skinning, no textures):
     FDActors.hermes(T, opts) → Silvia on the observatory's old wooden sled (the player; the name keeps the CORE's API)
     FDActors.scout(T, opts)  → the courier of the Ashes on his dark sled, a silver bell on its prow
   Each returns { group, setState(name, o), update(dt, ctx), reset(state), cheer(), reach(p), setGlow(k), nervous(), taunt(),
   lookBack() }. The group's origin is the middle of the sled's runners on the snow; +z is behind, the sled faces -z.
   States: idle, run, laneLeft, laneRight, jump, fall, land, roll (ducked flat), stumble, crash, getUp, spin, flip,
   victory · courier: run, jump, vault, roll, lookBack, taunt, nervous, caught, flee. Plain ES2017, no modules. */
(function () {
  'use strict';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function damp(k, dt) { return 1 - Math.exp(-k * dt); }

  function mats(T, pal) {
    var out = {};
    Object.keys(pal).forEach(function (k) {
      var c = pal[k];
      out[k] = new T.MeshStandardMaterial({ color: c[0], roughness: c[1] != null ? c[1] : 0.85, metalness: c[2] || 0, flatShading: !!c[3] });
    });
    return out;
  }

  // ------------------------------------------------------------------------------------------------ the sled
  function buildSled(T, M, dark) {
    var sled = new T.Group();
    var wood = dark ? M.darkWood : M.wood, iron = dark ? M.iron : M.brass;
    // two runners: a flat bar and a curl at the prow
    [-0.36, 0.36].forEach(function (x) {
      var bar = new T.Mesh(new T.BoxGeometry(0.06, 0.05, 1.5), iron);
      bar.position.set(x, 0.025, 0.05);
      sled.add(bar);
      var curl = new T.Mesh(new T.TorusGeometry(0.16, 0.028, 6, 12, Math.PI * 1.1), iron);
      curl.rotation.y = Math.PI / 2;
      curl.position.set(x, 0.17, -0.7);
      sled.add(curl);
      for (var k = 0; k < 3; k++) {   // the struts
        var st = new T.Mesh(new T.BoxGeometry(0.05, 0.2, 0.05), wood);
        st.position.set(x, 0.13, -0.45 + k * 0.5);
        sled.add(st);
      }
    });
    // the deck: slats across
    for (var i = 0; i < 6; i++) {
      var sl = new T.Mesh(new T.BoxGeometry(0.86, 0.04, 0.2), wood);
      sl.position.set(0, 0.25, -0.55 + i * 0.22);
      sled.add(sl);
    }
    var rail = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 1.25), wood);
    rail.position.set(-0.43, 0.3, 0); sled.add(rail);
    var rail2 = rail.clone(); rail2.position.x = 0.43; sled.add(rail2);
    var prow = new T.Mesh(new T.BoxGeometry(0.9, 0.07, 0.07), iron);
    prow.position.set(0, 0.3, -0.66); sled.add(prow);
    return sled;
  }

  // ------------------------------------------------------------------------------------------------ a seated figure
  // returns { root, torso, head, hood, armL, armR, legs, scarf[] } (torso pivots at the hips)
  function buildFigure(T, M, look) {
    var f = {};
    f.root = new T.Group();
    f.hips = new T.Group(); f.hips.position.set(0, 0.32, 0.18); f.root.add(f.hips);
    // legs forward along the deck (seated), boots at the prow
    f.legs = new T.Group(); f.hips.add(f.legs);
    [-0.13, 0.13].forEach(function (x) {
      var th = new T.Mesh(new T.CylinderGeometry(0.085, 0.075, 0.5, 8), M.trousers);
      th.rotation.x = Math.PI / 2 - 0.12; th.position.set(x, 0.06, -0.24); f.legs.add(th);
      var boot = new T.Mesh(new T.BoxGeometry(0.13, 0.16, 0.22), M.boot);
      boot.position.set(x, 0.02, -0.55); f.legs.add(boot);
    });
    // torso and cloak
    f.torso = new T.Group(); f.hips.add(f.torso);
    var body = new T.Mesh(new T.CylinderGeometry(0.17, 0.23, 0.56, 10), M.coat);
    body.position.y = 0.3; f.torso.add(body);
    var cloak = new T.Mesh(new T.ConeGeometry(0.36, 0.62, 12, 1, true), M.cloak);
    cloak.position.set(0, 0.28, 0.05); f.torso.add(cloak);
    f.cloak = cloak;
    var trim = new T.Mesh(new T.TorusGeometry(0.33, 0.018, 4, 18), M.trim);
    trim.rotation.x = Math.PI / 2; trim.position.set(0, 0.0, 0.05); f.torso.add(trim);
    var belt = new T.Mesh(new T.CylinderGeometry(0.205, 0.205, 0.05, 10), M.trim);
    belt.position.y = 0.12; f.torso.add(belt);
    // head and hood
    f.head = new T.Group(); f.head.position.set(0, 0.66, 0); f.torso.add(f.head);
    var face = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), M.skin);
    face.position.set(0, 0.02, -0.01); f.head.add(face);
    f.face = face;
    var hood = new T.Mesh(new T.SphereGeometry(0.17, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), M.hood);
    hood.position.set(0, 0.04, 0.03); hood.rotation.x = -0.35; f.head.add(hood);
    if (look.fur) {
      var fur = new T.Mesh(new T.TorusGeometry(0.13, 0.04, 6, 16), M.fur);
      fur.position.set(0, 0.02, -0.08); f.head.add(fur);
    }
    if (look.mask) {   // the courier: a shadowed face, no features
      var shade = new T.Mesh(new T.SphereGeometry(0.115, 10, 8), M.shadow);
      shade.position.set(0, 0.01, -0.03); f.head.add(shade);
      var eyes = new T.Mesh(new T.BoxGeometry(0.1, 0.012, 0.01), M.glint);
      eyes.position.set(0, 0.03, -0.14); f.head.add(eyes);
    } else {
      var hair = new T.Mesh(new T.SphereGeometry(0.135, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45), M.hair);
      hair.position.set(0, 0.05, 0.01); f.head.add(hair);
    }
    // arms: shoulder pivots
    function arm(side) {
      var g = new T.Group(); g.position.set(side * 0.22, 0.52, 0); f.torso.add(g);
      var up = new T.Mesh(new T.CylinderGeometry(0.06, 0.055, 0.32, 8), M.coat);
      up.position.y = -0.16; g.add(up);
      var fore = new T.Group(); fore.position.y = -0.32; g.add(fore);
      var lo = new T.Mesh(new T.CylinderGeometry(0.052, 0.045, 0.28, 8), M.coat);
      lo.position.y = -0.14; fore.add(lo);
      var glove = new T.Mesh(new T.SphereGeometry(0.055, 8, 6), M.glove);
      glove.position.y = -0.3; fore.add(glove);
      g.userData.fore = fore;
      return g;
    }
    f.armL = arm(-1); f.armR = arm(1);
    // the scarf: three links that trail behind and flutter with speed
    f.scarf = [];
    var prev = f.torso, base = new T.Vector3(0.05, 0.6, 0.12);
    for (var i = 0; i < 3; i++) {
      var g = new T.Group();
      if (i === 0) g.position.copy(base); else g.position.set(0, 0, 0.2);
      var piece = new T.Mesh(new T.BoxGeometry(0.11, 0.025, 0.22), M.scarf);
      piece.position.z = 0.1; g.add(piece);
      prev.add(g); prev = g;
      f.scarf.push(g);
    }
    return f;
  }

  function blobShadow(T) {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(10,20,40,0.55)'); gr.addColorStop(1, 'rgba(10,20,40,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    var tex = new T.CanvasTexture(c);
    var m = new T.Mesh(new T.PlaneGeometry(1.5, 2.1), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.02;
    m.renderOrder = 1;
    return m;
  }

  // ------------------------------------------------------------------------------------------------ the shared pose engine
  // channels eased toward targets each frame: lean (roll), pitch (torso forward), crouch, armL/armR raise, head turn,
  // stand (0 seated .. 1 standing up), tipped (sled on its side), tumble (crash spin)
  function poser(f, sled, group, opts) {
    var ch = { lean: 0, pitch: 0, crouch: 0, armL: 0, armR: 0, look: 0, stand: 0, tip: 0, tumble: 0, wob: 0, squash: 0, wave: 0 };
    var tg = Object.assign({}, ch);
    var api = { state: 'idle', t: 0, overlay: null, overlayT: 0, glow: 0, ph: 0, hold: 0 };
    function set(name, o) {
      o = o || {};
      var over = { laneLeft: 1, laneRight: 1, lookBack: 1, taunt: 1, nervous: 1, cheer: 1, reach: 1 };
      if (over[name]) { api.overlay = name; api.overlayT = name === 'reach' ? 0.45 : name === 'cheer' ? 0.7 : name === 'taunt' ? 0.9 : name === 'lookBack' ? 0.9 : 0.35; api.overlayDir = o.dir; return; }
      if (api.state === name && !o.restart) return;
      api.state = name; api.t = 0;
      if (name === 'land') ch.squash = 1;
      if (name === 'stumble') ch.wob = 1;
    }
    function targets(ctx) {
      var s = api.state, sp = (ctx && ctx.speed) || 0;
      tg.lean = 0; tg.pitch = 0.08 + clamp(sp / 22, 0, 1) * 0.18; tg.crouch = 0; tg.armL = 0.25; tg.armR = 0.25; tg.look = 0;
      tg.stand = 0; tg.tip = 0; tg.tumble = 0; tg.wave = 0;
      if (s === 'idle') { tg.pitch = 0.02; tg.armL = 0.15; tg.armR = 0.15; }
      if (s === 'jump') { tg.crouch = 0.6; tg.pitch = 0.3; tg.armL = 0.9; tg.armR = 0.9; }
      if (s === 'fall') { tg.crouch = 0.2; tg.pitch = -0.1; tg.armL = 1.2; tg.armR = 1.2; }
      if (s === 'roll' || s === 'duck') { tg.pitch = 1.25; tg.crouch = 0.4; tg.armL = 0.05; tg.armR = 0.05; }
      if (s === 'spin' || s === 'flip') { tg.crouch = 0.5; tg.armL = 1.6; tg.armR = 1.6; tg.pitch = s === 'flip' ? 0.6 : 0.2; }
      if (s === 'stumble') { tg.armL = 1.4; tg.armR = 0.6; tg.pitch = -0.15; }
      if (s === 'crash' || s === 'fall_off') { tg.tumble = 1; tg.tip = 1; tg.armL = 1.8; tg.armR = 1.5; }
      if (s === 'getUp') { tg.pitch = 0.4; tg.armL = 0.5; tg.armR = 0.5; }
      if (s === 'victory') { tg.stand = 1; tg.armR = 2.7; tg.armL = 0.4; tg.pitch = -0.05; }
      if (s === 'caught') { tg.tip = 1; tg.pitch = -0.4; tg.armL = 1.6; tg.armR = 1.6; }
      if (s === 'flee') { tg.stand = 1; tg.tip = 1; tg.pitch = 0.3; }
      // overlays on top
      var o = api.overlay;
      if (o === 'laneLeft') tg.lean = 0.42;
      if (o === 'laneRight') tg.lean = -0.42;
      if (o === 'lookBack' || o === 'nervous') tg.look = 2.2;
      if (o === 'taunt') { tg.look = 2.0; tg.armR = 2.4; tg.wave = 1; }
      if (o === 'cheer') { tg.armR = 2.6; tg.armL = 0.9; }
      if (o === 'reach') { tg.armR = 1.9; tg.lean = (api.overlayDir || 0) * 0.2; }
      // steering lean from the sideways velocity (ctx.x vs the lane), only when no overlay drives it
      if (!o && ctx && ctx.lane != null && ctx.x != null && s === 'run') tg.lean = clamp(-((-2.2 + ctx.lane * 2.2) - ctx.x) * 0.18, -0.35, 0.35);
    }
    function update(dt, ctx) {
      api.t += dt;
      if (api.overlayT > 0) { api.overlayT -= dt; if (api.overlayT <= 0) api.overlay = null; }
      targets(ctx);
      var k = damp(12, dt), ks = damp(5, dt);
      Object.keys(tg).forEach(function (n) { if (n !== 'squash' && n !== 'wob') ch[n] += (tg[n] - ch[n]) * (n === 'stand' || n === 'tip' ? ks : k); });
      ch.squash = Math.max(0, ch.squash - dt * 5);
      ch.wob = Math.max(0, ch.wob - dt * 2.2);
      var sp = (ctx && ctx.speed) || 0;
      api.ph += dt * (2 + sp * 0.35);
      // body
      var bob = (api.state === 'run' && ctx && ctx.onGround) ? Math.sin(api.ph * 2.2) * 0.012 * clamp(sp / 15, 0, 1.4) : 0;
      f.hips.position.y = 0.32 + bob - ch.crouch * 0.06 + ch.stand * 0.5;
      f.hips.position.z = 0.18 - ch.stand * 0.25;
      f.torso.rotation.x = -ch.pitch + Math.sin(api.t * 22) * 0.12 * ch.wob;
      f.torso.rotation.z = ch.lean * 0.8 + Math.sin(api.t * 17) * 0.22 * ch.wob;
      f.legs.rotation.x = ch.stand * 1.45;
      f.legs.position.y = -ch.stand * 0.05;
      f.head.rotation.y = ch.look;
      f.head.rotation.x = ch.pitch * 0.5 - (api.state === 'roll' ? 0.2 : 0);
      f.armL.rotation.x = 0.75 + ch.armL * 0.85; f.armL.rotation.z = -0.12 - ch.armL * 0.12;
      f.armR.rotation.x = 0.75 + ch.armR * 0.85 + Math.sin(api.t * 14) * 0.4 * ch.wave; f.armR.rotation.z = 0.12 + ch.armR * 0.12;
      f.armL.userData.fore.rotation.x = 0.5 - ch.armL * 0.15; f.armR.userData.fore.rotation.x = 0.5 - ch.armR * 0.15;
      // the whole figure squashes on landing
      var sq = ch.squash * 0.16;
      f.root.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
      // the sled leans into the turn a little, tips on its side when tipped
      sled.rotation.z = ch.lean * 0.25 + ch.tip * (opts.tipDir || 1) * 1.25;
      sled.position.y = ch.tip * 0.25;
      f.root.rotation.z = ch.lean * 0.25 + (api.state === 'flee' ? 0 : ch.tip * (opts.tipDir || 1) * 0.6);
      f.root.position.x = ch.tip * (opts.tipDir || 1) * 0.35;
      // crash: the rider tumbles forward off the sled
      if (ch.tumble > 0.02) {
        f.root.rotation.x = -ch.tumble * Math.min(1.6, api.t * 4);
        f.root.position.z = -ch.tumble * Math.min(1.2, api.t * 3);
        f.root.position.y = Math.max(0, Math.sin(Math.min(1, api.t * 2) * Math.PI) * 0.5) * ch.tumble;
      } else if (api.state !== 'flee') { f.root.rotation.x = 0; f.root.position.z = 0; f.root.position.y = 0; }
      // the scarf trails and flutters with speed
      var fl = clamp(sp / 18, 0.15, 1.2);
      for (var i = 0; i < f.scarf.length; i++) {
        f.scarf[i].rotation.x = (i === 0 ? 0.35 - 0.2 * fl : 0.05) + Math.sin(api.ph * 3.1 + i * 1.3) * 0.25 * fl;
        f.scarf[i].rotation.y = Math.sin(api.ph * 2.3 + i) * 0.2 * fl;
      }
      if (f.cloak) f.cloak.scale.z = 1 + 0.25 * fl + Math.sin(api.ph * 4) * 0.04 * fl;
    }
    return { api: api, set: set, update: update, ch: ch };
  }

  // ================================================================================================ Silvia on the old sled
  function hermes(T, opts) {
    opts = opts || {};
    var M = mats(T, {
      wood: [0x8a5a32, 0.8], darkWood: [0x3a2c26, 0.85], brass: [0xc9a24a, 0.45, 0.6], iron: [0x3a3f48, 0.5, 0.5],
      coat: [0x1e2f63, 0.85], cloak: [0x172656, 0.9], trim: [0xd8b46a, 0.5, 0.4], hood: [0x1b2b5e, 0.9],
      fur: [0xeee8dc, 1.0], skin: [0xe8c4a2, 0.75], hair: [0x3b2416, 0.8], trousers: [0x2a2430, 0.9], boot: [0x3a2618, 0.8],
      glove: [0x6e4420, 0.8], scarf: [0xe3b85a, 0.7], shadow: [0x05070c, 1], glint: [0xffd27a, 0.4]
    });
    M.cloak.side = T.DoubleSide;
    var group = new T.Group();
    var sled = buildSled(T, M, false);
    group.add(sled);
    var f = buildFigure(T, M, { fur: true });
    group.add(f.root);
    var shadow = blobShadow(T);
    group.add(shadow);
    // a warm glow ring under the sled at high flow (setGlow)
    var glowMat = new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
    var glow = new T.Mesh(new T.RingGeometry(0.55, 0.95, 28), glowMat);
    glow.rotation.x = -Math.PI / 2; glow.position.y = 0.04; group.add(glow);
    // the courier's bell she holds up at the end (shown in victory)
    var bell = new T.Mesh(new T.SphereGeometry(0.09, 12, 10), new T.MeshStandardMaterial({ color: 0xe8eef6, metalness: 0.35, roughness: 0.3, emissive: 0x5a6a80, emissiveIntensity: 0.6 }));
    bell.position.y = -0.36; bell.visible = false; f.armR.userData.fore.add(bell);
    if (opts.castShadow) group.traverse(function (m) { if (m.isMesh && m !== shadow && m !== glow) m.castShadow = true; });
    var P = poser(f, sled, group, { tipDir: 1 });
    var glowK = 0;
    function emit(n) { try { if (typeof opts.onEvent === 'function') opts.onEvent(n); } catch (e) {} }
    return {
      group: group,
      setState: function (s, o) {
        P.set(s, o);
        if (s === 'victory') { bell.visible = true; setTimeout(function () { emit('grab'); }, 350); }
        if (s === 'idle' || s === 'run' || s === 'getUp') bell.visible = false;
      },
      update: function (dt, ctx) {
        P.update(dt, ctx);
        var gy = ctx && ctx.groundY != null ? ctx.groundY : 0;
        shadow.position.y = (gy - group.position.y) + 0.03;
        var h = Math.max(0, group.position.y - gy);
        shadow.scale.setScalar(clamp(1 - h * 0.15, 0.35, 1));
        shadow.material.opacity = clamp(1 - h * 0.18, 0.2, 1);
        shadow.rotation.z = -group.rotation.y;
        glowMat.opacity += ((glowK ? 0.35 + Math.sin(P.api.t * 6) * 0.1 : 0) - glowMat.opacity) * damp(6, dt);
        glow.visible = glowMat.opacity > 0.01;
      },
      reset: function (s) { P.api.state = ''; P.api.overlay = null; Object.keys(P.ch).forEach(function (k) { P.ch[k] = 0; }); P.set(s || 'idle', { restart: true }); bell.visible = false; },
      cheer: function () { P.set('cheer'); }, reach: function (pt) { P.set('reach', { dir: pt && pt.x != null ? clamp(pt.x - group.position.x, -1, 1) : 0 }); },
      setGlow: function (k) { glowK = k; }, nervous: function () {}, taunt: function () {}, lookBack: function () {},
      parts: { sled: sled, figure: f }
    };
  }

  // ================================================================================================ the courier of the Ashes
  function scout(T, opts) {
    opts = opts || {};
    var M = mats(T, {
      wood: [0x4a3a30, 0.85], darkWood: [0x2a221e, 0.9], brass: [0x8a8f98, 0.4, 0.7], iron: [0x2c3038, 0.5, 0.6],
      coat: [0x3d424c, 0.9], cloak: [0x30343c, 0.95], trim: [0x8b929e, 0.6, 0.3], hood: [0x2e323a, 0.95],
      fur: [0x9aa0a8, 1], skin: [0x1a1c20, 1], hair: [0x111111, 1], trousers: [0x23262c, 0.9], boot: [0x1c1a18, 0.85],
      glove: [0x2a2622, 0.9], scarf: [0x55606e, 0.8], shadow: [0x05070c, 1], glint: [0xcfe0ff, 0.3]
    });
    M.cloak.side = T.DoubleSide;
    M.glint.emissive = new T.Color(0x9fc0ff); M.glint.emissiveIntensity = 0.8;
    var group = new T.Group();
    var sled = buildSled(T, M, true);
    group.add(sled);
    // the silver bell on the prow, on a leather strap
    var bellMat = new T.MeshStandardMaterial({ color: 0xeef2f8, metalness: 0.4, roughness: 0.3, emissive: 0x4a5a70, emissiveIntensity: 0.6 });
    var bell = new T.Mesh(new T.SphereGeometry(0.1, 14, 10), bellMat);
    bell.position.set(0, 0.42, -0.7); sled.add(bell);
    var strap = new T.Mesh(new T.BoxGeometry(0.03, 0.12, 0.03), M.boot);
    strap.position.set(0, 0.55, -0.7); sled.add(strap);
    var f = buildFigure(T, M, { mask: true });
    group.add(f.root);
    var shadow = blobShadow(T);
    group.add(shadow);
    if (opts.castShadow) group.traverse(function (m) { if (m.isMesh && m !== shadow) m.castShadow = true; });
    var P = poser(f, sled, group, { tipDir: -1 });
    var flee = 0;
    return {
      group: group,
      bell: bell,
      setState: function (s, o) {
        P.set(s, o);
        if (s === 'caught') bell.visible = false;   // torn off in the fall: it is in Silvia's hand now
      },
      update: function (dt, ctx) {
        P.update(dt, ctx);
        var st = P.api.state;
        // bell swings
        bell.rotation.z = Math.sin(P.api.ph * 3.3) * 0.5;
        if (st === 'flee') {
          flee += dt;
          // he gets up off the tipped sled and runs away into the powder on foot, then fades into the snow
          var run = Math.max(0, flee - 0.4);
          f.root.position.set(1.2 + run * 1.6, Math.abs(Math.sin(run * 9)) * 0.08, -run * 3.2);
          f.root.rotation.set(0, -0.5, 0);
          f.legs.rotation.x = 1.45 + Math.sin(run * 9) * 0.5;
          var a = clamp(1 - (flee - 2.2) / 1.2, 0, 1);
          f.root.visible = a > 0.02;
          f.root.scale.setScalar(0.4 + 0.6 * a);
        } else {
          flee = 0; f.root.visible = true; f.root.rotation.y = 0;
        }
        var gy = ctx && ctx.groundY != null ? ctx.groundY : 0;
        shadow.position.y = (gy - group.position.y) + 0.03;
        var h = Math.max(0, group.position.y - gy);
        shadow.scale.setScalar(clamp(1 - h * 0.15, 0.35, 1));
      },
      reset: function (s) {
        P.api.state = ''; P.api.overlay = null; Object.keys(P.ch).forEach(function (k) { P.ch[k] = 0; });
        P.set(s || 'run', { restart: true }); bell.visible = true; flee = 0; f.root.visible = true; f.root.scale.setScalar(1);
        f.root.position.set(0, 0, 0); f.root.rotation.set(0, 0, 0);
      },
      lookBack: function () { P.set('lookBack'); }, nervous: function () { P.set('nervous'); }, taunt: function () { P.set('taunt'); },
      cheer: function () {}, reach: function () {}, setGlow: function () {},
      parts: { sled: sled, figure: f }
    };
  }

  window.FDActors = { hermes: hermes, scout: scout, rider: hermes, courier: scout };
})();
