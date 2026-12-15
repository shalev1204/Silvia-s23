/* The Frozen Descent · sound (forked from the Rooftop Pursuit). window.FDAudio
   FDAudio.create({ isMuted: fn, samples: false|true|[names], base: './assets/audio/descent/', context: AudioContext? })
   → { play(name, opts) → handle|null, music(cmd, value), wind(speed), footstep(speed), unlock(), suspend(), resume(),
       refreshMute(), destroy(), names, ctx() }
   Everything is synthesized with WebAudio. Sample files override the synth only when asked for (`samples: true` reads
   <base>manifest.json, a JSON array of names; an array lists the names directly), so an absent folder never logs a 404.
   Sound names: step, laneWhoosh, jump, land, roll, coin, spark, stumble, crash, barrelRoll, scoutTaunt, countdownTick,
   go, legClear, catch, winFanfare, uiTap; pass 2 (rewards): nearMiss, perfect, strideUp {level 2–5}, strideLost,
   lineComplete, milestone, feat, star {n 1–3}, newBest, scoreTick {p 0–1}, reach, heartbeat (one beat), slowmo {dur}.
   coin {index?, run?, stride?, pan?}: climbs a pentatonic scale along a run (resets on a new `run` id or after a 0.75 s
   pause), tiny random detune, a sparkle layer at stride x3 and up; dense bursts are thinned so 30 coins never clip.
   Loops: music (sample name 'music_loop'), wind (sample name 'wind_loop').
   music('start' | 'stop' | 'pause' | 'resume' | 'intensity', v 0–1 | 'heartbeat', on) or music(v).
   Mix: sfx and music buses → compressor → soft clipper (never past 0.98); big moments duck the music; slowmo dips it under a low-pass.
   Unknown names are ignored (play returns null). Plain ES5, no dependencies. */
(function () {
  'use strict';

  var NAMES = ['step', 'laneWhoosh', 'jump', 'land', 'roll', 'coin', 'spark', 'stumble', 'crash', 'barrelRoll', 'scoutTaunt',
    'countdownTick', 'go', 'legClear', 'catch', 'winFanfare', 'uiTap',
    'nearMiss', 'perfect', 'strideUp', 'strideLost', 'lineComplete', 'milestone', 'feat', 'star', 'newBest', 'scoreTick',
    'reach', 'heartbeat', 'slowmo'];
  var LOOPS = ['music_loop', 'wind_loop'];

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function create(opts) {
    opts = opts || {};
    var isMutedFn = typeof opts.isMuted === 'function' ? opts.isMuted : function () { return false; };
    var base = opts.base || './assets/audio/descent/';
    var ctx = opts.context || null;
    var offline = !!opts.context && typeof OfflineAudioContext !== 'undefined' && opts.context instanceof OfflineAudioContext;
    var master = null, comp = null, limiter = null, sfxBus = null, musicBus = null, musicDuck = null, musicLP = null, windBus = null, noiseBuf = null, verb = null;
    var recent = {};               // name → [start times] (voice thinning)
    var coinRun = null;
    var samples = {};              // name → AudioBuffer
    var loopPts = {};              // name → { start, end } seconds (manifest "loops", to skip mp3 encoder padding)
    var samplesAsked = false;
    var plucks = {};               // midi → AudioBuffer (Karplus-Strong lute)
    var coinCombo = 0, coinLast = 0, stepSide = 1;
    var destroyed = false;

    function muted() { try { return !!isMutedFn(); } catch (e) { return false; } }

    // ------------------------------------------------------------------ context & graph
    // (13-12, round 2) no context before a gesture: Chrome prints "The AudioContext was not allowed to start" for a context
    // made before the page was touched (the QR deep link opens the game at load; testers open it from code). Until then
    // music/wind/footsteps only remember what was asked; the first tap or key builds the engine and starts them.
    var gestured = false;
    function mayStart() {
      if (gestured || offline) return true;
      try { if (navigator.userActivation && navigator.userActivation.hasBeenActive) return (gestured = true); } catch (e) {}
      return false;
    }
    function ensure() {
      if (destroyed) return null;
      if (!ctx) {
        if (!mayStart()) return null;
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { return null; } }
      }
      if (!master) {
        master = ctx.createGain();
        master.gain.value = muted() ? 0 : 1;
        comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -12; comp.knee.value = 8; comp.ratio.value = 6; comp.attack.value = 0.004; comp.release.value = 0.18;
        // the safety net after the compressor (whose automatic make-up gain can overshoot on fast attacks): a soft clipper,
        // linear up to 0.6, then a smooth knee that never passes 0.98 even for twice full scale
        limiter = ctx.createWaveShaper();
        var pre = ctx.createGain(), post = ctx.createGain(), N = 2048, curve = new Float32Array(N);
        pre.gain.value = 0.5; post.gain.value = 1;
        for (var ci = 0; ci < N; ci++) {
          var y = (ci / (N - 1) * 2 - 1) * 2, ay = Math.abs(y);
          curve[ci] = (ay < 0.6 ? ay : 0.6 + 0.38 * Math.tanh((ay - 0.6) / 0.38)) * (y < 0 ? -1 : 1);
        }
        limiter.curve = curve; limiter.oversample = '2x';
        master.connect(comp); comp.connect(pre); pre.connect(limiter); limiter.connect(post); post.connect(ctx.destination);
        sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
        musicBus = ctx.createGain(); musicBus.gain.value = 0.42;
        musicDuck = ctx.createGain(); musicDuck.gain.value = 1;
        musicLP = ctx.createBiquadFilter(); musicLP.type = 'lowpass'; musicLP.frequency.value = 18000; musicLP.Q.value = 0.7;
        musicBus.connect(musicDuck); musicDuck.connect(musicLP); musicLP.connect(master);
        windBus = ctx.createGain(); windBus.gain.value = 0.0; windBus.connect(master);
        // a small rooftop "air": two feedback delays, low-passed, for the scout's laugh and the fanfare tails
        verb = ctx.createGain(); verb.gain.value = 0.5;
        var d1 = ctx.createDelay(1), d2 = ctx.createDelay(1), fb1 = ctx.createGain(), fb2 = ctx.createGain(), lp = ctx.createBiquadFilter();
        d1.delayTime.value = 0.137; d2.delayTime.value = 0.211; fb1.gain.value = 0.32; fb2.gain.value = 0.26;
        lp.type = 'lowpass'; lp.frequency.value = 2600;
        verb.connect(lp); lp.connect(d1); lp.connect(d2); d1.connect(fb1); fb1.connect(d1); d2.connect(fb2); fb2.connect(d2);
        var vout = ctx.createGain(); vout.gain.value = 0.5; d1.connect(vout); d2.connect(vout); vout.connect(master);
        noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
        var nd = noiseBuf.getChannelData(0);
        for (var i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
        // what was asked before the engine existed starts now (the title music, a heartbeat, footsteps)
        if (!held && (mus.on || mus.heart || foot.rate > 0)) { mus.next = ctx.currentTime + 0.06; startTimer(); }
      }
      return ctx;
    }

    function refreshMute() {
      if (!ctx || !master) return;
      var target = muted() ? 0 : 1;
      if (Math.abs(master.gain.value - target) < 0.001) return;
      var t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(target, t + 0.08);
    }

    // iOS / Safari: the context only starts inside a touch; play one silent sample there, then forget the listeners
    var unlockEvents = ['touchstart', 'touchend', 'pointerdown', 'mousedown', 'keydown', 'click'];
    function unlock() {
      var c = ensure();
      if (!c) return;
      try { if (c.state === 'suspended' && c.resume) c.resume(); } catch (e) {}
      try {
        var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
        s.buffer = b; s.connect(c.destination); s.start(0);
      } catch (e) {}
      loadSamples();
      if (c.state === 'running') detachUnlock();
    }
    function onGesture(e) {
      if (e && e.isTrusted === false) return;   // a click() made by code (the Hub does that at load) is not a gesture
      gestured = true; unlock(); if (ctx && !held && wnd.speed > 0) wind(wnd.speed);
    }
    function detachUnlock() {
      unlockEvents.forEach(function (ev) { document.removeEventListener(ev, onGesture, true); });
    }
    if (!offline && typeof document !== 'undefined') {
      unlockEvents.forEach(function (ev) { document.addEventListener(ev, onGesture, { capture: true, passive: true }); });
    }
    var wasRunning = false;
    function onVis() {
      if (!ctx || offline) return;
      if (document.hidden) { wasRunning = ctx.state === 'running'; try { ctx.suspend(); } catch (e) {} }
      else if (wasRunning) { try { ctx.resume(); } catch (e) {} }
    }
    if (!offline && typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);

    // ------------------------------------------------------------------ optional samples
    function loadSamples() {
      if (samplesAsked || offline || !opts.samples || typeof fetch !== 'function') return;
      samplesAsked = true;
      var list = Array.isArray(opts.samples) ? Promise.resolve(opts.samples)
        : fetch(base + 'manifest.json').then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (j) { if (j && j.loops) loopPts = j.loops; return Array.isArray(j) ? j : (j && j.files) || []; });
      list.then(function (names) {
        names.forEach(function (n) {
          n = String(n).replace(/\.mp3$/, '');
          if (NAMES.indexOf(n) < 0 && LOOPS.indexOf(n) < 0) return;
          fetch(base + n + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
            .then(function (ab) {
              return new Promise(function (res, rej) { var p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
            })
            .then(function (buf) { samples[n] = buf; if (n === 'music_loop' && mus.on) restartMusic(); if (n === 'wind_loop' && wnd.nodes) rebuildWind(); })
            .catch(function () {});
        });
      }).catch(function () {});
    }

    // ------------------------------------------------------------------ building blocks
    function now() { return ctx.currentTime + 0.005; }
    function panner(p, dest) {
      if (ctx.createStereoPanner && p) {
        var sp = ctx.createStereoPanner(); sp.pan.value = clamp(p, -1, 1); sp.connect(dest); return sp;
      }
      return dest;
    }
    function envGain(t, a, peak, d, dest, curve) {
      var g = ctx.createGain();
      g.gain.value = 0;              // silent before t too: a new gain is 1, and one frame of it lets the source's onset click through
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + Math.max(0.001, a));
      if (curve === 'lin') g.gain.linearRampToValueAtTime(0.0001, t + a + d);
      else g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
      g.connect(dest);
      return g;
    }
    function tone(type, f0, f1, t, dur, peak, dest, a) {
      var o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      var g = envGain(t, a || 0.004, peak, dur, dest);
      o.connect(g); o.start(t); o.stop(t + (a || 0.004) + dur + 0.02);
      return o;
    }
    function noise(t, dur, ftype, f0, f1, q, peak, dest, a, curve) {
      var s = ctx.createBufferSource();
      s.buffer = noiseBuf;
      s.loop = true;
      var f = ctx.createBiquadFilter();
      f.type = ftype; f.Q.value = q || 0.8;
      f.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      var g = envGain(t, a || 0.003, peak, dur, dest, curve);
      s.connect(f); f.connect(g);
      s.start(t, Math.random() * 1.5); s.stop(t + (a || 0.003) + dur + 0.02);
      return { src: s, filter: f, gain: g };
    }
    function voice(t, f0, f1, dur, peak, formants, dest) {
      // a little vocal grunt / laugh: a buzzy source through two formant filters
      var o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      var g = envGain(t, 0.012, peak, dur, dest);
      formants.forEach(function (fm) {
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fm[0]; bp.Q.value = fm[1];
        var bg = ctx.createGain(); bg.gain.value = fm[2] || 1;
        o.connect(bp); bp.connect(bg); bg.connect(g);
      });
      o.start(t); o.stop(t + dur + 0.05);
    }
    function brass(t, midi, dur, peak, dest) {
      // two detuned saws and a filter that opens like a breath into a horn
      var f = mtof(midi);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2;
      lp.frequency.setValueAtTime(f * 1.2, t);
      lp.frequency.linearRampToValueAtTime(f * 6, t + 0.05);
      lp.frequency.exponentialRampToValueAtTime(f * 3, t + Math.max(0.08, dur));
      var g = ctx.createGain(); g.gain.value = 0;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.03);
      g.gain.setValueAtTime(peak * 0.8, t + Math.max(0.04, dur - 0.05));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
      lp.connect(g); g.connect(dest);
      [-6, 6].forEach(function (cents) {
        var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = cents;
        o.connect(lp); o.start(t); o.stop(t + dur + 0.15);
      });
    }
    function bell(t, f, dur, peak, dest) {
      [[1, 1], [2.76, 0.32], [5.4, 0.12], [8.93, 0.05]].forEach(function (p, i) {
        if (f * p[0] > ctx.sampleRate * 0.42) return;          // no partials near Nyquist: they alias into clicks
        tone('sine', f * p[0], 0, t, dur / (1 + i * 0.9), peak * p[1], dest, 0.002);
      });
    }
    function pluckBuffer(midi) {
      if (plucks[midi]) return plucks[midi];
      var sr = ctx.sampleRate, f = mtof(midi), n = Math.floor(sr * 1.1);
      var buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
      var N = Math.max(2, Math.round(sr / f)), ring = new Float32Array(N), i, prev = 0;
      for (i = 0; i < N; i++) { var r = Math.random() * 2 - 1; prev = prev * 0.45 + r * 0.55; ring[i] = prev; } // softer pick
      var idx = 0, decay = 0.9965 - Math.max(0, (midi - 60)) * 0.0004;
      for (i = 0; i < n; i++) {
        var nx = (idx + 1) % N;
        var v = ring[idx];
        d[i] = v;
        ring[idx] = (v + ring[nx]) * 0.5 * decay;
        idx = nx;
      }
      var peak = 0;
      for (i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
      if (peak > 0) for (i = 0; i < n; i++) d[i] /= peak;
      plucks[midi] = buf;
      return buf;
    }
    function pluck(t, midi, peak, dest, pan) {
      var s = ctx.createBufferSource();
      s.buffer = pluckBuffer(midi);
      var body = ctx.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 420; body.Q.value = 1.2; body.gain.value = 5;
      var g = ctx.createGain(); g.gain.value = 0;             // a 2 ms pick: the raw noise burst of the first period would click
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      s.connect(body); body.connect(g); g.connect(panner(pan || 0, dest));
      s.start(t); s.stop(t + 1.05);
    }
    function playSample(name, o, t) {
      var buf = samples[name];
      if (!buf) return null;
      var s = ctx.createBufferSource();
      s.buffer = buf;
      if (o.rate) s.playbackRate.value = o.rate;
      if (o.loop) s.loop = true;
      var g = ctx.createGain(); g.gain.value = o.gain != null ? o.gain : 1;
      s.connect(g); g.connect(panner(o.pan || 0, o.dest || sfxBus));
      s.start(t);
      if (o.until) s.stop(o.until);
      return { stop: function () { try { g.gain.setTargetAtTime(0, ctx.currentTime, 0.04); s.stop(ctx.currentTime + 0.2); } catch (e) {} } };
    }

    // ------------------------------------------------------------------ the sounds
    var PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
    var SFX = {
      step: function (t, o, out) {
        var k = clamp(((o.speed || 10) - 8) / 7, 0, 1);
        stepSide = -stepSide;
        var dest = panner(stepSide * 0.12, out);
        var v = 0.75 + Math.random() * 0.3;
        tone('sine', 95 + 25 * k, 48, t, 0.07, 0.2 * v, dest);
        if (o.surface === 'wood') noise(t, 0.05, 'bandpass', 900 + Math.random() * 200, 0, 2.5, 0.16 * v, dest);
        else if (o.surface === 'canvas') noise(t, 0.08, 'lowpass', 700, 300, 0.7, 0.14 * v, dest);
        else noise(t, 0.04 + 0.01 * Math.random(), 'bandpass', 2100 + 900 * k + Math.random() * 500, 0, 1.4, (0.13 + 0.08 * k) * v, dest);
      },
      laneWhoosh: function (t, o, out) {
        var dir = o.dir || 1;
        var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        var dest = out;
        if (p) { p.pan.setValueAtTime(-dir * 0.45, t); p.pan.linearRampToValueAtTime(dir * 0.45, t + 0.2); p.connect(out); dest = p; }
        noise(t, 0.2, 'bandpass', 520, 2600, 0.9, 0.42, dest, 0.03);
        noise(t, 0.12, 'highpass', 3000, 6000, 0.7, 0.05, dest, 0.02);
      },
      jump: function (t, o, out) {
        noise(t, 0.2, 'bandpass', 700, 2400, 0.9, 0.26, out, 0.02);
        tone('triangle', 210, 420, t, 0.13, 0.07, out);
        voice(t + 0.01, 190, 230, 0.09, 0.08, [[650, 6], [1100, 7, 0.7]], out);
      },
      land: function (t, o, out) {
        var h = o.heavy ? 1.35 : 1;
        tone('sine', 130, 42, t, 0.14 * h, 0.34 * h, out);
        noise(t, 0.08, 'lowpass', 900, 200, 0.7, 0.22 * h, out);
        for (var i = 0; i < 3; i++) noise(t + 0.02 + i * 0.03 + Math.random() * 0.01, 0.03, 'bandpass', 2600 + Math.random() * 1600, 0, 3, (0.1 - i * 0.025) * h, out);
      },
      roll: function (t, o, out) {
        tone('sine', 110, 55, t, 0.1, 0.18, out);
        var n = noise(t, 0.55, 'lowpass', 1100, 380, 0.8, 0.24, out, 0.02, 'lin');
        var lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = 13; lg.gain.value = 0.1;
        lfo.connect(lg); lg.connect(n.gain.gain); lfo.start(t); lfo.stop(t + 0.6);
        noise(t + 0.05, 0.3, 'bandpass', 1800, 900, 1.5, 0.06, out, 0.05);
      },
      coin: function (t, o, out) {
        var semi = coinSemi(o.index != null ? o.index : coinIndex(o));
        var f = 880 * Math.pow(2, (semi + (Math.random() * 0.24 - 0.12)) / 12);   // ±12 cents: never the same coin twice
        var g = (o._g || 1) * (1 - 0.28 * semi / 16);                               // high notes a touch softer
        var dest = panner(o.pan != null ? o.pan : (Math.random() * 0.3 - 0.15), out);
        var dec = 0.36 + Math.random() * 0.08;
        tone('sine', f, 0, t, dec, 0.15 * g, dest, 0.002);
        tone('sine', f * (2.74 + Math.random() * 0.06), 0, t, dec * 0.4, 0.045 * g, dest, 0.002);
        tone('sine', f * 5.4, 0, t, 0.06, 0.018 * g, dest, 0.001);
        tone('sine', f * 1.5, 0, t + 0.045, 0.15, 0.045 * g, dest, 0.002);            // the little "ka-ching" second ping
        if ((o.stride || 1) >= 3) {                                                  // stride x3+: a soft sparkle on top
          var k = ((o.stride || 3) - 2) / 3;
          noise(t + 0.02, 0.16, 'highpass', 7500, 10000, 0.7, (0.02 + 0.02 * k) * g, dest, 0.01);
          tone('sine', f * 2, 0, t + 0.07, 0.2, (0.025 + 0.02 * k) * g, dest, 0.002);
        }
      },
      spark: function (t, o, out) {
        [86, 90, 93, 98].forEach(function (m, i) { bell(t + i * 0.05, mtof(m), 0.7, 0.09, out); });
        tone('sine', 190, 420, t, 0.35, 0.12, out, 0.03);
        noise(t, 0.6, 'highpass', 6500, 9000, 0.7, 0.05, out, 0.04);
        var s = ctx.createGain(); s.gain.value = 0.5; s.connect(verb); bell(t + 0.2, mtof(98), 0.9, 0.05, s);
      },
      stumble: function (t, o, out) {
        tone('sine', 105, 48, t, 0.2, 0.42, out);
        noise(t, 0.28, 'bandpass', 1600, 520, 1.1, 0.2, out, 0.01);
        voice(t + 0.02, 165, 105, 0.17, 0.13, [[620, 5], [1000, 6, 0.6]], out);
        for (var i = 0; i < 2; i++) noise(t + 0.08 + i * 0.06, 0.03, 'bandpass', 3000 + Math.random() * 1500, 0, 3, 0.07, out);
      },
      crash: function (t, o, out) {
        tone('sine', 75, 28, t, 0.7, 0.62, out);
        noise(t, 0.55, 'lowpass', 2200, 180, 0.7, 0.5, out, 0.004);
        voice(t + 0.03, 150, 85, 0.24, 0.13, [[560, 5], [900, 6, 0.6]], out);
        for (var i = 0; i < 9; i++) {
          noise(t + 0.03 + Math.random() * 0.4, 0.025 + Math.random() * 0.03, 'bandpass', 2000 + Math.random() * 3500, 0, 4, 0.08 + Math.random() * 0.1, out);
        }
        tone('triangle', 520, 380, t + 0.05, 0.3, 0.05, out);
      },
      barrelRoll: function (t, o, out) {
        // o.dur = seconds until it reaches Hermes (default 1.5, up to 8): far and dull at first, loud and bright on arrival,
        // then it rolls past and fades. The handle's stop() cuts it short.
        var dur = barrelDur(o), tail = 0.45, total = dur + tail;
        var g = ctx.createGain(); g.gain.value = 0;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.2);
        g.gain.exponentialRampToValueAtTime(1, t + Math.max(0.3, dur));
        g.gain.linearRampToValueAtTime(0.0001, t + total);
        g.connect(panner(o.pan || 0, out));
        var n = noise(t, total, 'lowpass', 170, 0, 0.9, 0.34, g, 0.02, 'lin');
        n.filter.frequency.setValueAtTime(170, t); n.filter.frequency.exponentialRampToValueAtTime(420, t + Math.max(0.3, dur));
        n.filter.frequency.exponentialRampToValueAtTime(220, t + total);
        var lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = 7; lg.gain.value = 0.16; lfo.connect(lg); lg.connect(n.gain.gain); lfo.start(t); lfo.stop(t + total);
        for (var k = 0.05; k < total - 0.1; k += 0.14 + Math.random() * 0.05) tone('sine', 150 + Math.random() * 30, 80, t + k, 0.06, 0.12, g);
        var stopped = false;
        return { stop: function () { if (stopped) return; stopped = true; try { var c = ctx.currentTime; g.gain.cancelScheduledValues(c); g.gain.setValueAtTime(g.gain.value, c); g.gain.linearRampToValueAtTime(0.0001, c + 0.12); } catch (e) {} } };
      },
      scoutTaunt: function (t, o, out) {
        var dest = panner(o.pan || 0, out);
        var wet = ctx.createGain(); wet.gain.value = 0.7; wet.connect(verb);
        var dist = ctx.createBiquadFilter(); dist.type = 'lowpass'; dist.frequency.value = 3200; dist.connect(dest); dist.connect(wet);
        for (var i = 0; i < 4; i++) {
          var tt = t + i * 0.12, p = 330 - i * 18;
          voice(tt, p, p * 0.86, 0.085, 0.42 - i * 0.05, [[820, 5], [1250, 6, 0.8], [2600, 8, 0.25]], dist);
          noise(tt, 0.05, 'bandpass', 1800, 0, 1.2, 0.06, dist, 0.005);
        }
      },
      countdownTick: function (t, o, out) {
        var hi = (o.n === 1);
        tone('sine', hi ? 1560 : 1180, 0, t, 0.07, 0.2, out, 0.001);
        tone('sine', hi ? 2340 : 1770, 0, t, 0.03, 0.06, out, 0.001);
        noise(t, 0.02, 'bandpass', 3200, 0, 2, 0.12, out);
        tone('sine', 110, 55, t, 0.12, 0.25, out);
      },
      go: function (t, o, out) {
        [62, 66, 69, 74].forEach(function (m) { brass(t, m, 0.42, 0.085, out); });
        tone('sine', 95, 40, t, 0.3, 0.45, out);
        noise(t, 0.7, 'highpass', 5500, 7000, 0.6, 0.12, out, 0.005);
        var w = ctx.createGain(); w.gain.value = 0.4; w.connect(verb); brass(t, 74, 0.42, 0.06, w);
      },
      legClear: function (t, o, out) {
        [[69, 0, 0.11], [74, 0.12, 0.11], [78, 0.24, 0.11], [81, 0.36, 0.5]].forEach(function (n) { brass(t + n[1], n[0], n[2], 0.1, out); });
        bell(t + 0.36, mtof(93), 0.9, 0.06, out);
        for (var i = 0; i < 6; i++) noise(t + 0.36 + i * 0.05, 0.05, 'highpass', 7000, 0, 0.7, 0.05, out);
      },
      'catch': function (t, o, out) {
        tone('sine', 90, 35, t, 0.4, 0.5, out);
        noise(t, 0.3, 'lowpass', 3000, 300, 0.7, 0.25, out);
        noise(t + 0.05, 0.9, 'bandpass', 800, 5000, 0.6, 0.08, out, 0.3, 'lin');
        [62, 66, 69, 74, 78].forEach(function (m, i) { bell(t + 0.35 + i * 0.03, mtof(m + 12), 1.4, 0.05, out); });
        var w = ctx.createGain(); w.gain.value = 0.6; w.connect(verb); bell(t + 0.4, mtof(86), 1.5, 0.06, w);
      },
      winFanfare: function (t, o, out) {
        var mel = [[74, 0, 0.14], [74, 0.16, 0.07], [74, 0.25, 0.07], [78, 0.34, 0.28], [81, 0.64, 0.28], [78, 0.94, 0.14], [81, 1.1, 0.14], [86, 1.26, 1.1]];
        var low = [[69, 0, 0.14], [69, 0.16, 0.07], [69, 0.25, 0.07], [74, 0.34, 0.28], [78, 0.64, 0.28], [74, 0.94, 0.14], [78, 1.1, 0.14], [81, 1.26, 1.1]];
        var w = ctx.createGain(); w.gain.value = 0.35; w.connect(verb);
        mel.forEach(function (n) { brass(t + n[1], n[0], n[2], 0.1, out); brass(t + n[1], n[0], n[2], 0.05, w); });
        low.forEach(function (n) { brass(t + n[1], n[0], n[2], 0.06, out); });
        brass(t + 1.26, 62, 1.1, 0.07, out);
        // timpani roll in, a stroke on the last note
        for (var k = 0; k < 0.32; k += 0.045) tone('sine', 73.4, 70, t + k, 0.1, 0.12 + k * 0.4, out);
        tone('sine', 73.4, 60, t + 1.26, 0.9, 0.5, out);
        tone('sine', 110, 100, t + 1.26, 0.7, 0.22, out);
        noise(t + 1.26, 1.4, 'highpass', 5000, 7000, 0.6, 0.11, out, 0.02);
        bell(t + 1.3, mtof(98), 1.6, 0.05, w);
      },
      // ---------------- pass 2: rewards
      nearMiss: function (t, o, out) {                      // a hair's breadth: air rushes past, two quick bright pings
        var dir = o.dir || (Math.random() < 0.5 ? -1 : 1);
        var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, dest = out;
        if (p) { p.pan.setValueAtTime(dir * 0.6, t); p.pan.linearRampToValueAtTime(-dir * 0.3, t + 0.18); p.connect(out); dest = p; }
        noise(t, 0.16, 'bandpass', 3200, 900, 1.4, 0.24, dest, 0.01);
        bell(t + 0.06, mtof(88), 0.25, 0.07, out);
        bell(t + 0.12, mtof(93), 0.3, 0.07, out);
      },
      perfect: function (t, o, out) {                       // a crisp click and a clean open fifth, a little shimmer
        noise(t, 0.012, 'bandpass', 4200, 0, 2, 0.12, out);
        bell(t + 0.01, mtof(93), 0.5, 0.09, out);
        bell(t + 0.01, mtof(100), 0.45, 0.06, out);
        noise(t + 0.03, 0.3, 'highpass', 8000, 11000, 0.7, 0.035, out, 0.02);
        var w = ctx.createGain(); w.gain.value = 0.4; w.connect(verb); bell(t + 0.01, mtof(100), 0.5, 0.05, w);
      },
      strideUp: function (t, o, out) {                      // a rising lute run, higher for each stride, brass on x4/x5
        var L = clamp(o.level || 2, 2, 5), root = 62 + (L - 2) * 2;
        [0, 4, 7, 12].forEach(function (iv, k) { pluck(t + k * 0.045, root + iv + 12, 0.2, out, k % 2 ? 0.2 : -0.2); });
        bell(t + 0.18, mtof(root + 24), 0.5, 0.07, out);
        if (L >= 4) { brass(t + 0.17, root + 12, 0.28, 0.06, out); brass(t + 0.17, root + 19, 0.28, 0.04, out); }
        if (L >= 5) noise(t + 0.17, 0.5, 'highpass', 6500, 9000, 0.6, 0.06, out, 0.02);
      },
      strideLost: function (t, o, out) {                    // gentle: a soft wooden tick and a falling half-step, quiet
        noise(t, 0.012, 'bandpass', 1600, 0, 2, 0.06, out);
        pluck(t + 0.01, 64, 0.09, out, 0);
        pluck(t + 0.12, 63, 0.07, out, 0);
      },
      lineComplete: function (t, o, out) {                  // a cascade of five coins upward and a bright sparkle
        [0, 2, 4, 7, 9, 12].forEach(function (s, k) { bell(t + k * 0.05, 880 * Math.pow(2, (s + 12) / 12), 0.35, 0.06 - k * 0.004, out); });
        noise(t + 0.25, 0.5, 'highpass', 7000, 10000, 0.6, 0.05, out, 0.02);
        tone('sine', 220, 440, t, 0.3, 0.06, out, 0.02);
      },
      milestone: function (t, o, out) {                     // a small far bell, a fourth apart
        var w = ctx.createGain(); w.gain.value = 0.5; w.connect(verb);
        bell(t, mtof(81), 0.7, 0.06, out); bell(t + 0.11, mtof(86), 0.9, 0.07, out); bell(t + 0.11, mtof(86), 0.9, 0.04, w);
      },
      feat: function (t, o, out) {                          // a warm chord of bells and a short brass swell
        [74, 78, 81, 86].forEach(function (m, k) { bell(t + k * 0.04, mtof(m), 1.0, 0.05, out); });
        brass(t + 0.05, 62, 0.5, 0.045, out); brass(t + 0.05, 69, 0.5, 0.035, out);
        var w = ctx.createGain(); w.gain.value = 0.5; w.connect(verb); bell(t + 0.16, mtof(98), 1.0, 0.04, w);
      },
      star: function (t, o, out) {                          // each star a step higher: E6, A6, C#7
        var n = clamp(o.n || 1, 1, 3), m = [88, 93, 97][n - 1];
        noise(t, 0.02, 'bandpass', 3000, 0, 2, 0.08, out);
        bell(t + 0.005, mtof(m), 0.6, 0.1, out);
        bell(t + 0.005, mtof(m + 7), 0.4, 0.04, out);
        noise(t + 0.02, 0.25, 'highpass', 7500, 10000, 0.6, 0.03 + n * 0.01, out, 0.01);
      },
      newBest: function (t, o, out) {                       // a brass flourish up to the octave and a peal of bells
        [[62, 0, 0.1], [66, 0.1, 0.1], [69, 0.2, 0.1], [74, 0.3, 0.55]].forEach(function (n) { brass(t + n[1], n[0] + 12, n[2], 0.08, out); });
        brass(t + 0.3, 69, 0.55, 0.05, out); brass(t + 0.3, 66, 0.55, 0.04, out);
        [86, 90, 93, 98, 93, 98].forEach(function (m, k) { bell(t + 0.32 + k * 0.07, mtof(m), 0.8, 0.045, out); });
        tone('sine', 73.4, 60, t + 0.3, 0.6, 0.3, out);
        var w = ctx.createGain(); w.gain.value = 0.5; w.connect(verb); bell(t + 0.4, mtof(98), 1.2, 0.05, w);
      },
      scoreTick: function (t, o, out) {                     // the counter rolling: a tiny tick that rises with progress
        var p = clamp(o.p != null ? o.p : 0.5, 0, 1);
        tone('triangle', 1500 + 900 * p, 0, t, 0.025, 0.035, out, 0.001);
      },
      reach: function (t, o, out) {                         // "within reach": strings swell up and a timpani stroke
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
        lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(3500, t + 0.55);
        var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
        lp.connect(g); g.connect(out);
        [57, 64, 69].forEach(function (m) { [-8, 8].forEach(function (c) { var os = ctx.createOscillator(); os.type = 'sawtooth'; os.frequency.value = mtof(m); os.detune.value = c; os.connect(lp); os.start(t); os.stop(t + 0.8); }); });
        tone('sine', 82, 55, t + 0.5, 0.5, 0.35, out);
        noise(t + 0.5, 0.2, 'lowpass', 600, 200, 0.7, 0.1, out);
      },
      heartbeat: function (t, o, out) { heartBeat(t, out, o.gain || 1); },
      slowmo: function (t, o, out) {                        // time bends: a falling whoosh and the music sinks under water, then back
        if (o.up) { noise(t, 0.3, 'bandpass', 500, 2600, 1.2, 0.14, out, 0.04); tone('sine', 140, 320, t, 0.25, 0.06, out, 0.02); return; }
        var d = clamp(o.dur || 0.25, 0.1, 1.2);
        noise(t, d + 0.2, 'bandpass', 2400, 300, 1.2, 0.2, out, 0.02);
        tone('sine', 300, 90, t, d + 0.15, 0.12, out, 0.02);
        noise(t + d, 0.25, 'bandpass', 400, 2600, 1.2, 0.12, out, 0.05);
      },
      // ---------------- the descent: snow, air, ice, wind, the white wall
      kick: function (t, o, out) {                          // the sled leaves a snow ramp: a soft crunch and a rising rush
        noise(t, 0.12, 'lowpass', 1400, 400, 0.7, 0.22, out, 0.005);
        noise(t + 0.03, 0.45, 'bandpass', 600, 2400, 0.8, 0.16, out, 0.05);
        tone('sine', 160, 320, t, 0.3, 0.06, out, 0.02);
      },
      trick: function (t, o, out) {                         // a spin or a flip: a quick whirl of air
        var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, dest = out, dir = o.dir || 1;
        if (p) { p.pan.setValueAtTime(-dir * 0.5, t); p.pan.linearRampToValueAtTime(dir * 0.5, t + 0.35); p.connect(out); dest = p; }
        noise(t, 0.36, 'bandpass', 700, 2800, 1.3, 0.22, dest, 0.03);
        noise(t + 0.12, 0.24, 'bandpass', 2800, 900, 1.3, 0.12, dest, 0.03);
        pluck(t + 0.02, o.flip ? 69 : 66, 0.08, out, 0);
      },
      cleanLand: function (t, o, out) {                     // a clean landing: a firm thump and a rising peal, one bell per trick
        var n = clamp(o.n || 1, 1, 4);
        tone('sine', 120, 45, t, 0.16, 0.3, out);
        noise(t, 0.08, 'lowpass', 1200, 250, 0.7, 0.18, out);
        for (var i = 0; i < n + 1; i++) bell(t + 0.04 + i * 0.06, mtof(81 + [0, 5, 9, 12, 17][i]), 0.6, 0.07, out);
        var w = ctx.createGain(); w.gain.value = 0.45; w.connect(verb); bell(t + 0.1, mtof(93), 0.9, 0.05, w);
      },
      gust: function (t, o, out) {                          // wind off the chasm: a long howl that sweeps across
        var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, dest = out, dir = o.dir || 1;
        if (p) { p.pan.setValueAtTime(-dir * 0.8, t); p.pan.linearRampToValueAtTime(dir * 0.8, t + 1.4); p.connect(out); dest = p; }
        noise(t, 1.5, 'bandpass', 380, 1300, 3.5, 0.26, dest, 0.5, 'lin');
        noise(t + 0.2, 1.2, 'bandpass', 900, 500, 5, 0.1, dest, 0.4, 'lin');
      },
      icicle: function (t, o, out) {                        // ice cracks high above, then a glassy shatter
        noise(t, 0.04, 'highpass', 5000, 0, 0.7, 0.12, out);
        tone('sine', 2600, 1900, t, 0.2, 0.03, out, 0.002);
        for (var i = 0; i < 5; i++) bell(t + 0.32 + i * 0.025 + Math.random() * 0.02, 2200 + Math.random() * 2200, 0.25, 0.025, out);
        noise(t + 0.3, 0.2, 'highpass', 4000, 7000, 0.7, 0.08, out, 0.005);
      },
      avalanche: function (t, o, out) {                     // the mountain wakes: a deep roar that swells (cancelable)
        var d = clamp(o.dur || 3, 0.5, 8);
        tone('sine', 48, 36, t, d, 0.45, out, 0.6);
        var n = noise(t, d, 'lowpass', 220, 520, 0.8, 0.5, out, 0.8, 'lin');
        noise(t + 0.3, d - 0.3, 'bandpass', 900, 400, 0.6, 0.12, out, 0.8, 'lin');
        return n ? { stop: function () {} } : null;
      },
      // ---------------- (15-12) the whiteout and the duel
      glimpse: function (t, o, out) {                       // the clouds part: the wind drops, a high glassy shimmer of stars
        noise(t, 0.6, 'bandpass', 1400, 4200, 0.8, 0.08, out, 0.15, 'lin');
        var w = ctx.createGain(); w.gain.value = 0.5; w.connect(verb);
        [86, 93, 98].forEach(function (m, i) { bell(t + 0.05 + i * 0.09, mtof(m), 1.1, 0.045, w); });
      },
      forkRight: function (t, o, out) {                     // the true way: a clean rising pair
        bell(t, mtof(86), 0.5, 0.08, out);
        bell(t + 0.08, mtof(91), 0.7, 0.08, out);
        noise(t, 0.2, 'highpass', 3000, 6000, 0.7, 0.06, out, 0.01);
      },
      forkWrong: function (t, o, out) {                     // the long way: runners grind on rough snow, a low falling note
        noise(t, 0.45, 'lowpass', 900, 300, 0.9, 0.22, out, 0.01);
        tone('triangle', 196, 147, t, 0.35, 0.12, out);
      },
      duelStart: function (t, o, out) {                     // he drops back beside her: a whip of air and a low horn
        noise(t, 0.35, 'bandpass', 600, 2400, 1.2, 0.18, out, 0.05);
        tone('sawtooth', 110, 98, t + 0.05, 0.5, 0.06, out, 0.05);
      },
      shoveTell: function (t, o, out) {                     // he leans in: snow sprays off his runners on his side
        var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, dest = out, dir = o.dir || 1;
        if (p) { p.pan.setValueAtTime(-dir * 0.7, t); p.connect(out); dest = p; }
        noise(t, o.soft ? 0.1 : 0.22, 'bandpass', 2600, 1200, 1.6, o.soft ? 0.08 : 0.2, dest, 0.01);
        if (!o.soft) tone('square', 330, 300, t + 0.02, 0.09, 0.05, dest);
      },
      shove: function (t, o, out) {                         // the lunge: a hard swish across
        var p = ctx.createStereoPanner ? ctx.createStereoPanner() : null, dest = out, dir = o.dir || 1;
        if (p) { p.pan.setValueAtTime(-dir * 0.7, t); p.pan.linearRampToValueAtTime(dir * 0.4, t + 0.2); p.connect(out); dest = p; }
        noise(t, 0.2, 'bandpass', 1800, 700, 1.2, 0.22, dest, 0.01);
      },
      shoveHit: function (t, o, out) {                      // the shove lands: wood on wood, a grunt of snow
        tone('sine', 140, 60, t, 0.18, 0.35, out);
        noise(t, 0.12, 'bandpass', 700, 300, 1.5, 0.3, out, 0.002);
      },
      bump: function (t, o, out) {                          // her bump: a solid knock, and a bell rattles on his sled
        var n = clamp(o.n || 1, 1, 3);
        tone('sine', 170, 70, t, 0.14, 0.32, out);
        noise(t, 0.07, 'bandpass', 1100, 500, 1.4, 0.26, out, 0.002);
        for (var i = 0; i < n + 1; i++) bell(t + 0.05 + i * 0.05, mtof(88 + i * 2), 0.35, 0.05, out);
      },
      bellFly: function (t, o, out) {                       // the silver bell flies free, ringing as it turns
        var w = ctx.createGain(); w.gain.value = 0.6; w.connect(verb);
        for (var i = 0; i < 4; i++) bell(t + i * 0.12, mtof(93 + (i % 2) * 5), 0.9, 0.07, i % 2 ? w : out);
      },
      uiTap: function (t, o, out) {
        tone('sine', 1750, 1300, t, 0.035, 0.07, out, 0.001);
        noise(t, 0.015, 'highpass', 4200, 0, 0.7, 0.04, out);
      }
    };
    var SAMPLE_GAIN = { step: 0.7, uiTap: 0.6, scoreTick: 0.5 };
    // music ducking on the big moments (dB-ish amount, seconds)
    var DUCK = { crash: [0.45, 0.7], 'catch': [0.4, 1.4], winFanfare: [0.35, 2.8], spark: [0.55, 1.0], newBest: [0.45, 1.4],
      feat: [0.65, 0.9], lineComplete: [0.7, 0.6], legClear: [0.55, 0.9], reach: [0.7, 0.7], go: [0.6, 0.6] };
    function duck(amount, dur, t) {
      if (!musicDuck) return;
      var g = musicDuck.gain;
      try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(amount, t + 0.04); g.setValueAtTime(amount, t + dur * 0.6); g.linearRampToValueAtTime(1, t + dur); } catch (e) {}
    }
    function coinSemi(i) {
      i = Math.max(0, i | 0);
      if (i <= 8) return PENTA[i];
      return (i % 2) ? PENTA[8] : PENTA[7];       // a long run keeps ringing at the top, alternating two notes
    }
    function coinIndex(o) {
      if (o.index != null) return o.index;
      var tt = ctx.currentTime;
      if ((o.run != null && o.run !== coinRun) || tt - coinLast > 0.75) coinCombo = 0;
      coinRun = o.run != null ? o.run : coinRun;
      coinLast = tt;
      return coinCombo++;
    }
    function heartBeat(t, out, gain) {
      if (samples.heartbeat) { var s = ctx.createBufferSource(); s.buffer = samples.heartbeat; var g = ctx.createGain(); g.gain.value = gain; s.connect(g); g.connect(out); s.start(t); return; }
      tone('sine', 62, 40, t, 0.14, 0.42 * gain, out, 0.006);           // lub
      tone('sine', 55, 38, t + 0.2, 0.12, 0.3 * gain, out, 0.006);      // dub
      noise(t, 0.05, 'lowpass', 180, 0, 0.7, 0.12 * gain, out);
    }
    // thin dense bursts: the n-th copy of one sound inside a short window gets quieter, past a cap it is dropped
    var THIN = { coin: [0.22, 4, 9], step: [0.08, 2, 3], scoreTick: [0.05, 1, 2], laneWhoosh: [0.1, 1, 2], star: [0.1, 2, 3] };
    function thin(name, t) {
      var rule = THIN[name];
      if (!rule) return 1;
      var list = recent[name] || (recent[name] = []);
      while (list.length && list[0] < t - rule[0]) list.shift();
      list.push(t);
      var n = list.length;
      if (n > rule[2]) return 0;
      return n > rule[1] ? 1 / Math.sqrt(n - rule[1] + 1) : 1;
    }

    // long sounds that the game may need to silence (a barrel removed, a slow-motion end while paused) get their own gain
    var CANCEL = { avalanche: 1, gust: 1, barrelRoll: 1, slowmo: 1, scoutTaunt: 1, spark: 1, catch: 1, winFanfare: 1, newBest: 1 };
    var live = {};                 // name → [{ g, end }]
    function barrelDur(o) { return clamp(o.dur != null ? +o.dur || 1.5 : 1.5, 0.4, 8); }
    function voiceOut(name, t, end, dest) {
      var g = ctx.createGain(); g.connect(dest);
      var L = live[name] || (live[name] = []), now0 = ctx.currentTime;
      for (var i = L.length - 1; i >= 0; i--) if (L[i].end < now0) L.splice(i, 1);
      L.push({ g: g, end: end });
      return g;
    }
    function cancel(name) {
      if (!ctx) return;
      var names = name ? [name] : Object.keys(live), c = ctx.currentTime;
      names.forEach(function (n) {
        (live[n] || []).forEach(function (v) {
          try { v.g.gain.cancelScheduledValues(c); v.g.gain.setValueAtTime(v.g.gain.value, c); v.g.gain.linearRampToValueAtTime(0, c + 0.04); } catch (e) {}
          setTimeout(function () { try { v.g.disconnect(); } catch (e) {} }, 120);
        });
        live[n] = [];
        if (n === 'slowmo' && musicLP) { try { musicLP.frequency.cancelScheduledValues(c); musicLP.frequency.setTargetAtTime(18000, c, 0.05); } catch (e) {} }
      });
    }
    var held = false;              // suspend() was called: nothing plays (and nothing wakes the context) until resume()

    function play(name, o) {
      o = o || {};
      if (!SFX[name]) return null;
      if (held) return null;
      if (muted()) { refreshMute(); return null; }
      var c = ensure();
      if (!c) return null;
      if (c.state === 'suspended' && !offline) { try { c.resume(); } catch (e) {} }
      refreshMute();
      var t = o.at != null ? o.at : now();
      var thinG = thin(name, t);
      if (thinG <= 0) return null;
      if (DUCK[name]) duck(DUCK[name][0], DUCK[name][1], t);
      if (name === 'strideUp' && (o.level || 0) >= 4) duck(0.65, 0.6, t);
      if (name === 'slowmo' && musicLP) {                   // the music sinks under water, with the synth or the sample alike
        var sd = clamp(o.dur || 0.25, 0.1, 1.2), f = musicLP.frequency;
        f.cancelScheduledValues(t);
        if (o.up) { f.setValueAtTime(Math.min(18000, Math.max(650, f.value)), t); f.exponentialRampToValueAtTime(18000, t + 0.3); }
        else { f.setValueAtTime(18000, t); f.exponentialRampToValueAtTime(650, t + 0.08); f.setValueAtTime(650, t + sd); f.exponentialRampToValueAtTime(18000, t + sd + 0.3); }
      }
      try {
        if (samples[name]) {
          var so = { pan: o.pan, gain: SAMPLE_GAIN[name] };
          if (name === 'coin') so.rate = Math.pow(2, (coinSemi(coinIndex(o)) + Math.random() * 0.24 - 0.12) / 12);
          if (name === 'star') so.rate = Math.pow(2, [0, 5, 9][clamp(o.n || 1, 1, 3) - 1] / 12);
          if (name === 'strideUp') so.rate = Math.pow(2, (clamp(o.level || 2, 2, 5) - 2) * 2 / 12);
          if (name === 'scoreTick') so.rate = 1 + 0.6 * clamp(o.p != null ? o.p : 0.5, 0, 1);
          if (thinG <= 0) return null;
          so.gain = (so.gain != null ? so.gain : 1) * thinG;
          if (name === 'step') so.rate = 0.92 + clamp(((o.speed || 10) - 8) / 7, 0, 1) * 0.16 + Math.random() * 0.05;
          if (name === 'slowmo' && o.up) so.rate = 1.25;
          if (CANCEL[name]) {
            var sEnd = t + (name === 'barrelRoll' ? barrelDur(o) + 0.45 : samples[name].duration / (so.rate || 1) + 0.05);
            so.dest = voiceOut(name, t, sEnd, sfxBus);
            if (name === 'barrelRoll') {               // loop the roll until it arrives, rising as it nears, then fade out
              var bd = barrelDur(o), vg = so.dest.gain;
              so.loop = true; so.until = sEnd + 0.05;
              vg.setValueAtTime(0.25, t); vg.exponentialRampToValueAtTime(1, t + Math.max(0.3, bd)); vg.linearRampToValueAtTime(0.0001, sEnd);
            }
          }
          return playSample(name, so, t);
        }
        if (name === 'coin') { o = Object.assign({}, o, { index: coinIndex(o), _g: thinG }); }
        var out = sfxBus;
        if (thinG < 1 && name !== 'coin') { out = ctx.createGain(); out.gain.value = thinG; out.connect(sfxBus); }
        if (CANCEL[name]) out = voiceOut(name, t, t + (name === 'barrelRoll' ? barrelDur(o) + 0.5 : 3.5), out);
        var h = SFX[name](t, o, out);
        return h || { stop: function () {} };
      } catch (e) {
        return null;
      }
    }

    // ------------------------------------------------------------------ the chase music (synth: D minor, Andalusian descent)
    // 4 bars × 16 sixteenths; layers enter with intensity: tabor + bowed bass (always), lute (≥0.3), spiccato strings (≥0.55),
    // jingles and drum fills (≥0.8). Tempo 140 → 160 bpm with intensity.
    var CHORDS = [[50, 53, 57], [48, 52, 55], [46, 50, 53], [45, 49, 52]];   // Dm, C, Bb, A
    var MEL = [
      [74, 69, 65, 69, 74, 76, 77, 76],
      [76, 72, 67, 72, 76, 77, 79, 77],
      [74, 70, 65, 70, 74, 76, 77, 74],
      [73, 69, 64, 69, 73, 74, 76, 73]
    ];
    var LUTE = [0, 1, 2, 1, 3, 2, 1, 2, 0, 1, 2, 3, 4, 3, 2, 1];
    var DRUM_LO = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
    var DRUM_HI = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
    var mus = { on: false, paused: false, step: 0, next: 0, intensity: 0.2, target: 0.2, src: null, srcGain: null, srcFilter: null, heart: false, heartNext: 0 };
    var timer = 0;

    function layer(lo, hi) { return clamp((mus.intensity - lo) / (hi - lo), 0, 1); }
    function scheduleStep(s, t) {
      var bar = Math.floor(s / 16) % 4, i = s % 16, ch = CHORDS[bar], out = musicBus;
      mus.intensity += (mus.target - mus.intensity) * 0.08;
      var I = mus.intensity;
      // tabor (frame drum)
      if (DRUM_LO[i]) { tone('sine', 120, 52, t, 0.16, 0.32 + 0.1 * I, out); noise(t, 0.05, 'lowpass', 500, 0, 0.7, 0.12, out); }
      if (DRUM_HI[i]) noise(t, 0.08, 'bandpass', 1900, 0, 1.4, 0.16 + 0.06 * I, out);
      var fill = layer(0.8, 1);
      if (fill > 0 && bar === 3 && i >= 12) { tone('sine', 160 - (i - 12) * 15, 70, t, 0.08, 0.2 * fill, out); }
      if (fill > 0 && i % 2 === 0) noise(t, 0.04, 'highpass', 7000, 0, 0.7, (i % 4 === 2 ? 0.07 : 0.035) * fill, out);
      // bowed bass ostinato on eighths
      if (i % 2 === 0) {
        var bm = ch[0] - 12 + (i === 6 || i === 14 ? 7 : 0);
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320 + 300 * I; lp.Q.value = 1.5;
        var bg = envGain(t, 0.012, 0.11, 0.17, out); lp.connect(bg);
        var bo = ctx.createOscillator(); bo.type = 'sawtooth'; bo.frequency.value = mtof(bm); bo.connect(lp); bo.start(t); bo.stop(t + 0.22);
      }
      // heartbeat layer (the scout within reach): lub-dub on each half bar
      if (mus.heart && (i === 0 || i === 8)) heartBeat(t, sfxBus, 0.8);
      // drone on the bar line (a hurdy-gurdy fifth)
      if (i === 0) {
        var dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 700;
        var dg = ctx.createGain(); var bl = 16 * stepDur();
        dg.gain.setValueAtTime(0.0001, t); dg.gain.linearRampToValueAtTime(0.03, t + 0.1); dg.gain.setValueAtTime(0.03, t + bl - 0.1); dg.gain.linearRampToValueAtTime(0.0001, t + bl + 0.05);
        dl.connect(dg); dg.connect(out);
        [ch[0] - 12, ch[0] - 5].forEach(function (m) { var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = Math.random() * 8 - 4; o.connect(dl); o.start(t); o.stop(t + bl + 0.1); });
      }
      // lute arpeggio
      var lu = layer(0.25, 0.45);
      if (lu > 0) {
        var tones5 = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24, ch[1] + 24];
        var m = tones5[LUTE[i]] + (I > 0.85 && i % 4 === 3 ? 12 : 0);
        pluck(t, m, (i % 4 === 0 ? 0.2 : 0.13) * lu, out, i % 2 ? 0.25 : -0.25);
      }
      // spiccato strings (the tune), eighths
      var stg = layer(0.5, 0.7);
      if (stg > 0 && i % 2 === 0) {
        var note = MEL[bar][i / 2];
        var sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 2600 + 1500 * I; sf.Q.value = 0.8;
        var sg = envGain(t, 0.006, 0.055 * stg, 0.13, out); sf.connect(sg);
        [-9, 9].forEach(function (cts) { var so = ctx.createOscillator(); so.type = 'sawtooth'; so.frequency.value = mtof(note); so.detune.value = cts; so.connect(sf); so.start(t); so.stop(t + 0.17); });
      }
    }
    function stepDur() { return 60 / (140 + 20 * mus.intensity) / 4; }
    function scheduleUntil(tEnd) {
      while (mus.next < tEnd) {
        scheduleStep(mus.step, mus.next);
        mus.next += stepDur();
        mus.step = (mus.step + 1) % 64;
      }
    }
    function tick() {
      if (!ctx) return;
      refreshMute();
      var ahead = ctx.currentTime + 0.16;
      if (mus.on && !mus.paused && !mus.src && !muted()) {
        if (mus.next < ctx.currentTime) mus.next = ctx.currentTime + 0.02;
        scheduleUntil(ahead);
      }
      if (mus.heart && !muted() && !mus.paused && (mus.src || !mus.on)) {
        if (mus.heartNext < ctx.currentTime) mus.heartNext = ctx.currentTime + 0.02;
        while (mus.heartNext < ahead) { heartBeat(mus.heartNext, sfxBus, 0.8); mus.heartNext += 0.8; }
      }
      if (mus.src) {
        mus.intensity += (mus.target - mus.intensity) * 0.05;
        try { mus.srcFilter.frequency.setTargetAtTime(900 + 9000 * mus.intensity, ctx.currentTime, 0.2); } catch (e) {}
      }
      if (foot.rate > 0 && !muted()) {
        if (foot.next < ctx.currentTime) foot.next = ctx.currentTime + 0.01;
        while (foot.next < ahead) { play('step', { speed: foot.speed, at: foot.next }); foot.next += 1 / foot.rate; }
      }
      if (!mus.on && !(foot.rate > 0) && !mus.heart) stopTimer();
    }
    function startTimer() { if (!timer && !offline) timer = setInterval(tick, 25); }
    function stopTimer() { if (timer) { clearInterval(timer); timer = 0; } }

    function setLoopPts(s, name) {
      var lp = loopPts[name];
      if (lp && lp.end > lp.start && lp.end <= s.buffer.duration + 0.001) { s.loopStart = lp.start; s.loopEnd = lp.end; }
    }
    function startSampleMusic() {
      var s = ctx.createBufferSource();
      s.buffer = samples.music_loop; s.loop = true; setLoopPts(s, 'music_loop');
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + 9000 * mus.intensity;
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.linearRampToValueAtTime(1.3, ctx.currentTime + 0.4);
      s.connect(f); f.connect(g); g.connect(musicBus); s.start(ctx.currentTime, s.loopStart || 0);
      mus.src = s; mus.srcGain = g; mus.srcFilter = f;
    }
    function stopSampleMusic() {
      if (!mus.src) return;
      var s = mus.src, g = mus.srcGain;
      mus.src = null;
      try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12); s.stop(ctx.currentTime + 0.6); } catch (e) {}
    }
    function restartMusic() { stopSampleMusic(); if (samples.music_loop) startSampleMusic(); }

    function music(cmd, v) {
      if (typeof cmd === 'number') { v = cmd; cmd = 'intensity'; }
      if (cmd === 'intensity') { mus.target = clamp(+v || 0, 0, 1); return; }
      if (cmd === 'heartbeat') { mus.heart = !!v; if (mus.heart && ensure()) startTimer(); return; }
      var c = ensure();
      if (!c) {                               // no engine yet (no gesture): remember it, ensure() starts it on the first tap
        if (cmd === 'start') { if (v != null) { mus.target = clamp(+v, 0, 1); mus.intensity = mus.target; } mus.on = true; mus.paused = false; mus.step = 0; }
        else if (cmd === 'stop') { mus.on = false; mus.heart = false; }
        else if (cmd === 'pause') mus.paused = true;
        else if (cmd === 'resume') mus.paused = false;
        return;
      }
      if (cmd === 'start') {
        if (v != null) { mus.target = clamp(+v, 0, 1); mus.intensity = mus.target; }
        mus.on = true; mus.paused = false; mus.step = 0; mus.next = c.currentTime + 0.06;
        musicBus.gain.cancelScheduledValues(c.currentTime); musicBus.gain.setValueAtTime(0.42, c.currentTime);
        if (samples.music_loop) restartMusic();
        startTimer();
      } else if (cmd === 'stop') {
        mus.on = false; mus.heart = false;
        stopSampleMusic();
        // let what is already scheduled ring out quickly
        try { musicBus.gain.cancelScheduledValues(c.currentTime); musicBus.gain.setValueAtTime(musicBus.gain.value, c.currentTime); musicBus.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.25); musicBus.gain.setValueAtTime(0.42, c.currentTime + 0.4); } catch (e) {}
      } else if (cmd === 'pause') {
        mus.paused = true;
        if (mus.src) try { mus.srcGain.gain.setTargetAtTime(0.0001, c.currentTime, 0.08); } catch (e) {}
      } else if (cmd === 'resume') {
        mus.paused = false; mus.next = c.currentTime + 0.05;
        if (mus.src) try { mus.srcGain.gain.setTargetAtTime(1.3, c.currentTime, 0.1); } catch (e) {}
        startTimer();
      }
    }

    // ------------------------------------------------------------------ wind (rises with speed) and auto footsteps
    var wnd = { nodes: null, speed: 0 };
    function buildWind() {
      var s = ctx.createBufferSource();
      s.loop = true;
      var nodes = { src: s, sample: !!samples.wind_loop };
      if (samples.wind_loop) {
        s.buffer = samples.wind_loop; setLoopPts(s, 'wind_loop');
        nodes.out = ctx.createGain(); s.connect(nodes.out);
      } else {
        s.buffer = noiseBuf;
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.6; bp.frequency.value = 500;
        var wh = ctx.createBiquadFilter(); wh.type = 'bandpass'; wh.Q.value = 9; wh.frequency.value = 1300;
        var whg = ctx.createGain(); whg.gain.value = 0;
        nodes.out = ctx.createGain();
        s.connect(bp); bp.connect(nodes.out); s.connect(wh); wh.connect(whg); whg.connect(nodes.out);
        var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.23; lg.gain.value = 180; lfo.connect(lg); lg.connect(wh.frequency); lfo.start();
        nodes.bp = bp; nodes.wh = wh; nodes.whg = whg; nodes.lfo = lfo;
      }
      nodes.out.connect(windBus);
      s.start(ctx.currentTime, s.loopStart || 0);
      wnd.nodes = nodes;
    }
    function rebuildWind() {
      if (!wnd.nodes) return;
      try { wnd.nodes.src.stop(); if (wnd.nodes.lfo) wnd.nodes.lfo.stop(); wnd.nodes.out.disconnect(); } catch (e) {}
      wnd.nodes = null;
      buildWind();
      wind(wnd.speed);
    }
    function wind(speed) {
      speed = Math.max(0, +speed || 0);
      wnd.speed = speed;
      var c = ensure();
      if (!c) return;
      refreshMute();
      if (!wnd.nodes) { if (speed <= 0) return; buildWind(); }
      var k = clamp((speed - 6) / 9, 0, 1), t = c.currentTime;
      windBus.gain.setTargetAtTime(speed <= 0 ? 0 : 0.035 + 0.1 * k, t, 0.25);
      var n = wnd.nodes;
      if (n.bp) {
        n.bp.frequency.setTargetAtTime(380 + 90 * speed, t, 0.3);
        n.whg.gain.setTargetAtTime(0.25 * k * k, t, 0.4);
        n.wh.frequency.setTargetAtTime(900 + 70 * speed, t, 0.4);
      } else if (n.src.playbackRate) {
        n.src.playbackRate.setTargetAtTime(0.85 + 0.3 * k, t, 0.3);
      }
    }
    var foot = { rate: 0, speed: 0, next: 0 };
    function footstep(speed) {
      speed = Math.max(0, +speed || 0);
      foot.speed = speed;
      foot.rate = speed > 0.5 ? 2.4 + speed * 0.17 : 0;
      if (foot.rate > 0 && ensure()) startTimer();
    }

    function stopWind() {
      if (!wnd.nodes) return;
      try { wnd.nodes.src.stop(); if (wnd.nodes.lfo) wnd.nodes.lfo.stop(); wnd.nodes.out.disconnect(); } catch (e) {}
      wnd.nodes = null;
    }
    // suspend(): for pause and close. Every voice and loop stops (wind, footsteps, the barrel, a slow-motion end), the
    // music holds, the clock stops, and nothing plays until resume(). resume() brings back the music and the wind.
    function suspend() {
      held = true;
      stopTimer();
      cancel();
      foot.rate = 0;
      stopWind();
      if (ctx && ctx.suspend && !offline) try { ctx.suspend(); } catch (e) {}
    }
    function resume() {
      held = false;
      if (ctx && ctx.resume && !offline) try { ctx.resume(); } catch (e) {}
      if (ctx && wnd.speed > 0) wind(wnd.speed);
      if (ctx && (mus.on || mus.heart)) { mus.next = ctx.currentTime + 0.05; startTimer(); }
    }
    // destroy(): everything stops for good and the audio context is closed (released); a later play() does nothing.
    function destroy() {
      held = true;
      destroyed = true;
      stopTimer();
      detachUnlock();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
      try { cancel(); } catch (e) {}
      mus.on = false; mus.heart = false; foot.rate = 0; stopSampleMusic();
      stopWind(); wnd.speed = 0;
      if (ctx && !opts.context && ctx.close) try { ctx.close(); } catch (e) {}
      ctx = null;
    }

    return {
      play: play, cancel: cancel, music: music, wind: wind, footstep: footstep, unlock: unlock, suspend: suspend, resume: resume,
      refreshMute: refreshMute, destroy: destroy, names: NAMES.slice(),
      ctx: function () { return ctx; },
      musicOn: function () { return !!(mus.on && !mus.paused && timer); },
      // for the offline test page: build the graph now and schedule the synth music up to time t
      _debug: { ensure: ensure, scheduleMusicUntil: function (t, intensity) { ensure(); mus.on = true; mus.intensity = mus.target = intensity != null ? intensity : 1; mus.next = mus.next || 0.05; scheduleUntil(t); }, samples: samples }
    };
  }

  window.FDAudio = { create: create, NAMES: NAMES, LOOPS: LOOPS };
})();
