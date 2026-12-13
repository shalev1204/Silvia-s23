    // Ambient sound per station (docs/IDEAS_BACKLOG.md #4). While a station's game is on screen, a quiet bed of
    // synthesized sound plays under it (Web Audio, no files): wind on the Erg, water at the Four Wells, fire in
    // Tower II, the hum of the Oracle's chamber… It fades in when the game opens and out when it closes.
    // Each bed also carries a little music, composed while it plays: a plucked string and a reed flute walking a
    // desert mode over the bed's drone, with a frame drum when the place calls for one. The games add their own
    // moments on top through the same sound: stingers (a reveal, a victory, a fall) and effects (stone grinding,
    // bells, footsteps). Everything is synthesized here, offline and 0 MB.
    // On by default, low; the speaker button (always on screen) mutes it all, and the choice is remembered
    // (order_ambience_muted). Browsers only allow sound after a touch or a key, so the first one wakes it.
    window.EclipseAmbience = (function () {
      'use strict';
      var MUTE_KEY = 'order_ambience_muted';
      var MASTER = 0.22, FADE_S = 1.4, POLL_MS = 600, AHEAD_S = 0.35;

      // The modes the music walks (semitones above the root)
      var MODES = {
        hijaz: [0, 1, 4, 5, 7, 8, 10],
        kurd: [0, 1, 3, 5, 7, 8, 10],
        nahawand: [0, 2, 3, 5, 7, 8, 11],
        dorian: [0, 2, 3, 5, 7, 9, 10],
        minorPent: [0, 3, 5, 7, 10],
        majorPent: [0, 2, 4, 7, 9],
        lydian: [0, 2, 4, 6, 7, 9, 11]
      };
      // The frame drum, one bar of eighths: D a deep stroke, T a dry rim, . silence
      var DRUMS = { maqsum: 'DT.TD.T.', baladi: 'DD.TD.T.', walk: 'D...T...', slow: 'D.......', none: '' };
      // Music: root Hz, mode, tempo (bpm), drum, how often the string plays (0–1), how often the flute sings (0–1), level
      var MUSIC = {
        dawn: { root: 146.83, mode: 'majorPent', bpm: 66, drum: 'none', pluck: 0.32, ney: 0.35, level: 0.5 },
        canyon: { root: 220, mode: 'kurd', bpm: 56, drum: 'slow', pluck: 0.22, ney: 0.5, level: 0.5 },
        salt: { root: 164.81, mode: 'nahawand', bpm: 68, drum: 'walk', pluck: 0.38, ney: 0.25, level: 0.45 },
        camp: { root: 220, mode: 'dorian', bpm: 84, drum: 'baladi', pluck: 0.5, ney: 0.2, level: 0.5 },
        wells: { root: 196, mode: 'majorPent', bpm: 62, drum: 'none', pluck: 0.3, ney: 0.45, level: 0.45 },
        night: { root: 196, mode: 'minorPent', bpm: 52, drum: 'slow', pluck: 0.18, ney: 0.55, level: 0.45 },
        ridge: { root: 146.83, mode: 'hijaz', bpm: 76, drum: 'maqsum', pluck: 0.46, ney: 0.3, level: 0.5 },
        gates: { root: 130.81, mode: 'hijaz', bpm: 58, drum: 'slow', pluck: 0.26, ney: 0.45, level: 0.5 },
        labyrinth: { root: 164.81, mode: 'kurd', bpm: 70, drum: 'walk', pluck: 0.34, ney: 0.3, level: 0.45 },
        sanctum: { root: 196, mode: 'lydian', bpm: 54, drum: 'none', pluck: 0.2, ney: 0.5, level: 0.42 },
        stage: { root: 174.61, mode: 'nahawand', bpm: 60, drum: 'none', pluck: 0.28, ney: 0.4, level: 0.4 },
        wireDawn: { root: 146.83, mode: 'majorPent', bpm: 52, drum: 'none', pluck: 0.22, ney: 0.28, level: 0.28 },
        wireNoon: { root: 146.83, mode: 'hijaz', bpm: 58, drum: 'none', pluck: 0.24, ney: 0.22, level: 0.26 },
        wireDusk: { root: 164.81, mode: 'kurd', bpm: 50, drum: 'none', pluck: 0.20, ney: 0.32, level: 0.28 },
        wireNight: { root: 196.00, mode: 'minorPent', bpm: 46, drum: 'none', pluck: 0.16, ney: 0.36, level: 0.26 },
        wireFire: { root: 130.81, mode: 'hijaz', bpm: 54, drum: 'slow', pluck: 0.24, ney: 0.24, level: 0.28 },
        wireLamp: { root: 174.61, mode: 'nahawand', bpm: 50, drum: 'none', pluck: 0.20, ney: 0.32, level: 0.26 }
      };

      // Which bed goes with which game. Parts: wind [level, centre Hz, Q, sway/s, echo?], drone [level, Hz…],
      // drips [level, per second], crackle [level, per second], rumble [level, cutoff Hz], music (a MUSIC key)
      // trackLevel (A-61, levelled 13-12 by measurement, not by ear): every recorded track lands at -16.8 LUFS
      // before the music bus, i.e. trackLevel = 10^((-16.8 - file LUFS) / 20). Files measured with ffmpeg ebur128
      // (scratch/verifications/audio_levels/): all -18.3…-18.7 LUFS, true peak -4.6…-8.4 dBFS, so 1.19–1.24.
      var BEDS = {
        // the memory of the Southern Bridge (s31b) plays over whatever room called it, so it sits first
        'bridge-memory': { name: 'the southern bridge, 1971', track: 'peaks_bridge', trackLevel: 1.24, env: 'amb_bridge_abyss', envLevel: 0.72, room: 'exterior' },
        'modal-cairn-one': { name: 'dry wash at dawn', wind: [0.5, 520, 0.7, 0.07], music: 'dawn' },
        'modal-whispering-chasm': { name: 'canyon', wind: [0.55, 340, 1.0, 0.05, true], drone: [0.14, 55, 82.4], music: 'canyon' },
        'modal-salt-playa': { name: 'salt flat', wind: [0.4, 1800, 0.6, 0.1], crackle: [0.12, 0.5], music: 'salt' },
        'modal-desert-lexicon': { name: 'nomad camp', wind: [0.4, 700, 0.8, 0.06], drone: [0.08, 110, 165], music: 'camp' },
        'modal-oasis-clepsydra': { name: 'four wells', wind: [0.15, 420, 0.8, 0.05], drips: [0.32, 1.2], rumble: [0.1, 800], music: 'wells' },
        'modal-oasis-visions': { name: 'four wells', wind: [0.15, 420, 0.8, 0.05], drips: [0.32, 1.2], rumble: [0.1, 800], music: 'wells' },
        'modal-gates-tower-ii': { name: 'gates of tower ii', wind: [0.32, 480, 0.8, 0.05], drone: [0.08, 65.41, 98], crackle: [0.1, 1.4], music: 'gates' },
        'modal-night-erg': { name: 'night on the erg', wind: [0.3, 380, 0.7, 0.05], drone: [0.06, 98, 147], music: 'night' },
        'modal-stones-dream': { name: 'a dream of 1998', wind: [0.22, 520, 0.6, 0.04], drone: [0.07, 73.4, 110, 146.8], crackle: [0.05, 0.7], music: 'dawn' },
        'modal-bridge-spyglass': { name: 'dawn on the natural bridge', wind: [0.55, 360, 1.1, 0.07, true], drone: [0.05, 55, 82.4], music: 'canyon' },
        'modal-sun-monolith': { name: 'noon on the ridge', wind: [0.45, 900, 0.5, 0.04], drone: [0.1, 73.4, 110], music: 'ridge' },
        'modal-sandstone-labyrinth': { name: 'labyrinth', wind: [0.35, 450, 1.2, 0.05, true], crackle: [0.1, 0.8], music: 'labyrinth' },
        'modal-cairn-four': { name: 'singing canyon', wind: [0.4, 300, 1.5, 0.08, true], music: 'canyon' },
        'modal-solstice-arch': { name: 'courtyard of rays', wind: [0.2, 1200, 0.6, 0.05], drone: [0.045, 146.83, 220], music: 'desertAdventureArch' },
        'modal-polybius-stele': { name: 'tower in flames', rumble: [0.22, 280], crackle: [0.2, 2.6], music: 'desertAdventureFire' },
        'modal-oracle-horizon': { name: 'inner chamber', wind: [0.1, 600, 0.8, 0.04], drone: [0.08, 73.42, 146.83, 220], music: 'desertAdventureOracle' },
        'modal-masks-gate': { name: 'theatre gate', wind: [0.1, 500, 0.9, 0.03], drone: [0.11, 65.4, 98], crackle: [0.07, 0.5], music: 'stage', track: 'masks_gate', trackLevel: 1.20, env: 'amb_brazier_night', envLevel: 0.55, room: 'exterior' },
        'modal-camera-obscura': { name: 'dark room', wind: [0.05, 380, 1.1, 0.02], drone: [0.1, 55, 82.4], drips: [0.14, 0.35], track: 'camera_obscura', trackLevel: 1.19, env: 'amb_theatre_hall', envLevel: 0.36, room: 'small_room' },
        'modal-whispering-gallery': { name: 'stone gallery', wind: [0.04, 700, 0.9, 0.02], drone: [0.05, 73.4, 110], drips: [0.08, 0.2], music: 'stage', track: 'whispering_gallery', trackLevel: 1.20, env: 'amb_stone_vault', envLevel: 0.42, room: 'stone_hall' },
        'modal-automaton-orchestra': { name: 'music room', drone: [0.05, 87.31, 130.81], music: 'stage', track: 'automaton_orchestra', trackLevel: 1.19, env: 'amb_theatre_hall', envLevel: 0.34, room: 'opera_stage' },
        'modal-fly-tower': { name: 'fly tower', drone: [0.05, 65.4, 98], drips: [0.05, 0.15], music: 'stage', track: 'fly_tower', trackLevel: 1.20, env: 'amb_theatre_hall', envLevel: 0.42, room: 'opera_stage' },
        'modal-kaleidoscope-lantern': { name: 'the lantern gallery', drone: [0.05, 65.4, 98], drips: [0.04, 0.12], music: 'stage', track: 'kaleidoscope_lantern', trackLevel: 1.20, env: 'amb_stone_vault', envLevel: 0.38, room: 'stone_hall' },
        'modal-mirror-stage': { name: 'empty stage', drone: [0.05, 61.7, 92.5], drips: [0.03, 0.1], music: 'stage', track: 'mirror_stage', trackLevel: 1.19, env: 'amb_theatre_hall', envLevel: 0.36, room: 'opera_stage' },
        'modal-shadow-theatre': { name: 'shadow theatre', drone: [0.04, 55, 82.4], drips: [0.03, 0.1], music: 'stage', track: 'shadow_theatre', trackLevel: 1.20, env: 'amb_theatre_hall', envLevel: 0.38, room: 'opera_stage' },
        'modal-hall-of-mirrors': { name: 'hall of mirrors', drone: [0.045, 73.4, 110], drips: [0.04, 0.12], music: 'stage', track: 'hall_of_mirrors', trackLevel: 1.22, env: 'amb_stone_vault', envLevel: 0.40, room: 'stone_hall' },
        'modal-cold-dome': { name: 'the cold dome', drone: [0.045, 61.7, 92.5], drips: [0.02, 0.08], music: 'night', track: 'peaks_dome', trackLevel: 1.20, env: 'amb_alpine_wind', envLevel: 0.46, room: 'alpine_dome' },
        'modal-burnt-chart': { name: 'chart room at night', drone: [0.045, 73.42, 110], drips: [0.02, 0.08], music: 'night', track: 'peaks_chart', trackLevel: 1.20, env: 'amb_stone_vault', envLevel: 0.38, room: 'small_room' },
        'modal-alignment': { name: 'terrace at night', drone: [0.035, 55, 82.41], music: 'night', track: 'peaks_alignment', trackLevel: 1.20, env: 'amb_alpine_wind', envLevel: 0.52, room: 'alpine_dome' },
        'modal-fourth-door': { name: 'the vault of the grand eclipse', drone: [0.045, 65.41, 98], drips: [0.015, 0.06], music: 'night', track: 'peaks_vault', trackLevel: 1.20, env: 'amb_stone_vault', envLevel: 0.48, room: 'vault' },
        // Field Wire sits last so any open station modal keeps priority over the chat ambience
        'wire-ambient-probe': { name: 'the wire', wind: [0.13, 520, 0.7, 0.04], drone: [0.045, 73.42, 110], music: 'wireDawn' }
      };
      var GATES_RETURN_BED = { name: 'gates of tower ii', wind: [0.24, 480, 0.8, 0.05], drone: [0.05, 73.42, 110], crackle: [0.08, 1.2], music: 'desertAdventure' };
      // Unified Hub soundtracks outside The Field Wire, switching by active trail path
      var HUB_BEDS = {
        constellation: { name: 'constellation hub', music: 'hubMondstadt', track: 'hub_constellation', trackLevel: 1.19, env: 'amb_night_stars', envLevel: 0.36, room: 'exterior' },
        desert: { name: 'desert hub', music: 'hubLiyue', track: 'hub_desert', trackLevel: 1.19, env: 'amb_night_stars', envLevel: 0.32, room: 'exterior' },
        stage: { name: 'stage hub', music: 'hubFontaine', track: 'stage_hub', trackLevel: 1.20, env: 'amb_theatre_hall', envLevel: 0.32, room: 'opera_stage' },
        peaks: { name: 'the pass to tower i', music: 'night', track: 'peaks_pass', trackLevel: 1.20, env: 'amb_alpine_wind', envLevel: 0.44, room: 'exterior' }
      };
      var WIRE_MOOD_BEDS = {
        dawn:  { name: 'the wire', wind: [0.13, 520, 0.7, 0.04], drone: [0.045, 73.42, 110], music: 'wireDawn' },
        noon:  { name: 'the wire', wind: [0.15, 760, 0.6, 0.05], drone: [0.045, 73.42, 146.83], music: 'wireNoon' },
        dusk:  { name: 'the wire', wind: [0.14, 380, 1.0, 0.04, true], drone: [0.05, 65.41, 98], music: 'wireDusk' },
        night: { name: 'the wire', wind: [0.10, 420, 0.8, 0.03], drone: [0.05, 98, 147], music: 'wireNight' },
        fire:  { name: 'the wire', wind: [0.08, 360, 0.9, 0.03], rumble: [0.11, 280], crackle: [0.14, 1.8], drone: [0.055, 65.41, 98], music: 'wireFire' },
        lamp:  { name: 'the wire', wind: [0.06, 540, 0.9, 0.02], drips: [0.07, 0.22], drone: [0.055, 87.31, 130.81], music: 'wireLamp', track: 'wire_stage', trackLevel: 1.20 },
        // Tower III is indoors: no wind on the line, only the room (hub/css/stage-frame.css gives each its light)
        velvet:    { name: 'the wire', drips: [0.03, 0.1], drone: [0.05, 87.31, 130.81], music: 'wireLamp', track: 'wire_stage', trackLevel: 1.20 },
        ropes:     { name: 'the wire', drips: [0.05, 0.16], drone: [0.055, 65.41, 98], music: 'wireLamp', track: 'wire_stage', trackLevel: 1.20 },
        linen:     { name: 'the wire', drone: [0.045, 73.42, 110], music: 'wireLamp', track: 'wire_stage', trackLevel: 1.20 },
        glass:     { name: 'the wire', drips: [0.04, 0.12], drone: [0.04, 110, 164.81], music: 'wireLamp', track: 'wire_stage', trackLevel: 1.20 },
        prism:     { name: 'the wire', drone: [0.045, 98, 146.83], music: 'wireLamp', track: 'wire_stage', trackLevel: 1.20 },
        limelight: { name: 'the wire', drone: [0.05, 87.31, 130.81, 174.61], music: 'wireLamp', track: 'wire_stage', trackLevel: 1.20 }
      };

      var ctx = null, comp = null, master = null, musicBus = null, envBus = null, noise = null, verb = null, fxBus = null, fxVerbSend = null, roomWetNode = null;
      var current = null, currentWireMood = null, currentGatesMode = null, bed = null, currentRoom = 'opera_stage', stingPlaying = 0;
      var muted = false, intensity = 0.5, notes = 0, hushed = false, soft = false, autoDucked = false, mediaDucked = false;
      var ROOM_PROFILES = {
        small_room:  { len: 0.65, decay: 4.5, preDelay: 0.008, lp: 2600, wet: 0.22 },
        opera_stage: { len: 1.65, decay: 3.4, preDelay: 0.018, lp: 3100, wet: 0.34 },
        stone_hall:  { len: 2.35, decay: 2.9, preDelay: 0.026, lp: 3800, wet: 0.44 },
        alpine_dome: { len: 2.80, decay: 2.6, preDelay: 0.032, lp: 4200, wet: 0.48 },
        vault:       { len: 3.40, decay: 2.3, preDelay: 0.038, lp: 2800, wet: 0.56 },
        exterior:    { len: 0.95, decay: 4.2, preDelay: 0.012, lp: 2400, wet: 0.18 }
      };
      var roomConvs = {};
      try { muted = localStorage.getItem(MUTE_KEY) === 'true'; } catch (e) {}

      function buildRoomConvolver(name) {
        if (!ctx || roomConvs[name]) return roomConvs[name];
        var p = ROOM_PROFILES[name] || ROOM_PROFILES.opera_stage;
        try {
          var len = Math.floor(ctx.sampleRate * p.len), pre = Math.floor(ctx.sampleRate * p.preDelay);
          var ir = ctx.createBuffer(2, len, ctx.sampleRate);
          for (var ch = 0; ch < 2; ch++) {
            var data = ir.getChannelData(ch);
            for (var j = pre; j < len; j++) {
              data[j] = (Math.random() * 2 - 1) * Math.pow(1 - (j - pre) / Math.max(1, len - pre), p.decay);
            }
          }
          var conv = ctx.createConvolver();
          conv.buffer = ir;
          var lp = ctx.createBiquadFilter();
          lp.type = 'lowpass'; lp.frequency.value = p.lp;
          conv.connect(lp); lp.connect(roomWetNode);
          roomConvs[name] = conv;
          return conv;
        } catch (e) { return null; }
      }
      function setRoomProfile(name) {
        if (onScreen && current != null && onScreen() !== current) sync();
        if (!ROOM_PROFILES[name]) name = 'opera_stage';
        if (name === currentRoom && verb) return;
        currentRoom = name;
        if (!ctx || !fxVerbSend || !roomWetNode) return;
        var nextConv = buildRoomConvolver(name);
        if (!nextConv) return;
        if (verb && verb !== nextConv) { try { fxVerbSend.disconnect(verb); } catch (e) {} }
        verb = nextConv;
        try { fxVerbSend.connect(verb); } catch (e) {}
        var t = ctx.currentTime, wet = ROOM_PROFILES[name].wet;
        fxVerbSend.gain.cancelScheduledValues(t);
        fxVerbSend.gain.setTargetAtTime(wet, t, 0.08);
      }

      function audio() {
        if (ctx) return ctx;
        // a browser lets sound start only after the first touch or key: before it, no context (and no console warning)
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        try { ctx = new C(); } catch (e) { return null; }
        master = ctx.createGain();
        master.gain.value = muted ? 0 : MASTER;
        master.connect(ctx.destination);
        comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 4;
        comp.attack.value = 0.006; comp.release.value = 0.18;
        comp.connect(master);
        musicBus = ctx.createGain(); musicBus.gain.value = 0.85; musicBus.connect(comp);
        envBus = ctx.createGain(); envBus.gain.value = 0.55; envBus.connect(comp);
        noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        var d = noise.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        fxBus = ctx.createGain();
        fxBus.gain.value = 1.45;
        fxBus.connect(comp);
        try {
          roomWetNode = ctx.createGain();
          roomWetNode.gain.value = 0.55;
          roomWetNode.connect(comp);
          fxVerbSend = ctx.createGain();
          fxVerbSend.gain.value = (ROOM_PROFILES[currentRoom] || ROOM_PROFILES.opera_stage).wet;
          fxBus.connect(fxVerbSend);
          setRoomProfile(currentRoom);
        } catch (e) { verb = null; }
        return ctx;
      }
      function noiseSource() {
        var s = ctx.createBufferSource();
        s.buffer = noise;
        s.loop = true;
        s.loopStart = Math.random();   // two beds never share the same grain
        return s;
      }
      function lfo(rate, depth, target) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = rate;
        g.gain.value = depth;
        o.connect(g);
        g.connect(target);
        o.start();
        return o;
      }
      // a gain that rises in `a` seconds to `v` and falls away in `d`
      function env(t, v, a, d) {
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + Math.max(0.003, a));
        g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
        return g;
      }

      // ---- The instruments ----
      // a plucked string (an oud, more or less): bright at the pluck, then the felt closes over it
      function pluck(out, f, t, v) {
        var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lp = ctx.createBiquadFilter(), dur = 1.1 + 160 / f;
        o1.type = 'sawtooth'; o2.type = 'triangle';
        o1.frequency.setValueAtTime(f * 1.006, t); o1.frequency.exponentialRampToValueAtTime(f, t + 0.05);
        o2.frequency.value = f * 2; o2.detune.value = 5;
        lp.type = 'lowpass'; lp.Q.value = 2.2;
        lp.frequency.setValueAtTime(Math.min(9000, f * 9), t);
        lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + 0.45);
        var g = env(t, v, 0.004, dur), g2 = ctx.createGain();
        g2.gain.value = 0.3;
        o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(out);
        o1.start(t); o2.start(t); o1.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
      }
      // a reed flute (a ney): breath first, then the note, and a slow vibrato once it settles
      function ney(out, f, t, len, v) {
        var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), vib = ctx.createOscillator(), vg = ctx.createGain();
        o.type = 'sine'; o2.type = 'triangle';
        o.frequency.value = f; o2.frequency.value = f;
        vib.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.009, t + Math.min(len, 0.6));
        vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + 0.22);
        g.gain.setValueAtTime(v, t + Math.max(0.25, len - 0.1));
        g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.55);
        var g2 = ctx.createGain(); g2.gain.value = 0.18;
        o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
        var b = noiseSource(), bp = ctx.createBiquadFilter(), bg = env(t, v * 0.5, 0.12, Math.max(0.3, len * 0.7));
        bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 1.4;
        b.connect(bp); bp.connect(bg); bg.connect(out);
        [o, o2, vib].forEach(function (n) { n.start(t); n.stop(t + len + 0.7); });
        b.start(t); b.stop(t + len + 0.7);
      }
      // the frame drum: a deep stroke in the middle of the skin, a dry one on the rim
      function drum(out, kind, t, v) {
        if (kind === 'D') {
          var o = ctx.createOscillator(), g = env(t, v, 0.004, 0.42);
          o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.16);
          o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5);
          var n = noiseSource(), lp = ctx.createBiquadFilter(), ng = env(t, v * 0.5, 0.002, 0.07);
          lp.type = 'lowpass'; lp.frequency.value = 260;
          n.connect(lp); lp.connect(ng); ng.connect(out); n.start(t); n.stop(t + 0.12);
        } else {
          var s = noiseSource(), hp = ctx.createBiquadFilter(), sg = env(t, v * 0.55, 0.002, 0.06);
          hp.type = 'bandpass'; hp.frequency.value = 2300; hp.Q.value = 1.1;
          s.connect(hp); hp.connect(sg); sg.connect(out); s.start(t); s.stop(t + 0.1);
        }
      }

      // ---- The music: a few bars at a time, written just ahead of the clock ----
      function composer(def, out) {
        var mode = MODES[def.mode] || MODES.hijaz, n = mode.length, eighth = 30 / def.bpm;
        var bar = DRUMS[def.drum] || '', step = 0, next = ctx.currentTime + 0.6;
        var deg = n, phrase = 0, rest = 4, voice = 'pluck', held = 0;
        var mix = ctx.createGain(); mix.gain.value = def.level;
        mix.connect(out);
        if (verb) { var send = ctx.createGain(); send.gain.value = 0.55; mix.connect(send); send.connect(verb); }
        function hz(d) { var o = Math.floor(d / n), k = ((d % n) + n) % n; return def.root * Math.pow(2, o + mode[k] / 12); }
        function walk() {
          var r = Math.random(), mv = r < 0.62 ? (Math.random() < 0.5 ? -1 : 1) : r < 0.82 ? (Math.random() < 0.5 ? -2 : 2) : r < 0.9 ? 3 * (Math.random() < 0.5 ? -1 : 1) : 0;
          if (deg > 2 * n) mv = -Math.abs(mv) || -1;
          if (deg < 0) mv = Math.abs(mv) || 1;
          deg += mv;
        }
        function play(t) {
          var strong = step % 4 === 0, half = step % 2 === 0;
          if (bar && !muted) {
            var hit = bar.charAt(step % bar.length);
            if (hit !== '.' && (hit === 'D' || Math.random() < 0.55 + 0.45 * intensity)) { drum(mix, hit, t, hit === 'D' ? 0.42 : 0.24); notes++; }
          }
          if (held > 0) { held--; return; }
          if (rest > 0) { rest--; if (rest === 0) { phrase = 5 + Math.floor(Math.random() * 7); voice = Math.random() < def.ney ? 'ney' : 'pluck'; } return; }
          if (voice === 'ney') {
            if (!half) return;
            var len = (Math.random() < 0.5 ? 2 : 4) * eighth * (strong ? 2 : 1);
            if (!muted) { ney(mix, hz(deg), t, len, 0.11); notes++; }
            held = Math.round(len / eighth) - 1;
          } else {
            var p = def.pluck * (strong ? 1.6 : half ? 1 : 0.5) * (0.7 + 0.6 * intensity);
            if (Math.random() > p) return;
            if (!muted) { pluck(mix, hz(deg), t, strong ? 0.16 : 0.11); notes++; }
            // an ornament now and then: a quick neighbour before the note
            if (!muted && Math.random() < 0.12) pluck(mix, hz(deg + 1), t - eighth * 0.25, 0.06);
          }
          phrase--;
          if (phrase <= 0) {
            // phrases come home: to the root or the fifth, then a breath
            deg = Math.random() < 0.6 ? n : (n + Math.min(4, n - 3));
            rest = 4 + Math.floor(Math.random() * 10);
          } else walk();
        }
        return {
          mix: mix,
          level: def.level,
          tick: function () {
            if (!ctx || ctx.state !== 'running') { next = ctx ? ctx.currentTime + 0.1 : next; return; }
            if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
            while (next < ctx.currentTime + AHEAD_S) {
              var swing = step % 2 ? eighth * 0.06 : 0;
              play(next + swing);
              next += eighth; step = (step + 1) % 64;
            }
          }
        };
      }

      // ---- Recorded music tracks (assets/audio/stage/music/<name>.mp3) and organic ambience loops (assets/audio/ambience/<name>.mp3)
      var TRACKS = './assets/audio/stage/music/', AMBS = './assets/audio/ambience/', TRACK_XFADE = 2.6, ENV_XFADE = 3.2;
      var tracks = {}, trackOrder = [], trackAsked = {};
      var envBufs = {}, envOrder = [], envAsked = {}, dynamicEnvs = {};
      function loadAudioFile(baseUrl, name, cache, order, asked, maxKeep, done) {
        if (cache[name]) { done(true); return; }
        if (asked[name]) { asked[name].push(done); return; }
        asked[name] = [done];
        var finish = function (ok) { var q = asked[name] || []; delete asked[name]; q.forEach(function (f) { f(ok); }); };
        if (typeof fetch !== 'function' || !ctx) { finish(false); return; }
        fetch(baseUrl + name + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
          .then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); })
          .then(function (buf) {
            cache[name] = buf; order.push(name);
            while (order.length > maxKeep) delete cache[order.shift()];
            finish(true);
          }).catch(function () { finish(false); });
      }
      function loadTrack(name, done) { loadAudioFile(TRACKS, name, tracks, trackOrder, trackAsked, 3, done); }
      function loadEnv(name, done) { loadAudioFile(AMBS, name, envBufs, envOrder, envAsked, 6, done); }

      function envLoopPlayer(name, out, level) {
        var mix = ctx.createGain(), live = true, sources = [], next = 0, started = false, targetLvl = level == null ? 0.45 : level;
        mix.gain.value = 0.0001;
        mix.connect(out);
        function startAt(t) {
          var buf = envBufs[name];
          if (!buf) return;
          var src = ctx.createBufferSource(), g = ctx.createGain(), dur = buf.duration, x = Math.min(ENV_XFADE, dur / 4);
          src.buffer = buf; src.connect(g); g.connect(mix);
          g.gain.setValueAtTime(started ? 0 : 1, t);
          if (started) g.gain.linearRampToValueAtTime(1, t + x);
          g.gain.setValueAtTime(1, t + dur - x);
          g.gain.linearRampToValueAtTime(0, t + dur);
          src.start(t); src.stop(t + dur + 0.1);
          sources.push(src);
          if (sources.length > 3) sources.shift();
          next = t + dur - x;
          started = true;
        }
        loadEnv(name, function () {});
        return {
          name: name, mix: mix, target: targetLvl,
          setLevel: function (lvl, fadeS) {
            targetLvl = Math.max(0, Math.min(1.5, +lvl || 0));
            if (!ctx) return;
            var t = ctx.currentTime;
            mix.gain.cancelScheduledValues(t);
            mix.gain.setValueAtTime(Math.max(0.0001, mix.gain.value), t);
            mix.gain.linearRampToValueAtTime(Math.max(0.0001, targetLvl), t + (fadeS || 0.8));
          },
          tick: function () {
            if (!live || !ctx || ctx.state !== 'running' || !envBufs[name]) return;
            if (!started) {
              startAt(ctx.currentTime + 0.05);
              mix.gain.setValueAtTime(0.0001, ctx.currentTime);
              mix.gain.linearRampToValueAtTime(Math.max(0.0001, targetLvl), ctx.currentTime + 1.2);
            } else if (ctx.currentTime > next - 1) startAt(Math.max(next, ctx.currentTime + 0.05));
          },
          stop: function (fadeS) {
            live = false;
            if (ctx) {
              var t = ctx.currentTime, fs = fadeS == null ? 0.6 : fadeS;
              mix.gain.cancelScheduledValues(t);
              mix.gain.setValueAtTime(Math.max(0.0001, mix.gain.value), t);
              mix.gain.linearRampToValueAtTime(0.0001, t + fs);
              setTimeout(function () { sources.forEach(function (n) { try { n.stop(); } catch (e) {} }); try { mix.disconnect(); } catch (e) {} }, fs * 1000 + 80);
            } else {
              sources.forEach(function (n) { try { n.stop(); } catch (e) {} });
            }
          }
        };
      }
      function setEnv(name, level, fadeS) {
        if (!name || !audio()) return false;
        if (onScreen && onScreen() !== current) sync();
        var lvl = Math.max(0, Math.min(1.5, +level || 0));
        var cur = dynamicEnvs[name];
        if (lvl <= 0.01) {
          if (cur) { delete dynamicEnvs[name]; clearInterval(cur.timer); cur.player.stop(fadeS || 0.7); }
          return true;
        }
        if (cur) { cur.player.setLevel(lvl, fadeS); return true; }
        var p = envLoopPlayer(name, envBus, lvl);
        p.tick();
        var timer = setInterval(function () { p.tick(); }, 100);
        dynamicEnvs[name] = { player: p, timer: timer };
        return true;
      }
      function clearDynamicEnvs(fadeS) {
        Object.keys(dynamicEnvs).forEach(function (k) {
          var d = dynamicEnvs[k]; delete dynamicEnvs[k];
          clearInterval(d.timer); d.player.stop(fadeS || 0.7);
        });
      }
      function recorded(name, out, level, fallback) {
        var mix = ctx.createGain(), live = true, sources = [], next = 0, started = false, other = null, song;
        mix.gain.value = 0.0001;
        mix.connect(out);
        function startAt(t) {
          var buf = tracks[name];
          if (!buf) return;
          var src = ctx.createBufferSource(), g = ctx.createGain(), dur = buf.duration, x = Math.min(TRACK_XFADE, dur / 4);
          src.buffer = buf; src.connect(g); g.connect(mix);
          g.gain.setValueAtTime(started ? 0 : 1, t);
          if (started) g.gain.linearRampToValueAtTime(1, t + x);
          g.gain.setValueAtTime(1, t + dur - x);
          g.gain.linearRampToValueAtTime(0, t + dur);
          src.start(t); src.stop(t + dur + 0.1);
          sources.push(src);
          if (sources.length > 3) sources.shift();
          next = t + dur - x;
          started = true;
        }
        song = {
          mix: mix, level: level, track: name,
          tick: function () {
            if (!live) return;
            if (other) { other.tick(); return; }
            if (!ctx || ctx.state !== 'running' || !tracks[name]) return;
            if (!started) {
              startAt(ctx.currentTime + 0.05);
              if (!(hushed || autoDucked)) { mix.gain.setValueAtTime(0.0001, ctx.currentTime); mix.gain.linearRampToValueAtTime(level, ctx.currentTime + 1.2); }
            } else if (ctx.currentTime > next - 1) startAt(Math.max(next, ctx.currentTime + 0.05));
          },
          stop: function () { live = false; sources.forEach(function (n) { try { n.stop(); } catch (e) {} }); }
        };
        loadTrack(name, function (ok) {
          if (!live || ok || !fallback) return;
          other = fallback(mix);   // the file never came: the composed song plays through the same gain
          if (other) { mix.gain.value = hushed || autoDucked ? 0.0001 : 1; song.level = 1; }
        });
        return song;
      }

      // ---- One bed: music feeds musicBus (duckable), organic room ambience feeds envBus
      function build(def) {
        var out = ctx.createGain(), stops = [], timers = [];
        out.gain.value = 0;
        out.connect(musicBus || comp || master);
        if (def.drone && !def.track) {   // a recorded bed brings its own harmony: no drone under it
          var dg = ctx.createGain(), dlp = ctx.createBiquadFilter();
          dlp.type = 'lowpass'; dlp.frequency.value = 900;
          dg.gain.value = def.drone[0];
          dlp.connect(dg); dg.connect(out);
          def.drone.slice(1).forEach(function (f, i) {
            var o = ctx.createOscillator();
            o.type = i ? 'sine' : 'triangle';
            o.frequency.value = f;
            o.detune.value = (i - 1) * 4;
            o.connect(dlp);
            o.start();
            stops.push(o);
          });
          stops.push(lfo(0.06, def.drone[0] * 0.35, dg.gain));
        }
        if (def.drips && !def.env) timers.push(every(def.drips[1], function () { drip(out, def.drips[0]); }));
        var comp = window.EclipseMusicComposer;
        var composed = function (to) {
          return (def.music && comp && comp.has(def.music))
            ? comp.create(def.music, ctx, to, {
              noise: noise,
              verb: verb,
              isMuted: function () { return muted; },
              getIntensity: function () { return intensity; },
              onNote: function () { notes++; }
            })
            : (def.music && MUSIC[def.music] ? composer(MUSIC[def.music], to) : null);
        };
        var song = def.track ? recorded(def.track, out, def.trackLevel || 1.25, composed) : composed(out);
        if (song) { if (hushed || autoDucked) song.mix.gain.value = 0.0001; song.tick(); timers.push(setInterval(song.tick, 100)); }
        var envPlayer = null;
        if (def.env && envBus) {
          envPlayer = envLoopPlayer(def.env, envBus, def.envLevel == null ? 0.42 : def.envLevel);
          envPlayer.tick();
          timers.push(setInterval(envPlayer.tick, 100));
        }
        if (def.room) setRoomProfile(def.room);
        return { out: out, stops: stops, timers: timers, song: song, envPlayer: envPlayer, envName: def.env || null, room: def.room || currentRoom, mood: def.music || null };
      }
      // Random events, on average `perSecond` times a second
      function every(perSecond, fn) {
        return setInterval(function () { if (Math.random() < perSecond * 0.1) fn(); }, 100);
      }
      function drip(out, level) {
        var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = 900 + Math.random() * 900;
        o.frequency.setValueAtTime(f, t);
        o.frequency.exponentialRampToValueAtTime(f * 0.45, t + 0.12);
        g.gain.setValueAtTime(level, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g); g.connect(out);
        o.start(t); o.stop(t + 0.2);
      }
      function fadeOut(b) {
        var t = ctx.currentTime;
        b.timers.forEach(clearInterval);
        if (b.envPlayer) b.envPlayer.stop(FADE_S);
        b.out.gain.cancelScheduledValues(t);
        b.out.gain.setValueAtTime(b.out.gain.value, t);
        b.out.gain.linearRampToValueAtTime(0, t + FADE_S);
        setTimeout(function () {
          if (b.song && typeof b.song.stop === 'function') { try { b.song.stop(); } catch (e) {} }
          b.stops.forEach(function (n) { try { n.stop(); } catch (e) {} });
          try { b.out.disconnect(); } catch (e) {}
        }, FADE_S * 1000 + 100);
      }

      // ---- The games' moments ----
      function bell(t, f, v, len) {
        [[1, 1], [2.76, 0.45], [5.4, 0.22], [8.93, 0.1]].forEach(function (p) {
          var o = ctx.createOscillator(), g = env(t, v * p[1], 0.003, len / p[0] * 1.4);
          o.frequency.value = f * p[0]; o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + len * 1.5);
        });
      }
      function grind(t, len, v) {
        var n = noiseSource(), lp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), g = ctx.createGain(), am = ctx.createGain();
        lp.type = 'lowpass'; lp.frequency.value = 420; bp.type = 'bandpass'; bp.frequency.value = 160; bp.Q.value = 0.8;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.25);
        g.gain.setValueAtTime(v, t + Math.max(0.3, len - 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        am.gain.value = 0.6;
        var wob = ctx.createOscillator(), wg = ctx.createGain(); wob.type = 'square'; wob.frequency.value = 9 + Math.random() * 5; wg.gain.value = 0.4;
        wob.connect(wg); wg.connect(am.gain);
        n.connect(lp); lp.connect(am); n.connect(bp); bp.connect(am); am.connect(g); g.connect(fxBus);
        n.start(t); n.stop(t + len + 0.1); wob.start(t); wob.stop(t + len + 0.1);
      }
      function swish(t, len, v, f0, f1) {
        var n = noiseSource(), bp = ctx.createBiquadFilter(), g = env(t, v, len * 0.4, len * 0.6);
        bp.type = 'bandpass'; bp.Q.value = 0.9;
        bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + len * 0.45); bp.frequency.exponentialRampToValueAtTime(f0, t + len);
        n.connect(bp); bp.connect(g); g.connect(fxBus); n.start(t); n.stop(t + len + 0.05);
      }
      function scaleOf() {
        var comp = window.EclipseMusicComposer;
        var compMeta = (bed && bed.mood && comp && comp.meta) ? comp.meta(bed.mood) : null;
        var m = compMeta || (bed && bed.mood ? MUSIC[bed.mood] : null) || MUSIC.ridge;
        var mode = MODES[m.mode] || MODES.hijaz;
        return function (d) { var n = mode.length, o = Math.floor(d / n), k = ((d % n) + n) % n; return m.root * Math.pow(2, o + mode[k] / 12); };
      }
      var SFX = {
        // stone sliding on stone; o.dur seconds
        stone: function (t, o) { grind(t, o.dur || 2.4, 0.22); },
        // a heavy block set down
        thud: function (t) {
          var o = ctx.createOscillator(), g = env(t, 0.5, 0.004, 0.5);
          o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.3);
          o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + 0.6);
          swish(t, 0.35, 0.12, 300, 700);
        },
        bell: function (t, o) { bell(t, o.f || 880, o.v || 0.12, o.len || 2.4); },
        // a mark waking: a run of little bells up the mode
        shimmer: function (t, o) { var hz = scaleOf(), base = o.deg || 14; for (var i = 0; i < 5; i++) bell(t + i * 0.07, hz(base + i), 0.05, 1.4); },
        whoosh: function (t, o) { swish(t, o.dur || 0.9, 0.16, 280, 1900); },
        step: function (t) { swish(t, 0.12, 0.05, 500, 900); },
        click: function (t) { bell(t, 2400, 0.025, 0.15); },
        // the heart that goes: two low knocks, the second weaker
        heart: function (t) { [0, 0.24].forEach(function (d, i) { var o = ctx.createOscillator(), g = env(t + d, i ? 0.32 : 0.48, 0.004, 0.22); o.frequency.setValueAtTime(64, t + d); o.frequency.exponentialRampToValueAtTime(40, t + d + 0.2); o.connect(g); g.connect(fxBus); o.start(t + d); o.stop(t + d + 0.3); }); },
        // the sun sets on a lost day: a falling minor second and a long low bell
        dusk: function (t) { var hz = scaleOf(); bell(t, hz(7), 0.1, 2.6); bell(t + 0.45, hz(6), 0.09, 3.2); bell(t + 0.9, hz(0), 0.08, 4.0); },
        // something is revealed: up the mode, then the octave
        reveal: function (t) { var hz = scaleOf(); [0, 2, 4, 7].forEach(function (d, i) { bell(t + i * 0.16, hz(7 + d), 0.08, 2.2); }); },
        // the victory: a cadence and a bloom of bells
        win: function (t) {
          var hz = scaleOf();
          [4, 3, 1, 0].forEach(function (d, i) { bell(t + i * 0.22, hz(7 + d), 0.1, 2.0); });
          [0, 2, 4, 7].forEach(function (d) { bell(t + 0.95, hz(7 + d), 0.07, 4.2); });
          swish(t + 0.9, 1.6, 0.06, 900, 4200);
        },
        // a dry crust snapping (salt, old wood, a seal broken); o.v loudness
        crack: function (t, o) {
          var v = o.v || 0.3;
          [0, 0.03, 0.07].forEach(function (d, i) {
            var n = noiseSource(), hp = ctx.createBiquadFilter(), g = env(t + d, v * (1 - i * 0.3), 0.001, 0.05 + i * 0.03);
            hp.type = 'highpass'; hp.frequency.value = 1800 - i * 500;
            n.connect(hp); hp.connect(g); g.connect(fxBus); n.start(t + d); n.stop(t + d + 0.2);
          });
          swish(t, 0.25, v * 0.25, 260, 520);
        },
        // a crust or a beam taking weight: a low wavering creak
        groan: function (t, o) {
          var len = o.dur || 1.4, n = noiseSource(), bp = ctx.createBiquadFilter(), g = env(t, 0.2, len * 0.35, len * 0.65);
          bp.type = 'bandpass'; bp.Q.value = 9; bp.frequency.setValueAtTime(140, t);
          bp.frequency.linearRampToValueAtTime(95, t + len * 0.5); bp.frequency.linearRampToValueAtTime(120, t + len);
          var wob = ctx.createOscillator(), wg = ctx.createGain(); wob.frequency.value = 6; wg.gain.value = 18; wob.connect(wg); wg.connect(bp.frequency);
          n.connect(bp); bp.connect(g); g.connect(fxBus); n.start(t); n.stop(t + len + 0.1); wob.start(t); wob.stop(t + len + 0.1);
        },
        // water poured or running; o.dur seconds
        water: function (t, o) {
          var len = o.dur || 1.6;
          swish(t, len, 0.09, 700, 2600);
          for (var i = 0; i < Math.round(len * 9); i++) {
            var d = t + Math.random() * len, f = 500 + Math.random() * 900, b = ctx.createOscillator(), g = env(d, 0.025, 0.002, 0.06);
            b.frequency.setValueAtTime(f, d); b.frequency.exponentialRampToValueAtTime(f * 1.8, d + 0.05);
            b.connect(g); g.connect(fxBus); b.start(d); b.stop(d + 0.1);
          }
        },
        // one drop into still water
        drop: function (t, o) {
          var f = o.f || 1100, b = ctx.createOscillator(), g = env(t, o.v || 0.07, 0.002, 0.18);
          b.frequency.setValueAtTime(f * 0.6, t); b.frequency.exponentialRampToValueAtTime(f, t + 0.06);
          b.connect(g); g.connect(fxBus); b.start(t); b.stop(t + 0.3);
        },
        // not that one: two soft low notes a half step apart, never harsh
        wrong: function (t) {
          var hz = scaleOf();
          [0, 0.16].forEach(function (d, i) {
            var o = ctx.createOscillator(), g = env(t + d, 0.09, 0.01, 0.35); o.type = 'triangle';
            o.frequency.value = hz(i ? -1 : 0) / 2; o.connect(g); g.connect(fxBus); o.start(t + d); o.stop(t + d + 0.5);
          });
        },
        // a dial or a ring turned one notch: a small wooden tick
        tick: function (t, o) {
          var n = noiseSource(), bp = ctx.createBiquadFilter(), g = env(t, o.v || 0.09, 0.001, 0.035);
          bp.type = 'bandpass'; bp.frequency.value = o.f || 2200; bp.Q.value = 4;
          n.connect(bp); bp.connect(g); g.connect(fxBus); n.start(t); n.stop(t + 0.08);
        },
        // fire catching or flaring
        flame: function (t, o) {
          var len = o.dur || 1.2, n = noiseSource(), lp = ctx.createBiquadFilter(), g = env(t, 0.22, len * 0.3, len * 0.7);
          lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(1400, t + len * 0.3); lp.frequency.exponentialRampToValueAtTime(400, t + len);
          n.connect(lp); lp.connect(g); g.connect(fxBus); n.start(t); n.stop(t + len + 0.1);
          for (var i = 0; i < 6; i++) { var d = t + Math.random() * len, c = noiseSource(), hp = ctx.createBiquadFilter(), cg = env(d, 0.06, 0.001, 0.03); hp.type = 'highpass'; hp.frequency.value = 2500; c.connect(hp); hp.connect(cg); cg.connect(fxBus); c.start(d); c.stop(d + 0.06); }
        },
        // a note sung into the canyon and its echoes coming back; o.deg a degree of the mode, o.n echoes
        echo: function (t, o) {
          var hz = scaleOf(), f = o.f || hz(o.deg == null ? 7 : o.deg), n = o.n || 3;
          for (var i = 0; i <= n; i++) bell(t + i * 0.42, f, (o.v || 0.07) * Math.pow(0.5, i), 1.6);
        },
        // a page turned, a scrap of cloth or paper
        paper: function (t) { swish(t, 0.28, 0.06, 1500, 5200); swish(t + 0.12, 0.2, 0.04, 2400, 6000); },
        // a lens or a shutter: a soft click and the slide of brass
        lens: function (t) { SFX.tick(t, { f: 3200, v: 0.08 }); swish(t + 0.03, 0.35, 0.05, 900, 2200); SFX.tick(t + 0.36, { f: 1800, v: 0.06 }); },
        // ---- S17: Arch of the Solstice ----
        brassTurn: function (t, o) {
          var i = o.i || 0;
          SFX.tick(t, { f: 2450 - (i % 5) * 130, v: 0.075 });
          bell(t + 0.008, 1360 + (i % 4) * 105, 0.03, 0.24);
        },
        sunBeam: function (t, o) {
          var hz = scaleOf();
          if (o.moon) {
            var base = 1046.5 * Math.pow(2, -(o.k || 0) / 12);
            bell(t, base, 0.036, 1.3);
            bell(t + 0.06, base * 1.5, 0.022, 1.1);
            swish(t, 0.55, 0.025, 1100, 2600);
          } else {
            swish(t, o.dur || 1.6, 0.09, 320, 2400);
            [7, 9, 11, 14].forEach(function (d, i) { bell(t + i * 0.09, hz(d), 0.045, 1.7); });
          }
        },
        archLock: function (t, o) {
          var hz = scaleOf(), lk = o.lock || 1;
          SFX.tick(t, { f: 1950, v: 0.08 });
          bell(t + 0.015, hz(10 + lk * 2), 0.06, 1.6);
          bell(t + 0.08, hz(14 + lk * 2), 0.045, 1.9);
        },
        towerPulse: function (t, o) {
          var len = o.long ? 1.25 : 0.38, f = o.own ? 880 : 1318.5;
          bell(t, f, o.v || (o.own ? 0.045 : 0.042), len);
          if (o.own) bell(t + 0.01, f * 1.5, 0.016, len * 0.7);
        },
        altarOpen: function (t) {
          var hz = scaleOf();
          grind(t, 1.9, 0.16);
          [7, 9, 11, 14, 18].forEach(function (d, i) { bell(t + 0.18 + i * 0.13, hz(d), 0.075, 2.5); });
          swish(t + 0.25, 1.5, 0.065, 450, 3200);
        },
        // ---- S18: The Polybius Stele ----
        steleKnock: function (t, o) {
          var below = !!o.fromBelow, pair = o.pair ? 1 : 0;
          var oOsc = ctx.createOscillator(), og = env(t, below ? 0.26 : 0.34, 0.003, 0.17);
          oOsc.type = 'sine';
          oOsc.frequency.setValueAtTime(below ? (pair ? 138 : 124) : (pair ? 184 : 166), t);
          oOsc.frequency.exponentialRampToValueAtTime(below ? 58 : 78, t + 0.12);
          oOsc.connect(og); og.connect(fxBus); oOsc.start(t); oOsc.stop(t + 0.22);
          var n = noiseSource(), bp = ctx.createBiquadFilter(), ng = env(t, below ? 0.12 : 0.2, 0.002, 0.055);
          bp.type = 'bandpass'; bp.frequency.value = below ? (pair ? 720 : 620) : (pair ? 1260 : 1040); bp.Q.value = 1.4;
          n.connect(bp); bp.connect(ng); ng.connect(fxBus); n.start(t); n.stop(t + 0.09);
        },
        chalkScratch: function (t) {
          swish(t, 0.16, 0.055, 1700, 3900);
          SFX.tick(t + 0.02, { f: 2800, v: 0.04 });
        },
        emberSurge: function (t, o) {
          var len = o.dur || 1.1, cnt = Math.min(8, Math.max(2, (o.count || 2) + 2));
          SFX.flame(t, { dur: len });
          SFX.crack(t + 0.06, { v: 0.12 });
          for (var i = 0; i < cnt; i++) {
            var d = t + Math.random() * len * 0.85, c = noiseSource(), hp = ctx.createBiquadFilter(), cg = env(d, 0.05, 0.001, 0.03);
            hp.type = 'highpass'; hp.frequency.value = 2800 + Math.random() * 1400;
            c.connect(hp); hp.connect(cg); cg.connect(fxBus); c.start(d); c.stop(d + 0.06);
          }
        },
        hatchOpen: function (t, o) {
          if (o.falcon) {
            [0, 0.08, 0.17].forEach(function (d, i) { SFX.tick(t + d, { f: 2400 - i * 280, v: 0.07 }); });
            swish(t + 0.15, 0.9, 0.1, 260, 1200);
          } else {
            SFX.groan(t, { dur: 1.15 });
            SFX.thud(t + 0.65);
          }
        },
        // ---- S19: The Oracle's Horizon ----
        ringGrind: function (t, o) {
          var r = o.ring || 0;
          swish(t, 0.22, 0.055, 220 + r * 70, 520 + r * 140);
          SFX.tick(t + 0.02, { f: 2250 - r * 350, v: 0.07 });
          bell(t + 0.025, 620 + r * 180, 0.024, 0.35);
        },
        starAlign: function (t, o) {
          var hz = scaleOf(), count = Math.max(1, o.count || 1);
          [0, 2, 4, 7].slice(0, count + 1).forEach(function (d, i) { bell(t + i * 0.065, hz(7 + d), 0.05, 1.7); });
          if (o.all) swish(t + 0.08, 1.1, 0.05, 800, 3400);
        },
        scaleChime: function (t, o) {
          if (o.swing) {
            bell(t, 415.3, 0.06, 0.7);
            bell(t + 0.18, 392.0, 0.055, 0.9);
          } else if (o.settled) {
            var base = 392 * Math.pow(2, (o.step || 0) / 6);
            bell(t, base, 0.11, 2.8);
            bell(t + 0.08, base * 1.5, 0.06, 2.4);
            SFX.tick(t, { f: 1650, v: 0.05 });
          } else {
            SFX.tick(t, { f: 2100, v: 0.06 });
            bell(t + 0.02, 587.33 + (o.step || 0) * 60, 0.05, 1.2);
          }
        },
        vowChord: function (t, o) {
          if (o.final) {
            [146.83, 220, 293.66, 369.99, 440, 587.33].forEach(function (f, i) {
              var osc = ctx.createOscillator(), g = env(t + i * 0.06, 0.045, 0.18, 2.8);
              osc.type = i < 2 ? 'triangle' : 'sine';
              osc.frequency.value = f;
              osc.connect(g); g.connect(fxBus); osc.start(t + i * 0.06); osc.stop(t + 3.4);
            });
            swish(t + 0.1, 1.6, 0.045, 600, 2800);
          } else {
            var notesSeq = [293.66, 329.63, 369.99, 440.0, 587.33];
            var f = notesSeq[((o.step || 1) - 1) % notesSeq.length];
            bell(t, f, 0.055, 1.8);
            bell(t + 0.04, f * 0.5, 0.032, 1.6);
          }
        }
      };
      function sfx(kind, o) {
        if (muted || !SFX[kind] || !audio()) return false;
        if (ctx.state !== 'running') { if (!document.hidden) ctx.resume().catch(function () {}); return false; }
        try { SFX[kind](ctx.currentTime + 0.02, o || {}); notes++; } catch (e) { return false; }
        return true;
      }

      // ---- Which game or Hub path is on screen
      function activePath() {
        var p = document.documentElement && document.documentElement.getAttribute('data-map-path');
        return (p === 'desert' || p === 'stage' || p === 'peaks') ? p : 'constellation';
      }
      function activeView() {
        return (document.body && document.body.getAttribute('data-active-view')) || '';
      }
      function sandstormOn() {
        var s = document.getElementById('sandstorm-lockout-overlay');
        return !!(s && s.style.display !== 'none' && s.getClientRects().length);
      }
      function gatesMode() {
        var m = document.getElementById('modal-gates-tower-ii');
        return (m && m.dataset && m.dataset.gatesMode) || null;
      }
      function wireMood() {
        var w = document.querySelector('.messenger-app-window');
        return (w && w.dataset && w.dataset.mood) || 'dawn';
      }
      function onScreen() {
        var ids = Object.keys(BEDS);
        for (var i = 0; i < ids.length; i++) {
          if (ids[i] === 'wire-ambient-probe') continue;
          var m = document.getElementById(ids[i]);
          if (m && m.style.display !== 'none' && m.getClientRects().length) return ids[i];
        }
        if (sandstormOn()) return null;
        var probe = document.getElementById('wire-ambient-probe');
        if (probe && probe.style.display !== 'none' && probe.getClientRects().length) return 'wire-ambient-probe';
        return 'hub:' + activePath();
      }
      function bedDef(id, wm, gm) {
        if (!id) return null;
        if (id === 'wire-ambient-probe') return WIRE_MOOD_BEDS[wm] || BEDS[id];
        if (id === 'modal-gates-tower-ii' && (gm === 'return' || gm === 'farewell')) return GATES_RETURN_BED;
        if (id.indexOf('hub:') === 0) return HUB_BEDS[id.slice(4)] || HUB_BEDS.constellation;
        return BEDS[id] || null;
      }
      function mediaActive() {
        if (stingPlaying > 0) return true;
        try {
          var els = document.querySelectorAll('audio, video');
          for (var i = 0; i < els.length; i++) {
            var m = els[i];
            if (!m.paused && !m.ended && !m.muted) return true;
          }
        } catch (e) {}
        return false;
      }
      // three levels for the background: full, ducked under a film or a recorded piece, and silent while a game needs every ear
      // (hush: the music AND the room's ambience go to zero, so only the game's own sound is heard; its effects use fxBus)
      var busLevel = 'full';
      function updateBusDuck() {
        if (!ctx || !musicBus || !envBus) return;
        var ducked = autoDucked || mediaActive();
        mediaDucked = ducked;
        var level = hushed ? 'silent' : ducked ? 'ducked' : soft ? 'soft' : 'full';
        if (level === busLevel) return;
        busLevel = level;
        var t = ctx.currentTime, tau = level === 'full' || level === 'soft' ? 0.45 : 0.16;
        musicBus.gain.cancelScheduledValues(t);
        musicBus.gain.setTargetAtTime(level === 'silent' ? 0 : level === 'ducked' ? 0.14 : level === 'soft' ? 0.24 : 0.85, t, tau);
        envBus.gain.cancelScheduledValues(t);
        envBus.gain.setTargetAtTime(level === 'silent' ? 0 : level === 'ducked' ? 0.28 : level === 'soft' ? 0.3 : 0.55, t, tau);
      }
      function updateSongMix(fadeS) {
        if (!ctx || !bed || !bed.song) return;
        var g = bed.song.mix.gain, t = ctx.currentTime;
        var silent = hushed || autoDucked;
        g.cancelScheduledValues(t);
        g.setValueAtTime(Math.max(0.0001, g.value), t);
        g.linearRampToValueAtTime(silent ? 0.0001 : bed.song.level, t + (fadeS || (silent ? 0.55 : 1.6)));
      }
      function setAutoDuck(on) {
        on = !!on;
        if (on !== autoDucked) {
          autoDucked = on;
          updateSongMix(on ? 0.5 : 1.5);
        }
        updateBusDuck();
      }
      function sync() {
        var id = onScreen();
        var wm = id === 'wire-ambient-probe' ? wireMood() : null;
        var gm = id === 'modal-gates-tower-ii' ? gatesMode() : null;
        var duck = !!(id && id.indexOf('hub:') === 0 && activeView() === 'view-transmissions');
        if (id === current && wm === currentWireMood && gm === currentGatesMode) {
          setAutoDuck(duck);
          return;
        }
        if (bed) { fadeOut(bed); bed = null; }
        clearDynamicEnvs(0.8);
        current = id;
        currentWireMood = wm;
        currentGatesMode = gm;
        autoDucked = duck;
        // back to neutral only when no station is on screen: a game that set its level as it opened keeps it
        if (!id || id.indexOf('hub:') === 0) { intensity = 0.5; hushed = false; soft = false; }
        updateBusDuck();
        var def = bedDef(id, wm, gm);
        if (!def || !audio()) return;
        bed = build(def);
        bed.out.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE_S);
        updateBusDuck();
        if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(function () {});
      }
      setInterval(sync, POLL_MS);
      ['play', 'pause', 'ended'].forEach(function (ev) {
        document.addEventListener(ev, function () { updateBusDuck(); }, true);
      });

      // Restrained tactile UI foley for Hub navigation & non-Desert modals
      var lastUiFoley = 0;
      document.addEventListener('pointerdown', function (e) {
        if (muted || !ctx || ctx.state !== 'running') return;
        var now = performance.now();
        if (now - lastUiFoley < 70) return;
        var el = e.target && e.target.closest ? e.target.closest('button, [data-view]') : null;
        if (!el || el.id === 'ambience-toggle' || el.disabled) return;
        var inDesert = el.closest && el.closest('#modal-cairn-one,#modal-whispering-chasm,#modal-salt-playa,#modal-desert-lexicon,#modal-oasis-clepsydra,#modal-oasis-visions,#modal-gates-tower-ii,#modal-night-erg,#modal-stones-dream,#modal-bridge-spyglass,#modal-sun-monolith,#modal-sandstone-labyrinth,#modal-cairn-four,#modal-solstice-arch,#modal-polybius-stele,#modal-oracle-horizon');
        if (inDesert) return;
        if (el.matches('[data-view], .quest-path-btn, .trail-path-tab, #btn-open-satchel, #btn-open-journal, .modal-close, .rw-close, .chasm3d-close, .chasm3d-reward-btn')) {
          lastUiFoley = now;
          sfx('tick', { f: 1650 + Math.random() * 240, v: 0.025 });
        }
      }, true);

      // Sound may only start after a gesture; the tab going away pauses it
      function wake() {
        var fresh = !ctx;
        if (!audio()) return;
        if (fresh && !bed) current = '\u0000wake';   // the bed asked for before the first gesture is built now
        if (ctx.state === 'suspended' && !document.hidden) {
          ctx.resume().then(function () { if (bed && bed.song) bed.song.tick(); }).catch(function () {});
        }
        sync();
      }
      ['pointerdown', 'keydown', 'touchend'].forEach(function (ev) { window.addEventListener(ev, wake, true); });
      document.addEventListener('visibilitychange', function () {
        if (!ctx) return;
        if (document.hidden) ctx.suspend().catch(function () {});
        else wake();
      });

      // ---- The speaker button
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'ambience-toggle';
      btn.className = 'ambience-toggle';
      function paint() {
        btn.textContent = muted ? '🔇' : '🔊';
        btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
        btn.setAttribute('aria-label', muted ? 'Sound and music are off: turn them on' : 'Sound and music are on: turn them off');
        btn.title = muted ? 'Sound and music: off' : 'Sound and music: on';
      }
      function setMuted(m) {
        muted = !!m;
        try { localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false'); } catch (e) {}
        if (ctx) {
          master.gain.cancelScheduledValues(ctx.currentTime);
          master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
          master.gain.linearRampToValueAtTime(muted ? 0 : MASTER, ctx.currentTime + 0.4);
        }
        paint();
      }
      btn.addEventListener('click', function () { setMuted(!muted); });
      paint();
      document.body.appendChild(btn);

      function playBuffer(buf, opts) {
        opts = opts || {};
        if (muted || !buf || !audio()) return false;
        if (ctx.state !== 'running') { try { if (!document.hidden) ctx.resume(); } catch (e) {} if (ctx.state !== 'running') return false; }
        try {
          var t = ctx.currentTime + (opts.delay || 0);
          var src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = !!opts.loop;
          var rate = opts.rate == null ? 1 : opts.rate;
          if (!opts.exact && !opts.loop) rate *= (0.975 + Math.random() * 0.05);
          src.playbackRate.value = Math.max(0.4, Math.min(2.5, rate));
          var g = ctx.createGain();
          var vol = opts.volume == null ? 0.8 : opts.volume;
          if (!opts.exact && !opts.loop) vol *= (0.94 + Math.random() * 0.12);
          g.gain.value = Math.max(0, Math.min(3.2, vol * 2));   // (×2: through the shared master the rooms' sounds sat ~10 dB lower against the music than before 5-12)
          src.connect(g);   // (the source was never wired: every recorded room sound played into nothing)
          var out = fxBus;
          if (opts.pan != null && typeof ctx.createStereoPanner === 'function') {
            var p = ctx.createStereoPanner();
            p.pan.value = Math.max(-0.85, Math.min(0.85, opts.pan));
            g.connect(p); p.connect(out);
          } else {
            g.connect(out);
          }
          if (opts.reverb != null && verb) {
            var rSend = ctx.createGain();
            rSend.gain.value = Math.max(0, Math.min(1, opts.reverb));
            g.connect(rSend); rSend.connect(verb);
          }
          src.start(t);
          if (opts.loop) {
            return {
              stop: function (fadeS) {
                var fs = fadeS == null ? 0.12 : fadeS, now = ctx.currentTime;
                try {
                  g.gain.cancelScheduledValues(now);
                  g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
                  g.gain.linearRampToValueAtTime(0.0001, now + fs);
                  src.stop(now + fs + 0.04);
                } catch (e) {}
              }
            };
          }
          notes++;
          return true;
        } catch (e) { return false; }
      }

      return {
        beds: BEDS,
        setMuted: setMuted,
        ctx: function () { return audio(); },
        playBuffer: playBuffer,
        setEnv: setEnv,
        setRoomProfile: setRoomProfile,
        // a recorded piece played once over the bed (name of a file in assets/audio/stage/music/): the mirror made whole
        sting: function (name, level) {
          if (muted || !audio()) return false;
          loadTrack(name, function (ok) {
            if (!ok || muted || ctx.state !== 'running') return;
            stingPlaying++; updateBusDuck();
            var src = ctx.createBufferSource(), g = ctx.createGain();
            src.buffer = tracks[name]; g.gain.value = level || 1.6;
            src.connect(g); g.connect(comp || master);
            src.onended = function () { stingPlaying = Math.max(0, stingPlaying - 1); updateBusDuck(); };
            src.start();
          });
          return true;
        },
        sfx: sfx,
        // how much is happening in the game (0 calm … 1 the last steps): the drum and the string answer it
        intensity: function (k) { intensity = Math.max(0, Math.min(1, +k || 0)); },
        // the background (music and room ambience) goes silent while a game needs every ear, and comes back after
        // hush('soft'): the background stays, very low under a game that waits for the player (the game's song is not playing)
        hush: function (on) {
          var s = on === 'soft';
          on = !!on && !s;
          if (on === hushed && s === soft) return;
          var changed = on !== hushed;
          hushed = on; soft = s;
          if (changed) updateSongMix(on ? 0.6 : 2.5);
          updateBusDuck();
        },
        state: function () {
          var d = current ? bedDef(current, currentWireMood, currentGatesMode) : null;
          return {
            bed: d ? d.name : null,
            muted: muted,
            running: !!(ctx && ctx.state === 'running'),
            music: bed && bed.mood || null,
            track: bed && bed.song && bed.song.track || null,
            env: bed && bed.envName || null,
            dynamicEnvs: Object.keys(dynamicEnvs),
            room: currentRoom,
            ducked: autoDucked || mediaDucked,
            notes: notes,
            intensity: intensity,
            hushed: hushed,
            background: busLevel   // 'full' · 'ducked' (a film, a recorded piece) · 'silent' (a game played by ear)
          };
        }
      };
    })();
