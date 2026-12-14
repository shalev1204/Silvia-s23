    (function () {
      'use strict';

      // A game window covers the whole hub. While one is open, everything painted behind it (the 3D map, the star canvas
      // and the hub's CSS animations) stands still, so the game keeps the whole GPU and holds a steady frame rate.
      (function watchGameWindows() {
        // (an older browser without :has() falls back to the three 3D game windows by id: nothing here may ever stop the Hub from loading)
        const find = () => {
          try { return [...document.querySelectorAll('.chasm-modal-backdrop:has(.chasm3d-window), .monolith-modal-backdrop, .clepsydra-modal-backdrop')]; }
          catch (e) { return ['modal-whispering-chasm', 'modal-salt-playa', 'modal-desert-lexicon', 'modal-oasis-visions'].map((id) => document.getElementById(id)).filter(Boolean); }
        };
        const sync = () => {
          const open = find().some((m) => m.style.display && m.style.display !== 'none');
          window.__eclipseGameOpen = open;
          document.documentElement.classList.toggle('game-open', open);
        };
        const start = () => {
          try {
            const mo = new MutationObserver(sync);
            find().forEach((m) => mo.observe(m, { attributes: true, attributeFilter: ['style'] }));
            sync();
          } catch (e) {}
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
      })();

      // 1. Tactile Audio Synthesizer (Web Audio API)
      class TactileSound {
        constructor() {
          this.ctx = null;
        }

        init() {
          if (!this.ctx) {
            // a browser lets sound start only after the first touch or key: before it, no context (and no console warning)
            const ua = navigator.userActivation;
            if (ua && !ua.hasBeenActive) throw new Error('no gesture yet');
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
          }
          if (this.ctx.state === 'suspended') this.ctx.resume();
        }

        // Sounds can be switched off inside The Cliffside Workshop
        _muted() {
          return window.hubChatMuted === true && document.body.getAttribute('data-active-view') === 'view-field-wire';
        }

        // Current atmosphere of the Field Wire modulates telegraph resonance
        _wireMood() {
          const win = document.querySelector('.messenger-app-window');
          return (win && win.dataset && win.dataset.mood) || 'dawn';
        }

        // One soft, dry tick as each of Hermes's messages opens (the beats of the Field Wire): quiet enough to be heard for an hour
        playSoftTick() {
          window.__wireTicks = (window.__wireTicks || 0) + 1;
          if (this._muted()) return;
          try {
            this.init();
            const mood = this._wireMood();
            const curve = mood === 'night' ? [1280, 640]
              : mood === 'fire' ? [880, 440]
              : mood === 'lamp' ? [980, 510]
              : mood === 'dusk' ? [1020, 520]
              : mood === 'noon' ? [1160, 590]
              : [1100, 560];
            const now = this.ctx.currentTime, osc = this.ctx.createOscillator(), gain = this.ctx.createGain(), lp = this.ctx.createBiquadFilter();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(curve[0], now);
            osc.frequency.exponentialRampToValueAtTime(curve[1], now + 0.08);
            lp.type = 'lowpass'; lp.frequency.value = mood === 'fire' ? 1850 : 2400;
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.085, now + 0.004);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
            osc.connect(lp); lp.connect(gain); gain.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.09);
          } catch (e) {}
        }

        // The key of a telegraph writing: a tiny dry click, a little different each time, for the letters as Hermes types
        playTypeKey() {
          window.__wireKeys = (window.__wireKeys || 0) + 1;
          if (this._muted()) return;
          try {
            this.init();
            const mood = this._wireMood();
            const baseHz = mood === 'night' ? 2000 : mood === 'fire' ? 1450 : mood === 'lamp' ? 1850 : mood === 'dusk' ? 1650 : 1700;
            const now = this.ctx.currentTime, len = 0.022, buf = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * len), this.ctx.sampleRate), d = buf.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
            const src = this.ctx.createBufferSource(), bp = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
            src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = baseHz + Math.random() * 1400; bp.Q.value = mood === 'night' ? 1.7 : 1.4;
            gain.gain.value = 0.16 + Math.random() * 0.05;
            src.connect(bp); bp.connect(gain); gain.connect(this.ctx.destination);
            src.start(now);
          } catch (e) {}
        }

        // Short telegraph burst (dit dit dah) when a new dispatch from Hermes starts to arrive
        playTelegraphArrival() {
          if (this._muted()) return;
          try {
            this.init();
            const start = this.ctx.currentTime;
            [[0, 0.06], [0.1, 0.06], [0.2, 0.17]].forEach(([offset, length]) => {
              const osc = this.ctx.createOscillator();
              const gain = this.ctx.createGain();
              osc.type = 'square';
              osc.frequency.setValueAtTime(640, start + offset);
              gain.gain.setValueAtTime(0.0001, start + offset);
              gain.gain.exponentialRampToValueAtTime(0.045, start + offset + 0.008);
              gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + length);
              osc.connect(gain);
              gain.connect(this.ctx.destination);
              osc.start(start + offset);
              osc.stop(start + offset + length + 0.02);
            });
          } catch(e) {}
        }

        playMechanicalClick() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.exponentialRampToValueAtTime(180, now + 0.035);

            gain.gain.setValueAtTime(0.14, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 0.04);
          } catch(e) {}
        }

        playStoneLift() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const filter = this.ctx.createBiquadFilter();

            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(280, now);
            filter.frequency.exponentialRampToValueAtTime(140, now + 0.08);
            filter.Q.setValueAtTime(1.5, now);

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(95, now);
            osc.frequency.linearRampToValueAtTime(160, now + 0.03);
            osc.frequency.exponentialRampToValueAtTime(70, now + 0.08);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.2, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 0.09);
          } catch(e) {}
        }

        playStoneThud(size = 2) {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            const sNum = Number(size) || 2;
            const baseFreq = sNum === 4 ? 65 : sNum === 3 ? 85 : sNum === 2 ? 115 : 150;
            
            // Deep low-frequency rock body thud
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(baseFreq * 1.6, now);
            osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.6, now + 0.12);

            gain.gain.setValueAtTime(0.28, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 0.14);

            // Snappy stone-contact click
            const clickOsc = this.ctx.createOscillator();
            const clickGain = this.ctx.createGain();
            clickOsc.type = 'sine';
            clickOsc.frequency.setValueAtTime(360, now);
            clickOsc.frequency.exponentialRampToValueAtTime(110, now + 0.03);
            clickGain.gain.setValueAtTime(0.09, now);
            clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
            clickOsc.connect(clickGain);
            clickGain.connect(this.ctx.destination);
            clickOsc.start(now);
            clickOsc.stop(now + 0.04);
          } catch(e) {}
        }

        playChimeHover() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.08);

            gain.gain.setValueAtTime(0.03, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start(now);
            osc.stop(now + 0.13);
          } catch(e) {}
        }

        playCelestialChime() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            const freqs = [293.66, 369.99, 440.00, 587.33, 739.99, 880.00];
            freqs.forEach((freq, idx) => {
              const osc = this.ctx.createOscillator();
              const gain = this.ctx.createGain();
              const noteTime = now + (idx * 0.08);

              osc.type = 'sine';
              osc.frequency.setValueAtTime(freq, noteTime);

              gain.gain.setValueAtTime(0, noteTime);
              gain.gain.linearRampToValueAtTime(0.08, noteTime + 0.04);
              gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 2.2);

              osc.connect(gain);
              gain.connect(this.ctx.destination);

              osc.start(noteTime);
              osc.stop(noteTime + 2.25);
            });
          } catch(e) {}
        }

        playLedgerSnap() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(520, now);
            osc.frequency.exponentialRampToValueAtTime(780, now + 0.045);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.07);
          } catch(e) {}
        }

        playLedgerBalanced() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            [587.33, 880.00].forEach((freq, idx) => {
              const osc = this.ctx.createOscillator();
              const gain = this.ctx.createGain();
              const t = now + idx * 0.065;
              osc.type = 'sine';
              osc.frequency.setValueAtTime(freq, t);
              gain.gain.setValueAtTime(0.0001, t);
              gain.gain.linearRampToValueAtTime(0.08, t + 0.015);
              gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
              osc.connect(gain);
              gain.connect(this.ctx.destination);
              osc.start(t);
              osc.stop(t + 0.45);
            });
          } catch(e) {}
        }

        playLedgerWarn() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            [210, 155].forEach((freq, idx) => {
              const osc = this.ctx.createOscillator();
              const gain = this.ctx.createGain();
              const t = now + idx * 0.07;
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(freq, t);
              gain.gain.setValueAtTime(0.08, t);
              gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
              osc.connect(gain);
              gain.connect(this.ctx.destination);
              osc.start(t);
              osc.stop(t + 0.1);
            });
          } catch(e) {}
        }

        _noiseBurst(duration, filterType, freqStart, freqEnd, q, vol, delay = 0) {
          this.init();
          const now = this.ctx.currentTime + delay;
          const len = Math.max(1, Math.ceil(this.ctx.sampleRate * duration));
          const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          const flt = this.ctx.createBiquadFilter();
          flt.type = filterType;
          flt.frequency.setValueAtTime(freqStart, now);
          if (freqEnd !== freqStart) flt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
          flt.Q.value = q;
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(vol, now + Math.min(0.015, duration * 0.2));
          gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
          src.connect(flt); flt.connect(gain); gain.connect(this.ctx.destination);
          src.start(now);
        }

        playSatchelOpen() {
          if (this._muted()) return;
          try {
            this._noiseBurst(0.14, 'bandpass', 420, 980, 1.4, 0.14, 0);
            this.init();
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(620, now + 0.04);
            osc.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
            g.gain.setValueAtTime(0.0001, now + 0.04);
            g.gain.linearRampToValueAtTime(0.07, now + 0.055);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now + 0.04); osc.stop(now + 0.16);
          } catch (e) {}
        }

        playSatchelClose() {
          if (this._muted()) return;
          try {
            this._noiseBurst(0.11, 'bandpass', 820, 280, 1.6, 0.13, 0);
            this.init();
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(220, now + 0.03);
            osc.frequency.exponentialRampToValueAtTime(95, now + 0.13);
            g.gain.setValueAtTime(0.11, now + 0.03);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now + 0.03); osc.stop(now + 0.15);
          } catch (e) {}
        }

        playZoomLoupe(opening) {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(opening ? 520 : 880, now);
            osc.frequency.exponentialRampToValueAtTime(opening ? 940 : 480, now + 0.09);
            g.gain.setValueAtTime(0.07, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.12);
          } catch (e) {}
        }

        playFlipRelic() {
          if (this._muted()) return;
          try {
            this._noiseBurst(0.13, 'bandpass', 550, 1400, 1.8, 0.11, 0);
          } catch (e) {}
        }

        playRelicFoley(relicId, isHalfOil = false) {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            if (/^seal_cairn_|^statue_seal$|^tuning_pebble$/.test(relicId)) {
              this._noiseBurst(0.09, 'bandpass', 380, 190, 2.1, 0.12, 0);
              const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(125, now);
              osc.frequency.exponentialRampToValueAtTime(68, now + 0.11);
              g.gain.setValueAtTime(0.16, now);
              g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
              osc.connect(g); g.connect(this.ctx.destination);
              osc.start(now); osc.stop(now + 0.13);
            } else if (/^surveyor_compass$|^falcon_weight$|^ibis_figure$|^servant_coin$|^servant_key$|^signal_mirror$|^spyglass_lens$|^flint_tinder$|^servant_spectacles$/.test(relicId)) {
              const partials = relicId === 'surveyor_compass' ? [980, 1520, 2340] : [760, 1180, 1890];
              partials.forEach((f, idx) => {
                const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
                osc.type = idx === 0 ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(f, now);
                g.gain.setValueAtTime(0.06 / (idx + 1), now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + (0.28 - idx * 0.06));
                osc.connect(g); g.connect(this.ctx.destination);
                osc.start(now); osc.stop(now + 0.3);
              });
              if (relicId === 'flint_tinder') this._noiseBurst(0.05, 'highpass', 2400, 3200, 1.2, 0.09, 0.01);
            } else if (relicId === 'water_skins' || relicId === 'lamp_oil') {
              this._noiseBurst(0.12, 'lowpass', 720, 340, 1.1, 0.10, 0);
              const f1 = isHalfOil ? 230 : 320, f2 = isHalfOil ? 340 : 490;
              const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(f1, now + 0.02);
              osc.frequency.exponentialRampToValueAtTime(f2, now + 0.10);
              osc.frequency.exponentialRampToValueAtTime(f1 * 0.9, now + 0.17);
              g.gain.setValueAtTime(0.0001, now + 0.02);
              g.gain.linearRampToValueAtTime(0.08, now + 0.05);
              g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
              osc.connect(g); g.connect(this.ctx.destination);
              osc.start(now + 0.02); osc.stop(now + 0.19);
            } else if (/^mirror_fragment_/.test(relicId)) {
              [1567.98, 2093.00].forEach((f, idx) => {
                const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(f, now + idx * 0.035);
                g.gain.setValueAtTime(0.05, now + idx * 0.035);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
                osc.connect(g); g.connect(this.ctx.destination);
                osc.start(now + idx * 0.035); osc.stop(now + 0.48);
              });
            } else if (relicId === 'red_cord') {
              this._noiseBurst(0.08, 'bandpass', 950, 620, 1.5, 0.08, 0);
              const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(196, now);
              osc.frequency.exponentialRampToValueAtTime(145, now + 0.14);
              g.gain.setValueAtTime(0.075, now);
              g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
              osc.connect(g); g.connect(this.ctx.destination);
              osc.start(now); osc.stop(now + 0.16);
            } else if (relicId === 'order_wax_seal') {
              const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(340, now);
              osc.frequency.exponentialRampToValueAtTime(115, now + 0.05);
              g.gain.setValueAtTime(0.14, now);
              g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
              osc.connect(g); g.connect(this.ctx.destination);
              osc.start(now); osc.stop(now + 0.06);
            } else {
              // Feather, gilded star, paper artifacts
              this._noiseBurst(0.09, 'highpass', 1900, 1200, 1.1, 0.06, 0);
              const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(659.25, now + 0.02);
              g.gain.setValueAtTime(0.045, now + 0.02);
              g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
              osc.connect(g); g.connect(this.ctx.destination);
              osc.start(now + 0.02); osc.stop(now + 0.38);
            }
          } catch (e) {}
        }

        // Brass telegraph confirmation chirp when Silvia transmits a reply (✓✓)
        playSilviaDispatch() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            [[0, 760, 0.045], [0.065, 1020, 0.065]].forEach(([off, hz, dur]) => {
              const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(hz, now + off);
              g.gain.setValueAtTime(0.0001, now + off);
              g.gain.linearRampToValueAtTime(0.085, now + off + 0.006);
              g.gain.exponentialRampToValueAtTime(0.0001, now + off + dur);
              osc.connect(g); g.connect(this.ctx.destination);
              osc.start(now + off); osc.stop(now + off + dur + 0.02);
            });
          } catch (e) {}
        }

        // Analog carrier static crackle & hollow ash tone for the intercepted BC Ashes line
        playWireInterceptStatic() {
          if (this._muted()) return;
          try {
            this._noiseBurst(0.38, 'bandpass', 2600, 820, 2.2, 0.09, 0);
            this.init();
            const now = this.ctx.currentTime, osc = this.ctx.createOscillator(), g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(311.13, now + 0.06);
            osc.frequency.exponentialRampToValueAtTime(220, now + 0.48);
            g.gain.setValueAtTime(0.0001, now + 0.06);
            g.gain.linearRampToValueAtTime(0.06, now + 0.09);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now + 0.06); osc.stop(now + 0.54);
          } catch (e) {}
        }

        // Crisp brass vernier detents for Signal Telemetry & Chapter Index UI
        playTelemetryLock() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            [[0, 528], [0.035, 792]].forEach(([off, hz]) => {
              const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(hz, now + off);
              g.gain.setValueAtTime(0.055, now + off);
              g.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.045);
              osc.connect(g); g.connect(this.ctx.destination);
              osc.start(now + off); osc.stop(now + off + 0.055);
            });
          } catch (e) {}
        }

        // Gentle galvanic coil hum while Hermes is operating the telegraph coils
        playCoilHum(active) {
          try {
            if (this._coilTimer) { clearTimeout(this._coilTimer); this._coilTimer = null; }
            if (this._coilNodes) {
              const prev = this._coilNodes;
              this._coilNodes = null;
              if (this.ctx) {
                const t = this.ctx.currentTime;
                prev.g.gain.cancelScheduledValues(t);
                prev.g.gain.setValueAtTime(Math.max(0.0001, prev.g.gain.value), t);
                prev.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
                setTimeout(() => { prev.oscs.forEach((o) => { try { o.stop(); } catch (e) {} }); }, 120);
              }
            }
            if (!active || this._muted()) return;
            this.init();
            const now = this.ctx.currentTime;
            const o1 = this.ctx.createOscillator(), o2 = this.ctx.createOscillator();
            const lp = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
            o1.type = 'sine'; o1.frequency.value = 110;
            o2.type = 'triangle'; o2.frequency.value = 220;
            lp.type = 'lowpass'; lp.frequency.value = 340;
            g.gain.setValueAtTime(0.0001, now);
            g.gain.linearRampToValueAtTime(0.016, now + 0.08);
            o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.ctx.destination);
            o1.start(now); o2.start(now);
            this._coilNodes = { oscs: [o1, o2], g };
            this._coilTimer = setTimeout(() => this.playCoilHum(false), 2600);
          } catch (e) {}
        }

        // Parchment rustle when opening a journal sheet preview or full-page viewer
        playPaperRustle() {
          if (this._muted()) return;
          try {
            this._noiseBurst(0.11, 'bandpass', 1500, 4200, 1.0, 0.075, 0);
            this._noiseBurst(0.09, 'bandpass', 2200, 5200, 1.1, 0.055, 0.05);
          } catch (e) {}
        }

        // Warm bronze bell chime when a live expedition march finishes on screen
        playMarchArrivalBell() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            [528, 792, 1056].forEach((hz, idx) => {
              const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(hz, now + idx * 0.05);
              g.gain.setValueAtTime(0.0001, now + idx * 0.05);
              g.gain.linearRampToValueAtTime(0.075 / (idx + 1), now + idx * 0.05 + 0.012);
              g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 1.05);
              osc.connect(g); g.connect(this.ctx.destination);
              osc.start(now + idx * 0.05); osc.stop(now + idx * 0.05 + 1.1);
            });
          } catch (e) {}
        }

        // Wax thud + warm bronze overtone when stamping a new chapter card
        playWaxSealStamp() {
          if (this._muted()) return;
          try {
            this.init();
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(135, now);
            osc.frequency.exponentialRampToValueAtTime(52, now + 0.09);
            g.gain.setValueAtTime(0.16, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.12);
            this._noiseBurst(0.07, 'bandpass', 720, 320, 1.5, 0.08, 0.01);
            [440, 659.25].forEach((hz, i) => {
              const b = this.ctx.createOscillator(), bg = this.ctx.createGain();
              b.type = 'sine'; b.frequency.setValueAtTime(hz, now + 0.05 + i * 0.04);
              bg.gain.setValueAtTime(0.04, now + 0.05 + i * 0.04);
              bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
              b.connect(bg); bg.connect(this.ctx.destination);
              b.start(now + 0.05 + i * 0.04); b.stop(now + 0.5);
            });
          } catch (e) {}
        }
      }

      const sfx = new TactileSound();
      window.sfx = sfx;
      try {
        localStorage.setItem('order_hub_unlocked', 'true');
        localStorage.setItem('order_hub_unlocked_v4', 'true');
      } catch (e) {}

      // Collapsible Hub Navigation Sidebar Controller
      const hubSidebar = document.querySelector('.hub-sidebar');
      const btnSidebarCollapse = document.getElementById('btn-sidebar-collapse');
      const btnSidebarOpen = document.getElementById('btn-sidebar-open');

      function setSidebarCollapsed(collapsed) {
        if (!hubSidebar) return;
        if (collapsed) {
          hubSidebar.classList.add('collapsed');
          try { localStorage.setItem('hub_sidebar_collapsed', 'true'); } catch (e) {}
        } else {
          hubSidebar.classList.remove('collapsed');
          try { localStorage.setItem('hub_sidebar_collapsed', 'false'); } catch (e) {}
        }
      }

      if (btnSidebarCollapse) {
        btnSidebarCollapse.addEventListener('click', () => {
          sfx.playMechanicalClick();
          setSidebarCollapsed(true);
        });
      }

      if (btnSidebarOpen) {
        btnSidebarOpen.addEventListener('click', () => {
          sfx.playMechanicalClick();
          setSidebarCollapsed(false);
        });
      }

      try {
        if (localStorage.getItem('hub_sidebar_collapsed') === 'true') {
          setSidebarCollapsed(true);
        }
      } catch (e) {}

      // 2. Navigation Menu Switching (Sidebar) & View Management
      const navButtons = document.querySelectorAll('.nav-menu-btn');
      const viewSections = document.querySelectorAll('.hub-view-section');

      // 2B. Transmission Logs Menu & On-Demand Single Relay Controller
      const txLogCards = document.querySelectorAll('.tx-log-card');
      const txLaunchBtns = document.querySelectorAll('.btn-launch-decoder');
      const txMenuView = document.getElementById('tx-logs-menu-view');
      const txSinglePlayerView = document.getElementById('tx-single-player-view');
      const txEmbeddedFrame = document.getElementById('transmissions-embedded-frame');
      const btnBackToTxLogs = document.getElementById('btn-back-to-tx-logs');
      const btnTxChronicleQuest = document.getElementById('btn-tx-chronicle-quest');
      const btnTxQuestIcon = document.getElementById('btn-tx-quest-icon');
      const btnTxQuestText = document.getElementById('btn-tx-quest-text');
      const txCurrentCarrierTag = document.getElementById('tx-current-carrier-tag');
      const txCurrentTitle = document.getElementById('tx-current-title');
      const txFrameWrap = document.getElementById('tx-frame-wrap');

      const txMetaInfo = [
        {
          carrier: 'RELAY 01 ACTIVE',
          title: '01 · The Stolen Astrolabe (Observatory Under Attack)',
          gameUrl: './constellation/celestial-flower-2/index.html',
          gameTitle: 'Inspect The Observatory Raid ➔',
          gameIcon: '⚔️'
        },
        {
          carrier: 'RELAY 02 ACTIVE',
          title: '02 · Voices in the Dunes (Southern Erg Outpost)',
          gameUrl: null
        },
        {
          carrier: 'RELAY 03 ACTIVE',
          title: '03 · Harmonic Relief (Sandstone Dunes Vector)',
          gameUrl: './constellation/celestial-matrix/index.html',
          gameTitle: 'Inspect The Celestial Matrix ➔',
          gameIcon: '🏛️'
        }
      ];

      function returnToTxLogsMenu() {
        if (txFrameWrap) {
          txFrameWrap.classList.remove('loaded');
          txFrameWrap.classList.add('loading');
        }
        // Unload iframe completely to release all video, audio, and canvas memory/GPU
        if (txEmbeddedFrame && txEmbeddedFrame.src && !txEmbeddedFrame.src.endsWith('about:blank')) {
          txEmbeddedFrame.src = 'about:blank';
        }
        if (btnTxChronicleQuest) {
          btnTxChronicleQuest.style.display = 'none';
        }
        if (txSinglePlayerView) txSinglePlayerView.style.display = 'none';
        if (txMenuView) txMenuView.style.display = 'flex';
      }

      function openSingleTransmission(idx) {
        if (sfx) sfx.playMechanicalClick();
        if (txMenuView) txMenuView.style.display = 'none';
        if (txSinglePlayerView) txSinglePlayerView.style.display = 'flex';

        const meta = txMetaInfo[idx] || txMetaInfo[0];
        if (txCurrentCarrierTag) txCurrentCarrierTag.textContent = meta.carrier;
        if (txCurrentTitle) txCurrentTitle.textContent = meta.title;

        // Configure "Go to Game" button for Transmissions 1 and 3 (top-left)
        if (btnTxChronicleQuest) {
          if (meta.gameUrl) {
            btnTxChronicleQuest.style.display = 'inline-flex';
            btnTxChronicleQuest.href = meta.gameUrl;
            if (btnTxQuestIcon) btnTxQuestIcon.textContent = meta.gameIcon || '✦';
            if (btnTxQuestText) btnTxQuestText.textContent = meta.gameTitle || 'Inspect Game Chronicles ➔';
          } else {
            btnTxChronicleQuest.style.display = 'none';
          }
        }

        // Reset skeleton to loading state
        if (txFrameWrap) {
          txFrameWrap.classList.remove('loaded');
          txFrameWrap.classList.add('loading');
        }

        // Dynamically load ONLY this single transmission
        if (txEmbeddedFrame) {
          let hasLoaded = false;
          const markLoaded = () => {
            if (hasLoaded) return;
            hasLoaded = true;
            if (txFrameWrap) {
              txFrameWrap.classList.remove('loading');
              txFrameWrap.classList.add('loaded');
            }
          };
          txEmbeddedFrame.onload = () => {
            setTimeout(markLoaded, 250);
          };
          // Fail-safe: After 1.2s, dismiss skeleton so content is never blocked
          setTimeout(markLoaded, 1200);
          txEmbeddedFrame.src = `./constellation/radio-transmission/index.html?embedded=true&single=${idx}`;
        }
      }

      // Last view the player was on before the current one (the chat button uses it to go back)
      let previousHubView = 'view-trail';
      window.getPreviousHubView = () => previousHubView;

      function activateHubView(targetView) {
        if (targetView === 'view-cipher' && typeof window.refreshLedgerUnlocks === 'function') window.refreshLedgerUnlocks();
        const isCarles = (currentSeeker || 'Silvia').toLowerCase() === 'carles';
        const isCipherCompleted = getSeekerCipherCompleted();

        // Access guard: The Brass Astrolabe is strictly for Carles (sandbox/dev)
        if (targetView === 'view-astrolabe' && !isCarles) {
          targetView = 'view-trail';
        }

        // Access guard: Silvia accesses Cliffside Workshop after Game 9, Desert Path unlocked, or during wire
        const isWireUnlocked = isCipherCompleted ||
                               localStorage.getItem('order_desert_path_unlocked') === 'true' ||
                               localStorage.getItem('order_sandstorm_wire_unlocked') === 'true' ||
                               new URLSearchParams(window.location.search).get('wire') === '1' ||
                               window.forceWireAlert;
        if (targetView === 'view-field-wire' && !isCarles && !isWireUnlocked) {
          targetView = 'view-trail';
        }

        const viewBefore = document.body.getAttribute('data-active-view');
        if (viewBefore && viewBefore !== targetView) previousHubView = viewBefore;
        // every view opens at the top of the page (the Quest Map used to inherit where she had scrolled the Wire)
        if (viewBefore !== targetView) window.scrollTo({ top: 0, behavior: 'instant' });

        document.body.setAttribute('data-active-view', targetView);
        document.body.classList.toggle('constellation-trail', targetView === 'view-trail');
        navButtons.forEach(b => b.classList.toggle('active', b.getAttribute('data-view') === targetView));
        viewSections.forEach(s => s.classList.toggle('active', s.id === targetView));

        const btnHeaderMessenger = document.getElementById('btn-header-messenger');
        if (btnHeaderMessenger) {
          const inWorkshop = targetView === 'view-field-wire';
          btnHeaderMessenger.classList.toggle('active', inWorkshop);
          btnHeaderMessenger.setAttribute('aria-pressed', inWorkshop ? 'true' : 'false');
          if (!btnHeaderMessenger.dataset.openTitle) btnHeaderMessenger.dataset.openTitle = btnHeaderMessenger.getAttribute('title') || '';
          btnHeaderMessenger.setAttribute('title', inWorkshop ? 'Close The Cliffside Workshop and go back' : btnHeaderMessenger.dataset.openTitle);
        }

        if (typeof window.resetStickyHeader === 'function') window.resetStickyHeader();
        if (targetView === 'view-trail' && typeof window.updateDawnMapLayer === 'function') window.updateDawnMapLayer();
        if (targetView === 'view-trail' && window.__inspNodeId != null && typeof window.selectMapNode === 'function') {
          try { window.selectMapNode(window.__inspNodeId, false, true); } catch (e) {}
        }

        if (targetView === 'view-field-wire') {
          if (typeof syncSilviaWaypointBaseline === 'function') syncSilviaWaypointBaseline();
          if (typeof switchWireTab === 'function') switchWireTab('expedition');
          if (typeof renderWireExpedition === 'function') renderWireExpedition();
          if (typeof renderInquiriesGrid === 'function') renderInquiriesGrid();
          if (typeof markMessengerAsRead === 'function') markMessengerAsRead();
          if (typeof scrollChatToActivePrompt === 'function') scrollChatToActivePrompt(false);
          if (typeof window.wireFitWindow === 'function') {
            // once now and again when the bars above have settled (unless she has moved the page herself meanwhile)
            window.wireFitWindow();
            requestAnimationFrame(() => {
              window.wireFitWindow();
              const y = window.scrollY;
              setTimeout(() => { if (window.scrollY === y && document.body.getAttribute('data-active-view') === 'view-field-wire') window.wireFitWindow(); }, 450);
            });
          }
        }

        // On-Demand Fast Loading & Ghost Skeleton: Archives Parchment
        if (targetView === 'view-archives') {
          const docImg = document.getElementById('doc-view-img');
          const imgFrame = document.getElementById('doc-image-frame');
          const activeDocKey = document.querySelector('.archive-item-card.active')?.getAttribute('data-doc') || 'doc1';
          const activeDoc = archiveDocs[activeDocKey];
          const targetSrc = activeDoc?.imgSrc || './assets/emails/email-01-parchment.webp';

          if (docImg) {
            if (!docImg.src || !docImg.src.endsWith(targetSrc.replace('./', ''))) {
              if (imgFrame) {
                imgFrame.classList.remove('loaded');
                imgFrame.classList.add('loading');
              }
              docImg.onload = () => {
                if (imgFrame) {
                  imgFrame.classList.remove('loading');
                  imgFrame.classList.add('loaded');
                }
              };
              docImg.src = targetSrc;
            } else if (docImg.complete && docImg.naturalWidth > 0) {
              if (imgFrame) {
                imgFrame.classList.remove('loading');
                imgFrame.classList.add('loaded');
              }
            }
          }

          // Pre-fetch active master plate in the background so lightbox opens with 0ms delay
          if (activeDoc && activeDoc.fullImgSrc) {
            const preImg = new Image();
            preImg.src = activeDoc.fullImgSrc;
          }
        }

        // Clean-up or ensure transmission menu readiness
        if (targetView !== 'view-transmissions') {
          returnToTxLogsMenu();
        } else {
          // If entering transmissions view without an active iframe running, make sure the cards are visible
          if (!txEmbeddedFrame || !txEmbeddedFrame.src || txEmbeddedFrame.src.endsWith('about:blank')) {
            returnToTxLogsMenu();
          }
        }
      }
      window.activateHubView = activateHubView;
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && document.body.getAttribute('data-active-view') === 'view-trail' && window.__inspNodeId != null && typeof window.selectMapNode === 'function') {
          try { window.selectMapNode(window.__inspNodeId, false, true); } catch (e) {}
        }
      });

      // Nav menu button click handlers
      navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
          if (sfx) sfx.playMechanicalClick();
          const targetView = btn.getAttribute('data-view');
          if (targetView === 'view-transmissions') {
            // Clicking Transmissions from the menu always returns to the dossier cards view
            returnToTxLogsMenu();
          }
          activateHubView(targetView);
        });
      });

      // Handle URL hash and query params on load, hashchange, or pageshow
      function handleHubUrlHash() {
        const hash = (window.location.hash || '').replace('#', '').trim();
        const params = new URLSearchParams(window.location.search);
        const queryView = params.get('view');
        const queryTx = params.get('tx') || params.get('single') || params.get('relay');

        // Check if targeting a specific transmission directly
        let targetTxIndex = null;
        if (hash === 'transmission-1' || hash === 'tx-1' || hash === 'relay-1' || queryTx === '0' || (queryTx === '1' && params.has('single'))) {
          targetTxIndex = 0;
        } else if (hash === 'transmission-2' || hash === 'tx-2' || hash === 'relay-2' || queryTx === '1' || (queryTx === '2' && params.has('single'))) {
          targetTxIndex = 1;
        } else if (hash === 'transmission-3' || hash === 'tx-3' || hash === 'relay-3' || queryTx === '2' || (queryTx === '3' && params.has('single'))) {
          targetTxIndex = 2;
        }

        if (targetTxIndex !== null) {
          activateHubView('view-transmissions');
          openSingleTransmission(targetTxIndex);
          return;
        }

        // Routing for views
        const targetViewId = hash || queryView;
        if (targetViewId && document.getElementById(targetViewId)) {
          activateHubView(targetViewId);
        } else if (targetViewId === 'transmissions') {
          activateHubView('view-transmissions');
        } else if (targetViewId === 'chronicles') {
          activateHubView('view-chronicles');
        } else if (targetViewId === 'archives') {
          activateHubView('view-archives');
        } else if (targetViewId === 'trail' || targetViewId === 'map') {
          activateHubView('view-trail');
        } else if (targetViewId === 'cipher') {
          activateHubView('view-cipher');
        } else if (targetViewId === 'wire' || targetViewId === 'teletype' || targetViewId === 'field-wire' || targetViewId === 'messenger' || targetViewId === 'chat' || targetViewId === 'camp-messenger' || targetViewId === 'workshop' || targetViewId === 'cliffside-workshop') {
          activateHubView('view-field-wire');
        } else if (targetViewId === 'astrolabe' || targetViewId === 'brass-astrolabe') {
          activateHubView('view-astrolabe');
        }
      }

      // Event listeners for transmission cards
      txLogCards.forEach(card => {
        card.addEventListener('click', (e) => {
          const href = card.getAttribute('data-tx-href');
          if (href) {
            if (e.target.closest('a')) return;
            window.location.href = href;
            return;
          }
          const idx = parseInt(card.getAttribute('data-tx-index'), 10) || 0;
          openSingleTransmission(idx);
        });
      });

      // Individual launch buttons
      txLaunchBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
          const card = btn.closest('.tx-log-card');
          if (card && card.getAttribute('data-tx-href')) return;
          e.stopPropagation();
          const idx = card ? parseInt(card.getAttribute('data-tx-index'), 10) || 0 : 0;
          openSingleTransmission(idx);
        });
      });

      // =====================================================================
      // SEEKER AUTHENTICATION & PROGRESSION ENGINE (SILVIA & CARLES)
      // =====================================================================
      const VALID_ACCOUNTS = {
        'silvia': { name: 'Silvia', pass: 'Silvia', role: 'Seeker' },
        'carles': { name: 'Carles', pass: 'Carles', role: '' }
      };

      // Active Seeker State — sticky across F5 / navigation.
      // The saved profile in localStorage ALWAYS wins on reload.
      // The ONLY way to change it is Switch Seeker → successful gate login.
      const isLocalHost = window.location.protocol === 'file:' ||
                          window.location.hostname === 'localhost' ||
                          window.location.hostname === '127.0.0.1';

      function normalizeSeekerName(raw) {
        const k = String(raw || '').trim().toLowerCase();
        if (k === 'carles') return 'Carles';
        if (k === 'silvia') return 'Silvia';
        return null;
      }

      function persistActiveSeeker(name) {
        const normalized = normalizeSeekerName(name) || 'Silvia';
        const previous = normalizeSeekerName(localStorage.getItem('the_eclipse_active_seeker'));
        if (previous && previous !== normalized && window.EclipseProfiles) {
          try { window.EclipseProfiles.swap(previous, normalized); } catch (e) {}   // each seeker keeps their own adventure
        }
        currentSeeker = normalized;
        window.currentSeeker = normalized;
        try { localStorage.setItem('the_eclipse_active_seeker', normalized); } catch (e) {}
        try { document.body.setAttribute('data-active-seeker', normalized.toLowerCase()); } catch (e) {}
        if (typeof syncWaypointBaseline === 'function') {
          syncWaypointBaseline();
        } else if (typeof syncSilviaWaypointBaseline === 'function') {
          syncSilviaWaypointBaseline();
        }
        return normalized;
      }
      window.persistActiveSeeker = persistActiveSeeker;

      // Reload / F5 (localhost AND Cloudflare): restore exact saved seeker.
      // Same rule everywhere — never infer Carles from environment.
      const savedSeeker = normalizeSeekerName(localStorage.getItem('the_eclipse_active_seeker'));
      let currentSeeker = savedSeeker || 'Silvia';
      persistActiveSeeker(currentSeeker);
      // Localhost convenience: skip the gate UI only. Profile still comes from localStorage.
      if (isLocalHost) {
        sessionStorage.setItem('the_eclipse_session_authenticated', 'true');
      }

      function getSeekerKey(suffix) {
        const u = (currentSeeker || 'Silvia').toLowerCase();
        return `seeker_${u}_${suffix}`;
      }

      // Seeker progression defaults:
      // Both Silvia and Carles have completed Games 8–9 (Midnight Calibration + Celestial Cipher).
      // Silvia is in the live sandstorm era (Hermes wire → Watchtower VI / checkpoint 1).
      // Carles keeps tester controls + storm toggles; Silvia does not.
      const SUNDAY_OCT_18_2026_2PM = 1792324800000; // Sun 18 Oct 2026 14:00 CEST
      window.SUNDAY_OCT_18_2026_2PM = SUNDAY_OCT_18_2026_2PM;
      window.SATURDAY_OCT_17_2026_8PM = SUNDAY_OCT_18_2026_2PM; // legacy alias
      try {
        if (localStorage.getItem('seeker_carles_midnight_completed') === null) {
          localStorage.setItem('seeker_carles_midnight_completed', 'true');
        }
        if (localStorage.getItem('seeker_silvia_midnight_completed') === null) {
          localStorage.setItem('seeker_silvia_midnight_completed', 'true');
        }
        if (localStorage.getItem('seeker_carles_cipher_completed') === null) {
          localStorage.setItem('seeker_carles_cipher_completed', 'true');
        }
        if (localStorage.getItem('seeker_silvia_cipher_completed') === null) {
          localStorage.setItem('seeker_silvia_cipher_completed', 'true');
        }
      } catch (e) {}

      function getSeekerMidnightCompleted() {
        const u = (currentSeeker || 'Silvia').toLowerCase();
        const key = `seeker_${u}_midnight_completed`;
        const val = localStorage.getItem(key);
        if (val !== null) return val === 'true';
        // Both Silvia and Carles have completed Game 8
        return true;
      }

      function getSeekerCipherCompleted() {
        const u = (currentSeeker || 'Silvia').toLowerCase();
        const key = `seeker_${u}_cipher_completed`;
        const val = localStorage.getItem(key);
        if (val !== null) return val === 'true';
        // Both seekers are past Station 09 in the live timeline
        return true;
      }
      window.getSeekerCipherCompleted = getSeekerCipherCompleted;

      // Carles is the admin tester: every game opens at any time, in any order
      window.isAdminTester = function () {
        try {
          const urlParams = new URLSearchParams(window.location.search);
          if (urlParams.get('admin') === '1' || urlParams.get('carles') === '1' || urlParams.get('tester') === '1') return true;
        } catch (e) {}
        const u = String(
          (typeof window.currentSeeker !== 'undefined' && window.currentSeeker) ||
          currentSeeker ||
          localStorage.getItem('the_eclipse_active_seeker') ||
          'Silvia'
        ).toLowerCase();
        return u === 'carles';
      };
      // The tester console's "Skip waits" (hub/js/tester-console.js): Carles only, a device setting that never syncs
      window.testerSkipsWaits = function () {
        try { return window.isAdminTester() && localStorage.getItem('eclipse_cloud_tester_skip_waits') === '1'; } catch (e) { return false; }
      };

      // =====================================================================
      // TESTER CONTROLS (Carles only): the Desert Path as one ordered story line.
      // "Complete up to here" finishes a game and every game before it; "Replay from here" resets it and every game after it.
      // =====================================================================
      window.TesterDesert = (function () {
        const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
        const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
        const del = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
        const dels = (list) => list.forEach(del);
        // A reset game also takes its relic back out of the satchel (shared and per-seeker inventories)
        const dropRelic = (id) => {
          ['order_inventory_relics', 'seeker_silvia_inventory_relics', 'seeker_carles_inventory_relics'].forEach((key) => {
            let list = null;
            try { list = JSON.parse(get(key) || 'null'); } catch (e) { list = null; }
            if (Array.isArray(list) && list.includes(id)) set(key, JSON.stringify(list.filter((x) => x !== id)));
          });
        };

        // Stations 23 to 28 for the tester: the flag, what "complete" also sets, and the keys a reset forgets (each room's own state)
        const STAGE_TESTER_ROOMS = [
          { id: 's23', station: 23, node: 43, label: 'The Automaton Orchestra', flag: 'order_automaton_orchestra_completed', complete: [['order_orchestra_heard', 'true'], ['order_orchestra_act', '2'], ['order_orchestra_mime', '[0,1,2,3,4,5]'], ['order_orchestra_pins', '[2,1,5,0,5,3]'], ['order_orchestra_verse', '3'], ['order_glyph_u', 's23']],
            keys: ['order_orchestra_heard', 'order_orchestra_pins', 'order_orchestra_howto', 'order_orchestra_cine_intro', 'order_glyph_u', 'order_orchestra_gesture_seen', 'order_orchestra_feather',
              'order_orchestra_act', 'order_orchestra_mime', 'order_orchestra_verse', 'order_orchestra_notempo', 'order_orchestra_misses', 'order_hint_s23-mime_fails', 'order_hint_s23-score_fails'] },
          { id: 's24', station: 24, node: 44, label: 'The Fly Tower', flag: 'order_fly_tower_completed', complete: [['order_fly_tower_act', '3'], ['order_fly_tower_flown', '2'], ['order_fly_tower_stage', '3'], ['order_glyph_y', 's24']],
            keys: ['order_fly_tower_calm', 'order_fly_tower_chief', 'order_fly_tower_falls', 'order_fly_tower_time', 'order_fly_tower_howto', 'order_fly_tower_cine_intro', 'order_glyph_y', 'order_fly_tower_gesture_seen', 'order_hint_s24-level_fails', 'order_hint_s24-weigh_fails',
              'order_fly_tower_act', 'order_fly_tower_flown', 'order_fly_tower_stage', 'order_hint_s24-hoist_fails'] },
          { id: 's25', station: 25, node: 45, label: 'The Shadow Theatre', flag: 'order_shadow_theatre_completed', complete: [['order_shadow_theatre_set', 'true'], ['order_shadow_theatre_scenes', '3'], ['order_shadow_theatre_tableaux', '3'], ['order_glyph_l', 's25']],
            keys: ['order_shadow_theatre_set', 'order_shadow_theatre_bell', 'order_shadow_theatre_word_misses', 'order_shadow_theatre_scenes', 'order_shadow_theatre_stage', 'order_shadow_theatre_tableaux', 'order_shadow_theatre_howto', 'order_shadow_theatre_cine_intro', 'order_glyph_l', 'order_shadow_theatre_gesture_seen', 'order_shadow_theatre_spectacles', 'order_hint_s25-set_fails', 'order_hint_s25-play_fails', 'order_hint_s25-tableau_fails', 'order_hint_s25-word_fails'] },
          { id: 's26', station: 26, node: 46, label: 'The Hall of Mirrors', flag: 'order_hall_of_mirrors_completed', complete: [['order_hall_of_mirrors_axis', 'true'], ['order_hall_of_mirrors_act', '3'], ['order_hall_of_mirrors_pivots', '[2,2,0,2,0]'], ['order_hall_of_mirrors_chase', '4'], ['order_hall_of_mirrors_door', 'true'], ['order_glyph_h', 's26']],
            keys: ['order_hall_of_mirrors_axis', 'order_hall_of_mirrors_best', 'order_hall_of_mirrors_resets', 'order_hall_of_mirrors_bumps', 'order_hall_of_mirrors_compass', 'order_mirrors_howto', 'order_mirrors_cine_intro', 'order_mirrors_cine_outro', 'order_hint_s26-west_fails', 'order_hint_s26-east_fails', 'order_glyph_h', 'order_hall_of_mirrors_gesture_seen',
              'order_hall_of_mirrors_act', 'order_hall_of_mirrors_pivots', 'order_hall_of_mirrors_checks', 'order_hall_of_mirrors_chase', 'order_hall_of_mirrors_door', 'order_hall_of_mirrors_candles', 'order_hall_of_mirrors_snuffed', 'order_hall_of_mirrors_nohurry', 'order_hint_s26-chase_fails'] },
          { id: 's27', station: 27, node: 47, label: 'The Kaleidoscope Lantern', flag: 'order_kaleidoscope_lantern_completed', complete: [['order_kaleidoscope_lantern_pin', 'true'], ['order_kaleidoscope_lantern_pin_stage', '3'], ['order_kaleidoscope_lantern_weights', '["2-0","1-1","0-2","4-2"]'], ['order_kaleidoscope_lantern_north', 'true'], ['order_kaleidoscope_lantern_terrace', '3'], ['order_kaleidoscope_lantern_ring', '0'], ['order_kaleidoscope_lantern_prisms', '[3,3,3,3,3]'], ['order_glyph_m', 's27']],
            keys: ['order_kaleidoscope_lantern_pin', 'order_kaleidoscope_lantern_north', 'order_kaleidoscope_lantern_ring', 'order_kaleidoscope_lantern_prisms', 'order_kaleidoscope_lantern_howto', 'order_kaleidoscope_lantern_cine_intro', 'order_kaleidoscope_lantern_cine_outro', 'order_kaleidoscope_lantern_answer', 'order_kaleidoscope_lantern_key_used', 'order_glyph_m', 'order_kaleidoscope_lantern_gesture_seen', 'order_kaleidoscope_lantern_gesture_petal_seen',
              'order_kaleidoscope_lantern_pin_stage', 'order_kaleidoscope_lantern_notimer', 'order_kaleidoscope_lantern_weights', 'order_kaleidoscope_lantern_terrace', 'order_kaleidoscope_lantern_walk', 'order_kaleidoscope_lantern_misses',
              'order_hint_s27-pin_fails', 'order_hint_s27-weights_fails', 'order_hint_s27-angle_fails', 'order_hint_s27-terrace_fails', 'order_hint_s27-word_fails'] },
          { id: 's28', station: 28, node: 48, label: 'The Stage of the Mirror Speaker', flag: 'order_mirror_stage_completed', complete: [['order_mirror_stage_set', '9'], ['order_mirror_stage_sym', '3'], ['order_mirror_stage_arches', '[0,1,2,3,4]'], ['order_mirror_stage_dial', '354']],
            keys: ['order_mirror_stage_set', 'order_mirror_stage_arches', 'order_mirror_stage_misses', 'order_mirror_stage_started', 'order_mirror_stage_howto', 'order_mirror_stage_cine_intro', 'order_mirror_stage_gesture_seen', 'order_mirror_stage_wax_seal', 'order_mirror_stage_wax_seal_gap',
              'order_mirror_stage_sym', 'order_mirror_stage_sym_misses', 'order_mirror_stage_dial', 'order_mirror_stage_dial_misses', 'order_hint_s28-frame_fails', 'order_hint_s28-symmetry_fails', 'order_hint_s28-arches_fails', 'order_hint_s28-dial_fails'] }
        ];
        const GAMES = [
          {
            id: 'cairn1', tag: 'Dawn', label: 'Cairn I · The Wash River Marker', flag: 'order_cairn1_completed', built: true,
            complete() { set('order_cairn1_completed', 'true'); set('order_cairn1_found', 'true'); set('order_seal_cairn_1', 'true'); set('order_dawn_step', '3'); del('order_cairn1_bypassed'); del('order_cairn1_locked_until_3_cairns'); },
            reset() { dels(['order_cairn1_completed', 'order_cairn1_found', 'order_seal_cairn_1', 'order_dawn_choices', 'order_cairn1_bypassed', 'order_cairn1_locked_until_3_cairns', 'order_cairn1_optimal', 'order_five_seals_celebrated', 'order_monolith_gate_seal1']); set('order_dawn_step', '0'); dropRelic('seal_cairn_1'); }
          },
          {
            id: 'chasm', tag: 'Station 10', label: 'The Whispering Chasm', flag: 'order_whispering_chasm_completed', built: true,
            complete() { set('order_whispering_chasm_completed', 'true'); set('order_desert_station_active', '11'); },
            reset() { dels(['order_whispering_chasm_completed', 'order_chasm_walk', 'order_chasm_howto', 'order_chasm_wire', 'order_playa_march_start', 'order_playa_march_bypassed']); }
          },
          {
            id: 'playa', tag: 'Station 11', label: 'The Salt Playa', flag: 'order_salt_playa_completed', built: true,
            complete() { set('order_salt_playa_completed', 'true'); set('order_salt_playa_path', JSON.stringify([3, 4, 3, 2, 2, 3, 3])); },
            reset() {   // its night at the Oasis Gate goes with the Chasm; its two calls on the wire (the North Edge, the south shore) go with it
              dels(['order_salt_playa_completed', 'order_salt_playa_path', 'order_playa_walk', 'order_playa_howto', 'order_playa_howto2', 'order_playa_cine_intro', 'order_playa_cine_outro', 'order_lexicon_march_start', 'order_lexicon_march_bypassed']);
              let w = null;
              try { w = JSON.parse(get('order_chasm_wire') || 'null'); } catch (e) { w = null; }
              if (w && typeof w === 'object') { ['seen2', 'reply2', 'seen3', 'reply3', 'seen4', 'reply4'].forEach((k) => delete w[k]); set('order_chasm_wire', JSON.stringify(w)); }
            }
          },
          {
            id: 'lexicon', tag: 'Station 12', label: 'The Desert Lexicon', flag: 'order_desert_lexicon_completed', built: true,
            complete() { set('order_desert_lexicon_completed', 'true'); set('order_desert_station_active', '12'); },
            reset() {   // Hermes calls again from the ruins at dusk (the walk there stays walked)
              dels(['order_desert_lexicon_completed', 'order_lexicon_solved_words', 'order_lexicon_walk', 'order_lexicon_howto', 'order_lexicon_cine_intro', 'order_lexicon_cine_outro']);
              let w = null;
              try { w = JSON.parse(get('order_chasm_wire') || 'null'); } catch (e) { w = null; }
              if (w && typeof w === 'object') { ['seen4', 'reply4'].forEach((k) => delete w[k]); set('order_chasm_wire', JSON.stringify(w)); }
            }
          },
          {
            id: 'clepsydra', tag: 'Station 13', label: 'The Oasis Clepsydra', flag: 'order_oasis_clepsydra_completed', built: true,
            complete() {
              set('order_oasis_clepsydra_completed', 'true'); set('order_clepsydra_march_bypassed', 'true');
              if (!get('order_clepsydra_done_at')) set('order_clepsydra_done_at', String(Date.now()));
              if (typeof window.addRelicToInventory === 'function') { window.addRelicToInventory('water_skins'); window.addRelicToInventory('falcon_weight'); }
            },
            reset() {
              dels(['order_oasis_clepsydra_completed', 'order_clepsydra_matrix_state', 'order_clepsydra_clues_state', 'order_clepsydra_registry_selections', 'order_clepsydra_act1', 'order_clepsydra_visions', 'order_clepsydra_howto', 'order_clepsydra_march_start', 'order_clepsydra_march_bypassed', 'order_clepsydra_done_at', 'order_gates_march_start', 'order_gates_march_bypassed', 'order_lamp_oil_found']); dropRelic('lamp_oil');
              let w = null;
              try { w = JSON.parse(get('order_chasm_wire') || 'null'); } catch (e) { w = null; }
              if (w && typeof w === 'object') { ['seen5', 'reply5'].forEach((k) => delete w[k]); set('order_chasm_wire', JSON.stringify(w)); }
            }
          },
          {
            id: 'gates', tag: 'Station 13B', label: 'At the Gates of Tower II', flag: 'order_gates_scene_completed', built: true,
            complete() {
              set('order_gates_scene_completed', 'true'); set('order_gates_march_bypassed', 'true');
              set('order_monolith_gate_seal1', String(get('order_seal_cairn_1') === 'true'));
            },
            reset() {   // the six hours from Camp VIII, the scene, the road it chose and the night on the Erg all go with it
              dels(['order_gates_scene_completed', 'order_gates_path', 'order_gates_flags', 'order_gates_return', 'order_gates_march_start', 'order_gates_march_bypassed',
                'order_monolith_gate_seal1', 'order_monolith_march_hours', 'order_night_erg', 'order_monolith_march_start', 'order_monolith_march_bypassed']);
              ['red_cord', 'servant_coin', 'statue_seal'].forEach(dropRelic);
              if (window.RelicUse) ['servant_coin', 'ibis_figure'].forEach((id) => window.RelicUse.unspend(id));   // a new road gives them afresh
            }
          },
          {
            id: 's14', tag: 'Station 14', label: 'The Sun Monolith · Cairn II', flag: 'order_sun_monolith_completed', built: true,
            complete() {
              set('order_monolith_march_start', '1'); set('order_monolith_march_bypassed', 'true'); set('order_sun_monolith_awake', 'true'); set('order_sun_monolith_marks', '4');
              set('order_sun_monolith_completed', 'true'); set('order_seal_cairn_2', 'true');
              if (!get('order_night_erg')) set('order_night_erg', JSON.stringify({ done: true, choice: 'skipped' }));
            },
            reset() {
              dels(['order_sun_monolith_completed', 'order_sun_monolith_awake', 'order_sun_monolith_marks', 'order_monolith_key_fails', 'order_monolith_hint', 'order_monolith_sun_minute',
                'order_seal_cairn_2', 'order_monolith_march_start', 'order_monolith_march_bypassed', 'order_five_seals_celebrated', 'order_night_erg', 'order_monolith_walk',
                'order_monolith_howto', 'order_monolith_cine_intro', 'order_monolith_cine_outro']);
              dropRelic('ibis_figure');
            }
          },
          {
            id: 's15', tag: 'Station 15', label: 'The Sandstone Labyrinth · Cairn III', flag: 'order_sandstone_labyrinth_completed', built: true,
            complete() { set('order_labyrinth_march_start', '1'); set('order_labyrinth_awake', 'true'); set('order_labyrinth_star_seen', 'true'); set('order_labyrinth_camp_seen', 'true'); set('order_sandstone_labyrinth_completed', 'true'); set('order_seal_cairn_3', 'true'); },
            reset() { dels(['order_labyrinth_howto', 'order_labyrinth_cine_intro', 'order_stones_dream', 'order_sandstone_labyrinth_completed', 'order_labyrinth_awake', 'order_labyrinth_key_fails', 'order_labyrinth_hint', 'order_labyrinth_captures', 'order_labyrinth_torch_hint', 'order_labyrinth_star_seen', 'order_labyrinth_camp_seen', 'order_seal_cairn_3', 'order_labyrinth_march_start', 'order_labyrinth_march_bypassed', 'order_five_seals_celebrated',
              'order_labyrinth_finds', 'order_labyrinth_overheard', 'order_labyrinth_escape', 'order_labyrinth_cine_outro']);
              if (typeof window.removeRelicFromInventory === 'function') { window.removeRelicFromInventory('founders_lamp'); window.removeRelicFromInventory('raiders_survey'); }
              if (window.RelicUse) { window.RelicUse.unspend('founders_lamp'); window.RelicUse.unspend('raiders_survey'); } }
          },
          {
            id: 's16', tag: 'Station 16', label: 'Cairn IV · Sentry of the Canyon', flag: 'order_cairn_iv_completed', built: true,
            complete() {
              if (!get('order_stones_dream')) set('order_stones_dream', JSON.stringify({ done: true, skipped: true }));
              if (!get('order_bridge_spyglass')) set('order_bridge_spyglass', JSON.stringify({ done: true, choice: 'skipped' }));
              set('order_cairn4_march_start', '1'); set('order_cairn4_awake', 'true'); set('order_cairn4_verses', '3'); set('order_cairn_iv_completed', 'true'); set('order_seal_cairn_4', 'true'); },
            reset() { dels(['order_cairn4_howto', 'order_cairn4_cine_intro', 'order_bridge_spyglass', 'order_cairn_iv_completed', 'order_cairn4_awake', 'order_cairn4_verses', 'order_cairn4_key_fails', 'order_cairn4_hint', 'order_cairn4_song_fails', 'order_cairn4_count_hint', 'order_seal_cairn_4', 'order_cairn4_march_start', 'order_cairn4_march_bypassed', 'order_five_seals_celebrated']); dropRelic('tuning_pebble'); }
          },
          {
            id: 's17', tag: 'Station 17', label: 'The Arch of the Solstice · Cairn V', flag: 'order_arch_solstice_completed', built: true,
            complete() { set('order_cairn5_march_start', '1'); set('order_cairn5_awake', 'true'); set('order_cairn5_dawn_done', 'true'); set('order_cairn5_signal_round', '4'); set('order_arch_solstice_completed', 'true'); set('order_seal_cairn_5', 'true'); },
            reset() { dels(['order_arch_solstice_completed', 'order_cairn5_awake', 'order_cairn5_key_fails', 'order_cairn5_hint', 'order_cairn5_mirrors', 'order_cairn5_dawn_done', 'order_cairn5_dawn_fails', 'order_cairn5_dawn_hint', 'order_cairn5_signal_round', 'order_cairn5_signal_fails', 'order_cairn5_signal_hint', 'order_seal_cairn_5', 'order_cairn5_march_start', 'order_cairn5_march_bypassed', 'order_five_seals_celebrated', 'order_cairn5_seals_at_altar', 'order_cairn5_lamp', 'order_cairn5_mirror_raised', 'order_cairn5_rays']); dropRelic('signal_mirror'); if (window.RelicUse) { window.RelicUse.unspend('lamp_oil'); window.RelicUse.unspend('signal_mirror'); window.RelicUse.unspend('water_skins'); } try { const mev = JSON.parse(localStorage.getItem('order_wire_marchev') || '{}') || {}; if (mev[22]) { delete mev[22]; localStorage.setItem('order_wire_marchev', JSON.stringify(mev)); } } catch (e) {} }
          },
          {
            id: 's18', tag: 'Station 18', label: 'The Polybius Stele · Tower II in Flames', flag: 'order_polybius_stele_completed', built: true,
            complete() { set('order_stele_march_start', '1'); set('order_stele_awake', 'true'); set('order_stele_knocks', '4'); set('order_polybius_stele_completed', 'true'); },
            reset() {
              const RU = window.RelicUse;
              if (RU && get('order_stele_falcon') === 'used') RU.unspend('falcon_weight');
              dels(['order_polybius_stele_completed', 'order_stele_awake', 'order_stele_key_fails', 'order_stele_hint', 'order_stele_knocks', 'order_stele_knock_fails', 'order_stele_knock_hint', 'order_stele_fire_fails', 'order_stele_fire_hint', 'order_stele_march_start', 'order_stele_march_bypassed', 'order_stele_seals_at_well',
                'order_stele_howto', 'order_stele_cine_intro', 'order_stele_coin', 'order_stele_falcon', 'order_stele_trail', 'order_stele_finds', 'order_stele_cine_outro']);
              dropRelic('servant_key');
            }
          },
          {
            id: 's19', tag: 'Station 19', label: "The Oracle's Horizon · Aurelia", flag: 'order_oracle_horizon_completed', built: true,
            complete() { set('order_oracle_stair_start', '1'); set('order_oracle_awake', 'true'); set('order_oracle_disc', '000'); set('order_oracle_when_read', 'true'); set('order_oracle_hour', 'dusk'); set('order_oracle_horizon_completed', 'true'); },
            reset() {
              const RU = window.RelicUse;
              if (RU) {
                let ret = {};
                try { ret = JSON.parse(get('order_gates_return') || '{}') || {}; } catch (e) {}
                [1, 2, 3, 4, 5].forEach((i) => RU.unspend('seal_cairn_' + i));
                RU.unspend('servant_key'); RU.unspend('tuning_pebble');
                if (ret.keepers) { RU.unspend('falcon_weight'); RU.unspend('ibis_figure', true); }
                if (ret.survey) RU.unspend('raiders_survey', true);
                if (get('order_oracle_lamp') === 'lit') RU.unspend('founders_lamp', true);
                if (get('order_oracle_coin') === 'set') RU.unspend('servant_coin', true);
                if (/"flint":true/.test(get('order_desert_farewell') || '')) RU.unspend('flint_tinder', true);
              }
              dels(['order_oracle_horizon_completed', 'order_oracle_awake', 'order_oracle_key_fails', 'order_oracle_hint', 'order_oracle_disc', 'order_oracle_disc_turns', 'order_oracle_disc_hint', 'order_oracle_when_read', 'order_oracle_hour', 'order_oracle_hour_fails', 'order_oracle_read_fails', 'order_oracle_vow_fails', 'order_oracle_vow_hint', 'order_oracle_stair_start', 'order_oracle_stair_bypassed', 'order_stage_passage_seen', 'order_gates_return',
                'order_oracle_howto', 'order_oracle_cine_intro', 'order_oracle_cine_outro', 'order_oracle_key', 'order_oracle_lamp', 'order_oracle_coin', 'order_oracle_pebble',
                'order_desert_farewell', 'order_desert_farewell_pending',
                'order_oracle_weigh_step', 'order_oracle_weigh_word', 'order_oracle_word_fails', 'order_oracle_weigh_fails', 'order_oracle_weigh_hint', 'order_oracle_beams_lost']);
              dropRelic('gilded_star'); dropRelic('statue_seal'); dropRelic('watch_page'); dropRelic('servant_spectacles');
            }
          },
          {
            id: 's20', tag: 'Station 20', label: 'The Gate of a Thousand Masks · Tower III', flag: 'order_masks_gate_completed', built: true,
            complete() { set('order_masks_march_start', '1'); set('order_masks_gate_awake', 'true'); set('order_masks_carved', '3'); set('order_glyph_w', 's20'); set('order_masks_gate_completed', 'true'); },
            reset() { dels(['order_masks_gesture_seen', 'order_masks_gate_completed', 'order_masks_gate_awake', 'order_masks_key_fails', 'order_masks_hint', 'order_masks_carved', 'order_masks_draw_fails', 'order_masks_draw_hint', 'order_masks_draw_misses', 'order_masks_speaker_carved', 'order_masks_cine_outro', 'order_masks_march_start', 'order_masks_march_bypassed', 'order_stage_mirror_seen', 'order_stage_pause_skipped_41', 'order_ashes_clues', 'order_speaker_line_41', 'order_masks_feather', 'order_glyph_w']); if (window.RelicUse) window.RelicUse.unspend('gilded_feather', true); }
          },
          {
            id: 's21', tag: 'Station 21', label: 'The Camera Obscura · Tower III', flag: 'order_camera_obscura_completed', built: true,
            complete() { set('order_camera_obscura_found', JSON.stringify(['flag', 'cart', 'shutter', 'smoke'])); set('order_camera_zones', JSON.stringify(['sky', 'roofs', 'street'])); set('order_camera_finds', JSON.stringify(['flag', 'pigeons', 'bell', 'mill', 'steam', 'smoke', 'lamp', 'shutter', 'cart', 'chalk', 'hooded'])); set('order_camera_act', '3'); set('order_glyph_n', 's21'); set('order_camera_obscura_completed', 'true'); },
            reset() { dels(['order_camera_gesture_seen', 'order_camera_obscura_completed', 'order_camera_obscura_fails', 'order_camera_obscura_found', 'order_camera_obscura_signal_mirror', 'order_camera_act', 'order_camera_finds', 'order_camera_zones', 'order_stage_pause_skipped_42', 'order_speaker_line_42', 'order_glyph_n']); }
          },
          {
            id: 's22', tag: 'Station 22', label: 'The Whispering Gallery · Tower III', flag: 'order_whispering_gallery_completed', built: true,
            complete() { set('order_whispering_gallery_focus', 'true'); set('order_whispering_gallery_act', '3'); set('order_whispering_gallery_latches', '4'); set('order_glyph_s', 's22'); set('order_whispering_gallery_completed', 'true'); },
            reset() { dels(['order_whispering_gallery_gesture_seen', 'order_whispering_gallery_completed', 'order_whispering_gallery_focus', 'order_whispering_gallery_pebble', 'order_whispering_gallery_act', 'order_whispering_gallery_frame', 'order_whispering_gallery_latches', 'order_whispering_gallery_misses', 'order_stage_pause_skipped_43', 'order_speaker_line_43', 'order_glyph_s']); }
          }
        ].concat(STAGE_TESTER_ROOMS.map((r) => ({
          id: r.id, tag: 'Station ' + r.station, label: r.label + ' · Tower III', flag: r.flag, built: true,
          complete() { (r.complete || []).forEach((kv) => set(kv[0], kv[1])); set(r.flag, 'true'); },
          reset() { dels([r.flag, 'order_stage_pause_skipped_' + (r.node + 1), 'order_speaker_line_' + (r.node + 1)].concat(r.keys || [])); }
        })));
        // Tower I, the return (Stations 29 to 31 and the Fourth Door) for the tester, as the rooms of Tower III above
        const PEAK_TESTER_ROOMS = [
          { id: 's29', station: 29, node: 49, label: 'The Cold Dome', flag: 'order_cold_dome_completed', complete: [['order_cold_dome_slit', 'true'], ['order_cold_dome_act', '3'], ['order_cold_dome_gust', 'true'], ['order_cold_dome_ring', '0.75'], ['order_cold_dome_stats', '{"turns":9,"deaths":0,"wipes":4,"lost":0,"way":["I","IV","VI","VII","V"]}'], ['order_glyph_a', 's29']],
            keys: ['order_cold_dome_slit', 'order_cold_dome_mirrors', 'order_cold_dome_finds', 'order_cold_dome_stats', 'order_cold_dome_lamp', 'order_cold_dome_howto', 'order_cold_dome_cine_intro', 'order_cold_dome_gesture_seen', 'order_cold_dome_dome_pushed', 'order_glyph_a',
              'order_cold_dome_act', 'order_cold_dome_gust', 'order_cold_dome_ring', 'order_cold_dome_calm'] },
          { id: 's30', station: 30, node: 50, label: 'The Burnt Chart', flag: 'order_burnt_chart_completed', complete: [['order_burnt_chart_placed', '["polaris","vega","deneb","altair","arcturus","aldebaran","plough","cass"]'], ['order_burnt_chart_act', '4'], ['order_burnt_chart_found', '["Polaris","Vega","Deneb","Altair","Arcturus","Aldebaran"]'], ['order_burnt_chart_cine_intro', 'seen'], ['order_burnt_chart_howto', 'seen'], ['order_burnt_chart_gesture_seen', 'true'], ['order_glyph_e', 's30']],
            keys: ['order_burnt_chart_placed', 'order_burnt_chart_wrong_rests', 'order_burnt_chart_spectacles', 'order_burnt_chart_howto', 'order_burnt_chart_cine_intro', 'order_burnt_chart_gesture_seen', 'order_glyph_e',
              'order_burnt_chart_act', 'order_burnt_chart_turn', 'order_burnt_chart_found', 'order_burnt_chart_misses', 'order_hint_s30-stars_fails', 'order_hint_s30-edges_fails', 'order_hint_s30-night_fails', 'order_hint_s30-dome_fails'] },
          { id: 's31', station: 31, node: 51, label: 'The Alignment', flag: 'order_alignment_completed', complete: [['order_alignment_plumb', 'still'], ['order_alignment_calms', '3'], ['order_alignment_act', '3'], ['order_alignment_frost', '["plumb","stage","sand"]'], ['order_alignment_dial', 'set'], ['order_alignment_pin_out', 'true'], ['order_alignment_pin', 'middle'], ['order_alignment_first_pin', 'middle'], ['order_alignment_memory', 'seen'], ['order_bridge_memory', 'seen'], ['order_alignment_discs', 'joined'], ['order_alignment_last_move', 'done'], ['order_alignment_cine_intro', 'seen'], ['order_alignment_howto', 'seen'], ['order_alignment_gesture_seen', 'true'], ['order_glyph_o', 's31'], ['order_glyph_t', 's31']],
            keys: ['order_alignment_plumb', 'order_alignment_dial', 'order_alignment_pin', 'order_alignment_pin_out', 'order_alignment_first_pin', 'order_alignment_memory', 'order_alignment_memory_throws', 'order_alignment_discs', 'order_alignment_last_move', 'order_alignment_moves', 'order_alignment_misses', 'order_alignment_noclock', 'order_alignment_lent', 'order_alignment_lens', 'order_alignment_held', 'order_alignment_calms', 'order_alignment_duel', 'order_alignment_frost', 'order_alignment_act', 'order_alignment_howto', 'order_alignment_cine_intro', 'order_alignment_gesture_seen', 'order_bridge_memory', 'order_glyph_o', 'order_glyph_t'] },
          { id: 's32', tag: 'Station 32', station: 32, node: 52, label: 'The Fourth Door', flag: 'order_fourth_door_completed', complete: [['order_fourth_door_called', 'true'], ['order_vault_opened', 'true'], ['order_fourth_door_cine_intro', 'seen'], ['order_fourth_door_cine_open', 'seen'], ['order_fourth_door_howto', 'seen'], ['order_fourth_door_gesture_seen', 'true']],
            keys: ['order_fourth_door_called', 'order_vault_opened', 'order_fourth_door_cine_intro', 'order_fourth_door_cine_open', 'order_fourth_door_howto', 'order_fourth_door_gesture_seen', 'order_fourth_door_rings', 'order_fourth_door_tries', 'order_vault_clasp', 'order_vault_tone', 'order_vault_signature', 'order_game_finished_at'] }
        ];
        PEAK_TESTER_ROOMS.forEach((r) => GAMES.push({
          id: r.id, tag: r.tag || 'Station ' + r.station, label: r.label + ' · Tower I', flag: r.flag, built: true,
          complete() { (r.complete || []).forEach((kv) => set(kv[0], kv[1])); set(r.flag, 'true'); },
          reset() { dels([r.flag, 'order_peak_won_at_' + r.node, 'order_peak_watch_skipped_' + (r.node + 1)].concat(r.keys || [])); }
        }));
        // A reset game also forgets the hints its puzzles had climbed to (hub/js/hint-ladder.js)
        const HINT_PREFIX = { cairn1: 'cairn1-', chasm: 's10-', playa: 's11-', lexicon: 's12-', clepsydra: 's13-' };
        GAMES.forEach((g) => {
          const reset = g.reset;
          if (!reset) return;
          g.reset = function () {
            reset.call(this);
            if (window.EclipseHints) window.EclipseHints.reset(HINT_PREFIX[g.id] || g.id + '-');
          };
        });

        const isDone = (id) => { const g = GAMES.find((x) => x.id === id); return !!(g && g.flag && get(g.flag) === 'true'); };

        // Where the Hermes chat should stand for the games that are done
        function syncWire(direction) {
          const p32 = isDone('s32'), p31 = isDone('s31'), p30 = isDone('s30'), p29 = isDone('s29');
          const a28 = isDone('s28'), a27 = isDone('s27'), a26 = isDone('s26'), a25 = isDone('s25'), a24 = isDone('s24'), a23 = isDone('s23');
          const a22 = isDone('s22'), a21 = isDone('s21'), a20 = isDone('s20'), a19 = isDone('s19'), a18 = isDone('s18'), a17 = isDone('s17'), c4 = isDone('s16'), lab = isDone('s15'), m = isDone('s14'), g = isDone('gates'), c = isDone('clepsydra'), l = isDone('lexicon'), ch = isDone('chasm'), p = isDone('playa'), k = isDone('cairn1');
          const floor = p32 ? 85 : p31 ? 81 : p30 ? 77 : p29 ? 73 : a28 ? 67 : a27 ? 63 : a26 ? 59 : a25 ? 55 : a24 ? 51 : a23 ? 47 : a22 ? 43 : a21 ? 39 : a20 ? 35 : a19 ? 31 : a18 ? 27 : a17 ? 23 : c4 ? 19 : lab ? 15 : m ? 11 : g ? 10 : c ? 8 : l ? 6 : (ch || k || p) ? 4 : 0;
          const cap = p32 ? 86 : p31 ? 82 : p30 ? 78 : p29 ? 74 : a28 ? 72 : a27 ? 66 : a26 ? 62 : a25 ? 58 : a24 ? 54 : a23 ? 50 : a22 ? 46 : a21 ? 42 : a20 ? 38 : a19 ? 32 : a18 ? 30 : a17 ? 26 : c4 ? 22 : lab ? 18 : m ? 14 : g ? 10 : c ? 9 : l ? 6 : 4;   // until the Lexicon is read, the chat stays on the road of the Chasm and the salt (step 4)
          let step = parseInt(get('order_field_wire_step') || '0', 10) || 0;
          step = direction === 'complete' ? Math.max(step, floor) : Math.min(step, cap);
          set('order_field_wire_step', String(step));
          dels(['order_messenger_unread_count', 'order_messenger_last_read_step']);
        }

        function indexOf(id) { return GAMES.findIndex((g) => g.id === id); }

        // Where the story stands the moment Hermes reaches each game: the Hermes chat step, the walk that
        // leads there (skipped for the tester) and the map node that opens the game.
        const ARRIVAL = {
          cairn1: { wire: 4, node: 22, dawn: 2 },
          chasm: { wire: 4, node: 10, walk: 'order_chasm_march_bypassed' },
          playa: { wire: 4, node: 21, walk: 'order_playa_march_bypassed' },
          lexicon: { wire: 4, node: 11, walk: 'order_lexicon_march_bypassed' },
          clepsydra: { wire: 6, node: 12 },
          gates: { wire: 8, node: 27, walk: 'order_gates_march_bypassed' },
          s14: { wire: 10, node: 23, walk: 'order_monolith_march_bypassed' },
          s15: { wire: 14, node: 24, walk: 'order_labyrinth_march_bypassed' },
          s16: { wire: 18, node: 25, walk: 'order_cairn4_march_bypassed' },
          s17: { wire: 22, node: 26, walk: 'order_cairn5_march_bypassed' },
          s18: { wire: 26, node: 13, walk: 'order_stele_march_bypassed' },
          s19: { wire: 30, node: 14, walk: 'order_oracle_stair_bypassed' },
          s20: { wire: 34, node: 40, walk: 'order_masks_march_bypassed' },
          s21: { wire: 38, node: 41 },
          s22: { wire: 42, node: 42 },
          s23: { wire: 46, node: 43 }, s24: { wire: 50, node: 44 }, s25: { wire: 54, node: 45 },
          s26: { wire: 58, node: 46 }, s27: { wire: 62, node: 47 }, s28: { wire: 66, node: 48 },
          s29: { wire: 72, node: 49, walk: 'order_peaks_march_bypassed' }, s30: { wire: 76, node: 50 }, s31: { wire: 80, node: 51 }, s32: { wire: 84, node: 52 }
        };
        const WALKS = ['order_clepsydra_march_bypassed', 'order_gates_march_bypassed', 'order_chasm_march_bypassed', 'order_playa_march_bypassed', 'order_lexicon_march_bypassed', 'order_monolith_march_bypassed', 'order_labyrinth_march_bypassed', 'order_cairn4_march_bypassed', 'order_cairn5_march_bypassed', 'order_stele_march_bypassed', 'order_oracle_stair_bypassed', 'order_masks_march_bypassed', 'order_peaks_march_bypassed'];

        // Puts the Hermes chat exactly at `step`: the replies before it are kept (first reply if none was saved)
        function setWire(step) {
          let hist = [];
          try { hist = JSON.parse(get('order_field_wire_choices') || '[]') || []; } catch (e) { hist = []; }
          if (!Array.isArray(hist)) hist = [];
          hist = hist.slice(0, step);
          while (hist.length < step) hist.push(0);
          [2, 0, 1, 0].forEach((v, i) => { if (i < step) hist[i] = v; });   // the storm replies are canon
          set('order_field_wire_step', String(step));
          set('order_field_wire_choices', JSON.stringify(hist));
          set('order_field_wire_completed', 'true');
          dels(['order_messenger_unread_count', 'order_messenger_last_read_step']);
        }

        return {
          games: GAMES,
          isDone,
          // for the tester console (hub/js/tester-console.js): the Wire's own rewind rule and shape, and the Ledger's lines
          wire: {
            forgetFrom: (step) => wireForgetFrom(step),
            hasChoices: (step) => !!(EXPEDITION_THREAD[step] && EXPEDITION_THREAD[step].choices && EXPEDITION_THREAD[step].choices.length),
            last: () => WIRE_LAST_STEP,
            chapters: () => Object.keys(WIRE_CHAPTERS).map(Number)
          },
          equations: () => CLUE_EQUATIONS.map((eq) => Object.assign({}, eq)),
          completeUpTo(id) {
            const idx = indexOf(id);
            for (let i = 0; i <= idx; i++) if (GAMES[i].built && !isDone(GAMES[i].id)) GAMES[i].complete();
            syncWire('complete');
          },
          replayFrom(id) {
            for (let i = indexOf(id); i < GAMES.length; i++) if (GAMES[i].reset) GAMES[i].reset();
            // First desert mission (Cairn I): wipe Hermes chat + expedition inventory so a tester
            // can replay the dawn/wire cleanly (items and dialogue stay in sync).
            if (id === 'cairn1') {
              dels([
                'order_field_wire_step', 'order_field_wire_choices', 'order_field_wire_completed',
                'order_dawn_step', 'order_dawn_choices',
                'order_satchel_expedition_item', 'order_inventory_relics', 'order_relics_spent',
                'order_messenger_unread_count', 'order_messenger_last_read_step',
                'order_cartographer_title', 'order_desert_station_active',
                'order_field_inquiries_read'
              ]);
            }
            syncWire('replay');
          },
          completeAll() {
            GAMES.forEach((g) => { if (g.built && !isDone(g.id)) g.complete(); });
            syncWire('complete');
          },
          // Every game before `id` done (with its rewards), `id` and every game after it unsolved, the walk to it
          // skipped, the chat at the moment Hermes arrives. Returns the map node that opens the game.
          jumpTo(id) {
            const idx = indexOf(id), arrival = ARRIVAL[id];
            if (idx < 0 || !arrival) return null;
            for (let i = 0; i < idx; i++) if (GAMES[i].built && !isDone(GAMES[i].id)) GAMES[i].complete();
            for (let i = idx; i < GAMES.length; i++) if (GAMES[i].reset) GAMES[i].reset();
            if (arrival.walk) set(arrival.walk, 'true');
            if (typeof arrival.dawn === 'number') {
              set('order_dawn_step', String(arrival.dawn));
              set('order_cairn1_found', 'true');
            }
            if (idx > indexOf('s14')) set('order_monolith_gate_seal1', String(get('order_seal_cairn_1') === 'true'));
            setWire(arrival.wire);
            return arrival.node;
          },
          arrival: (id) => ARRIVAL[id] || null,
          skipWalks() { WALKS.forEach((k) => set(k, 'true')); },
          replayAll() {
            GAMES.forEach((g) => { if (g.reset) g.reset(); });
            dels(['order_field_wire_step', 'order_field_wire_choices', 'order_field_wire_completed', 'order_dawn_step', 'order_dawn_choices',
              'order_desert_station_active', 'order_messenger_unread_count', 'order_messenger_last_read_step',
              'order_satchel_expedition_item', 'order_inventory_relics', 'order_relics_spent', 'order_cartographer_title',
              'order_field_inquiries_read', 'order_wire_read2', 'order_wire_asks', 'order_wire_chapters_closed', 'order_wire_marchev', 'order_wire_rests']);
          }
        };
      })();

      // No automatic tester reset here: each seeker's progress is packed into their own vault when the
      // profile changes (see window.EclipseProfiles), and Carles moves through the Desert Path by hand from the
      // tester controls (Play this game, Complete up to here, Skip every walk).

      // One-time Silvia live seed: Station 09 done · storm until Sat 17 20:00 · Hermes wire live · desert clean for checkpoint 1
      try {
        if (localStorage.getItem('order_silvia_live_v4') !== 'done') {
          localStorage.setItem('seeker_silvia_midnight_completed', 'true');
          localStorage.setItem('seeker_silvia_cipher_completed', 'true');
          localStorage.setItem('seeker_silvia_sandstorm_active', 'true');
          localStorage.setItem('order_midnight_completed', 'true');
          localStorage.setItem('order_cipher_completed', 'true');
          localStorage.setItem('order_sandstorm_triggered', 'true');
          localStorage.setItem('order_sandstorm_active', 'true');
          localStorage.setItem('order_sandstorm_target_time', String(SATURDAY_OCT_17_2026_8PM));
          // Canon 48h window ending Sat 17 20:00 → start Thu 15 Oct 2026 20:00 CEST
          localStorage.setItem('order_sandstorm_start_time', String(SATURDAY_OCT_17_2026_8PM - (48 * 60 * 60 * 1000)));
          localStorage.setItem('order_sandstorm_wire_unlocked', 'true');
          localStorage.removeItem('order_sandstorm_wire_answered');
          localStorage.setItem('order_desert_path_unlocked', 'true');
          if (window.TesterDesert && typeof window.TesterDesert.replayAll === 'function') {
            window.TesterDesert.replayAll();
          }
          localStorage.removeItem('order_field_inquiries_read');
          // Pending Hermes distress (badge "1") until she opens The Cliffside Workshop
          localStorage.removeItem('order_messenger_last_read_step');
          localStorage.setItem('order_messenger_unread_count', '1');
          localStorage.setItem('order_silvia_live_v4', 'done');
          localStorage.setItem('order_silvia_live_v3', 'done');
        }
        // Canonical Story Point (18 Oct 2026):
        // Both Silvia and Carles have crossed the Desert Frontier, weathered the storm, and reached Outer Watchtower VI.
        // Authentic choices during the storm:
        //   - Step 0: [2] "Loud and clear. I solved your celestial cipher at the southern cliff..."
        //   - Step 1: [0] "Call you Hermes..."
        //   - Step 2: [1] "Check the page “Field Log: The Desert Frontier”, Section III: The Three Cairns & The Copper Benchmark..."
        //   - Step 3: [0] "According to your notes on Sheet 7B, the benchmark plate points 112° East toward Outer Watchtower VI."
        //   - Satchel Item: "1998 Brass Surveyor's Compass" (trail-head benchmark below Watchtower VI)
        // Waypoint secured at Outer Watchtower VI (wire step 4).
        // The storm has ended. Dawn has broken (The Great Silence).
        // Hermes has sent his morning dispatch (Dawn Step 0).
        // Awaiting the seeker's first reply to the Three Laws of the Waste.
        function syncWaypointBaseline() {
          const seekerNow = (localStorage.getItem('the_eclipse_active_seeker') || (window.currentSeeker || 'Silvia')).toLowerCase();

          // Storm is officially over for both seekers across all devices
          localStorage.removeItem('order_sandstorm_active');
          localStorage.removeItem('seeker_silvia_sandstorm_active');
          localStorage.removeItem('seeker_carles_sandstorm_active');
          localStorage.setItem('order_storm_tester_bypassed', 'true');
          localStorage.setItem('order_desert_path_unlocked', 'true');
          localStorage.setItem('order_sandstorm_wire_unlocked', 'true');

          // Always ensure authentic choices for the 4 storm steps: [2, 0, 1, 0]
          localStorage.setItem('order_cartographer_title', 'Hermes');
          const compassItem = {
            id: "surveyor_compass",
            name: "1998 Brass Surveyor's Compass",
            icon: "🧭",
            desc: "Precision surveyor compass left in 1998 beside the copper benchmark at the foot of the Watchtower VI trail."
          };
          localStorage.setItem('order_satchel_expedition_item', JSON.stringify(compassItem));
          localStorage.setItem('seeker_silvia_satchel_expedition_item', JSON.stringify(compassItem));
          localStorage.setItem('seeker_carles_satchel_expedition_item', JSON.stringify(compassItem));

          // Ensure inventory has the compass in both general and profile-specific storage
          try {
            let relics = ['gilded_feather', 'order_wax_seal'];
            const rawRelics = localStorage.getItem('order_inventory_relics');
            if (rawRelics) {
              try { const p = JSON.parse(rawRelics); if (Array.isArray(p)) relics = p; } catch(e) {}
            }
            if (!relics.includes('surveyor_compass')) relics.push('surveyor_compass');
            localStorage.setItem('order_inventory_relics', JSON.stringify(relics));
            localStorage.setItem('seeker_silvia_inventory_relics', JSON.stringify(relics));
            localStorage.setItem('seeker_carles_inventory_relics', JSON.stringify(relics));
          } catch(e) {}

          // Waypoint baseline: both seekers are at step 4 (Outer Watchtower VI reached)
          // and Dawn Step 0 (awaiting first reply to Hermes's morning dispatch)
          const chasmCompleted = localStorage.getItem('order_whispering_chasm_completed') === 'true';
          if (!chasmCompleted) {
            const waypointDoneKey = `order_${seekerNow}_waypoint_v2`;
            if (localStorage.getItem(waypointDoneKey) !== 'done') {
              localStorage.setItem('order_field_wire_step', '4');
              localStorage.setItem('order_field_wire_completed', 'true');
              localStorage.setItem('order_field_wire_choices', JSON.stringify([2, 0, 1, 0]));
              localStorage.setItem('order_dawn_step', '0');
              localStorage.setItem('order_dawn_choices', '[]');
              localStorage.removeItem('order_cairn1_completed');
              localStorage.removeItem('order_cairn1_found');
              localStorage.removeItem('order_cairn1_bypassed');
              localStorage.removeItem('order_seal_cairn_1');
              localStorage.removeItem('order_cairn1_optimal');
              localStorage.removeItem('order_cairn1_locked_until_3_cairns');
              localStorage.removeItem('order_chasm_march_start');
              localStorage.removeItem('order_chasm_march_bypassed');
              localStorage.removeItem('order_playa_march_start');
              localStorage.removeItem('order_playa_march_bypassed');
              localStorage.setItem(waypointDoneKey, 'done');
              localStorage.setItem('order_silvia_waypoint_v2', 'done');
              localStorage.setItem('order_carles_waypoint_v2', 'done');
            } else {
              const curStep = parseInt(localStorage.getItem('order_field_wire_step') || '0', 10) || 0;
              if (curStep < 4) {
                localStorage.setItem('order_field_wire_step', '4');
                localStorage.setItem('order_field_wire_completed', 'true');
                localStorage.setItem('order_field_wire_choices', JSON.stringify([2, 0, 1, 0]));
              } else {
                let hist = [];
                try { hist = JSON.parse(localStorage.getItem('order_field_wire_choices') || '[]') || []; } catch(e) { hist = []; }
                if (!Array.isArray(hist) || hist.length < 4 || hist[0] !== 2 || hist[1] !== 0 || hist[2] !== 1 || hist[3] !== 0) {
                  hist[0] = 2; hist[1] = 0; hist[2] = 1; hist[3] = 0;
                  localStorage.setItem('order_field_wire_choices', JSON.stringify(hist));
                }
              }
            }
          }
        }
        window.syncSilviaWaypointBaseline = syncWaypointBaseline;
        window.syncWaypointBaseline = syncWaypointBaseline;
        syncWaypointBaseline();

        // Canonical Story Point (23 Oct 2026), Silvia only, once: the dawn is over and Hermes stands at the North Portal.
        //   - Dawn 0: [1] Law 1, the Meridian Shadow · Dawn 1: [1] the chalk mark every hundred paces
        //   - Cairn I solved in 16 lifts (not the optimal 15): the Wash River Seal is in the satchel
        //   - The 26-hour trek began 22 Oct 18:00 CEST and is over
        // Her North Portal brief stays unanswered: Hermes calls her on the Field Wire and she answers him there.
        (function syncSilviaNorthPortal() {
          const seekerNow = (localStorage.getItem('the_eclipse_active_seeker') || (window.currentSeeker || 'Silvia')).toLowerCase();
          if (seekerNow !== 'silvia' || localStorage.getItem('order_silvia_north_portal_v1') === 'done') return;
          if (localStorage.getItem('order_whispering_chasm_completed') !== 'true') {
            localStorage.setItem('order_dawn_step', '3');
            localStorage.setItem('order_dawn_choices', JSON.stringify([1, 1]));
            localStorage.setItem('order_cairn1_found', 'true');
            localStorage.setItem('order_cairn1_completed', 'true');
            localStorage.setItem('order_seal_cairn_1', 'true');
            ['order_cairn1_optimal', 'order_cairn1_bypassed', 'order_cairn1_locked_until_3_cairns', 'order_chasm_march_bypassed']
              .forEach((k) => localStorage.removeItem(k));
            const TREK_START = Date.UTC(2026, 9, 22, 16, 0);   // 22 Oct 2026 18:00 CEST
            const start = parseInt(localStorage.getItem('order_chasm_march_start') || '0', 10);
            if (!start || start > TREK_START) localStorage.setItem('order_chasm_march_start', String(TREK_START));
            try {
              let relics = JSON.parse(localStorage.getItem('order_inventory_relics') || '[]');
              if (!Array.isArray(relics)) relics = [];
              if (!relics.includes('seal_cairn_1')) relics.push('seal_cairn_1');
              localStorage.setItem('order_inventory_relics', JSON.stringify(relics));
              localStorage.setItem('seeker_silvia_inventory_relics', JSON.stringify(relics));
            } catch (e) {}
          }
          localStorage.setItem('order_silvia_north_portal_v1', 'done');
        })();

        // Ask Hermes: wipe leftover "Answered" badges from tester runs (shared localStorage key)
        if (localStorage.getItem('order_silvia_inquiries_reset_v1') !== 'done') {
          localStorage.removeItem('order_field_inquiries_read');
          localStorage.setItem('order_silvia_inquiries_reset_v1', 'done');
        }

        // 11 Dec 2026, the Operator's order: Silvia starts Station 23 again from the door, with its new How to play and Wire
        // (she was in Part II, not won). Once per device, only on her profile: every Orchestra key and its hint counters go.
        // Runs after cloud-save.js, so the removals are sent as her next save and no device pulls the old room back.
        if (String(localStorage.getItem('the_eclipse_active_seeker') || '').toLowerCase() === 'silvia'
            && localStorage.getItem('order_s23_restart_v1') !== 'done') {
          if (localStorage.getItem('order_automaton_orchestra_completed') !== 'true') {
            const drop = [];
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              if (k && (k.indexOf('order_orchestra_') === 0 || k.indexOf('order_hint_s23-') === 0)) drop.push(k);
            }
            drop.forEach((k) => localStorage.removeItem(k));
          }
          localStorage.setItem('order_s23_restart_v1', 'done');
        }

        // Canon: Silvia already deduced O = 23 and A = 7 (Stations 06→07 + Zodiacal Differential).
        // Seed The Cipher Ledger so those two equations open as resolved / balanced.
        if (localStorage.getItem('order_silvia_oa_ledger_v1') !== 'done') {
          let ledger = {};
          try { ledger = JSON.parse(localStorage.getItem('seeker_silvia_cipher_ledger') || '{}') || {}; } catch (e) { ledger = {}; }
          ledger.O = 23;
          ledger.A = 7;
          localStorage.setItem('seeker_silvia_cipher_ledger', JSON.stringify(ledger));

          let resolved = {};
          try { resolved = JSON.parse(localStorage.getItem('seeker_silvia_equations_resolved') || '{}') || {}; } catch (e) { resolved = {}; }
          resolved['lat-min'] = true;   // A + O = 30' N
          resolved['zod-diff'] = true;  // O − A = 16 S
          localStorage.setItem('seeker_silvia_equations_resolved', JSON.stringify(resolved));
          localStorage.setItem('order_silvia_oa_ledger_v1', 'done');
        }
      } catch (e) {}

      // Station 08 countdown is at 0 (unlocked / ready to enter without timer waiting)
      function isStation8Unlocked() {
        return true;
      }

      if (btnBackToTxLogs) {
        btnBackToTxLogs.addEventListener('click', () => {
          if (sfx) sfx.playMechanicalClick();
          returnToTxLogsMenu();
        });
      }

      // Hash, popstate, and pageshow event listeners
      window.addEventListener('hashchange', handleHubUrlHash);
      window.addEventListener('popstate', handleHubUrlHash);
      window.addEventListener('pageshow', () => {
        handleHubUrlHash();
      });

      // Initial execution of handleHubUrlHash() is deferred to the end of this script
      // so that all views, wire stream elements, and map controllers are fully initialized.

      // 3. Star Map Node Definitions & Click Inspection
      // A station Hermes has not reached yet (Station 11 and Stations 15–18): no name, no rewards, a veiled picture and
      // a live countdown to his arrival. At zero the card is drawn again, whole (selectMapNode).
      // Station 14 is named already: the gates said “the Sun Monolith”, so that card shows only the place and the time left.
      // A glyph of the Order drawn small for a reward chip of the map card (EclipseGlyphCard is loaded after this file, so it is read late)
      function glyphChip(letters) {
        const g = window.EclipseGlyphCard;
        if (!g || !g.svg) return '🔤';
        return '<span class="relic-chip-glyph' + (letters.length > 1 ? ' is-many' : '') + '">' + letters.split('').map((l) => g.svg(l, 'currentColor')).join('') + '</span>';
      }
      function veiledStation(o) {
        const march = window.EclipseMarches && window.EclipseMarches[o.march];
        const started = !!march && march.started();
        const at = started ? march.arrivesAt() : 0;
        const tester = typeof window.isAdminTester === 'function' && window.isAdminTester();
        const named = !!o.place;
        return {
          badge: 'STATION ' + o.station + ' // DESERT PATH',
          status: started ? (named ? 'ON THE ROAD ⏳' : 'HERMES ON HIS WAY ⏳') : 'HERMES IS CALLING 📻',
          statusClass: 'status-veiled-badge',
          phase: 'locked',
          title: named ? o.place : ('Station ' + o.station + ' · [ Sealed ]'),
          thumb: o.thumb,
          veiled: true,
          lore: started ? (named ? (o.walking || 'Hermes is on the road.') : o.walking) : (o.waiting || 'Hermes is waiting for your answer on the Field Wire before setting out.'),
          rewards: [],
          countdown: at ? {
            title: named ? 'TIME LEFT' : (o.etaLabel || 'HERMES ARRIVES IN'),
            ref: named ? String(o.place).toUpperCase() : ('STATION ' + o.station + ' · [ SEALED ]'),
            arrivesAt: at,
            footer: named ? '' : '✦ The name and what waits ahead open the moment Hermes arrives. ✦',
            skip: tester ? march.skip : null
          } : null,
          cinematic: o.cinematic || null,
          btnText: started ? '⏳ Hermes is on his way' : '📻 OPEN THE FIELD WIRE ➔',
          btnDisabled: started,
          action: started ? null : () => { if (typeof window.activateHubView === 'function') window.activateHubView('view-field-wire'); }
        };
      }
      const marchOver = (name) => !!(window.EclipseMarches && window.EclipseMarches[name] && window.EclipseMarches[name].over());

      const nodesData = {
        1: {
          badge: 'STATION 01 // ORIGIN DISPATCH',
          status: 'COMPLETED ✓',
          statusClass: 'status-done-badge',
          phase: 'done',
          title: 'The Threshold',
          thumb: './assets/emails/email-01-parchment.webp',
          lore: 'At 22:22 on 1 September, Silvia opened the Order’s summons and chose The Constellation Path among the three ancient routes.',
          rewardsTitle: 'REWARDS EARNED',
          rewards: [
            { icon: '📜', label: 'The Initiation Summon', desc: 'Dispatch received at 22:22' },
            { icon: '✨', label: 'Order Cipher Ledger', desc: 'Unsealed parchment codex' }
          ],
          btnText: 'Inspect In Archives ➔',
          action: () => {
            document.querySelector('[data-view="view-archives"]').click();
            selectArchiveDoc('doc1');
          }
        },
        2: {
          badge: 'STATION 02 // CARTOGRAPHER ARRIVAL',
          status: 'COMPLETED ✓',
          statusClass: 'status-done-badge',
          phase: 'done',
          title: 'The Cartographer’s Summons',
          thumb: './assets/emails/email-02-fragment-1.webp',
          lore: 'The Cartographer revealed himself by letter, introducing the handwritten journal and setting Silvia’s expedition in motion.',
          rewardsTitle: 'REWARDS EARNED',
          rewards: [
            { icon: '✉️', label: 'Cartographer Fragment', desc: 'Letter of Distant Light' },
            { icon: '📖', label: 'Handwritten Journal', desc: 'Physical guide dispatched' }
          ],
          btnText: 'Inspect In Archives ➔',
          action: () => {
            document.querySelector('[data-view="view-archives"]').click();
            selectArchiveDoc('doc2');
          }
        },
        3: {
          badge: 'STATION 03 // CELESTIAL PROLOGUE',
          status: 'HARMONIZED ✓',
          statusClass: 'status-done-badge',
          phase: 'done',
          title: 'The Celestial Flower',
          thumb: './assets/thumbnails/celestial_flower_preview.webp',
          lore: 'Silvia harmonized the twenty-two stars of the sanctuary dial, opening the inner star archives before the assault.',
          rewardsTitle: 'REWARDS EARNED',
          rewards: [
            { icon: '🌸', label: '22 Anchor Stars', desc: 'Harmonic circuit aligned' },
            { icon: '🔤', label: 'Glyphs C & D', desc: 'First Cygnus & Deneb keys' }
          ],
          btnText: 'Inspect Decoded Letters & Flower ➔',
          url: './constellation/celestial-flower/index.html',
          replayUrl: './constellation/celestial-flower/index.html#reset',
          replayText: '↺ Re-trace Constellation'
        },
        4: {
          badge: 'STATION 04 // THE FALL & TRANSMISSION 1',
          status: 'RAID ARCHIVED ✓',
          statusClass: 'status-done-badge',
          phase: 'done',
          title: 'The Observatory Raid',
          thumb: './assets/thumbnails/severed_sky.webp',
          lore: 'Assailants breached the Alpine Observatory and stole the Astrolabe while Transmission 1 carried the distress signal across the mountains.',
          rewardsTitle: 'REWARDS EARNED',
          rewards: [
            { icon: '📻', label: 'Transmission 1', desc: '22.22 MHz distress log' },
            { icon: '🌌', label: 'Severed Sky Record', desc: 'Breach ripple anomalies saved' }
          ],
          btnText: 'Inspect Observatory Raid & Breach ➔',
          url: './constellation/celestial-flower-2/index.html',
          replayUrl: './constellation/radio-transmission/index.html#transmission-1',
          replayText: '📻 Listen to Transmission 1'
        },
        5: {
          badge: 'STATION 05 // SHORTWAVE RELAY',
          status: 'RECEIVED ✓',
          statusClass: 'status-done-badge',
          phase: 'done',
          title: 'Emergency Radio Relay',
          thumb: './assets/thumbnails/radio_cover.webp',
          lore: 'Fleeing south by the aqueducts, the Cartographer beamed Transmission 2 across shortwave, confirming he had survived the raid.',
          rewardsTitle: 'REWARDS EARNED',
          rewards: [
            { icon: '📡', label: 'Survivor Beacon', desc: '19.84 MHz shortwave lock' },
            { icon: '📻', label: 'Transmission 2', desc: 'Proof of life from the south' }
          ],
          btnText: 'Open Radio Transmission ➔',
          url: './constellation/radio-transmission/index.html#transmission-2'
        },
        6: {
          badge: 'STATION 06 // OBSERVATORY RESONANCE',
          status: 'CALIBRATED ✓',
          statusClass: 'status-done-badge',
          phase: 'done',
          title: 'The Celestial Matrix',
          thumb: './assets/thumbnails/planisphere_preview.webp',
          lore: 'Silvia aligned the sixteen celestial guides of the Planisphere, locking Vector I and projecting the southern beacon into the dunes.',
          rewardsTitle: 'REWARDS EARNED',
          rewards: [
            { get icon() { return glyphChip('P'); }, label: 'Secret Key P', desc: 'Primary cardinal guide decoded' },
            { icon: '📐', label: 'Ancient Vector I', desc: 'Southern harmonic coordinates locked' }
          ],
          btnText: 'Inspect Calibrated Matrix ➔',
          url: './constellation/celestial-matrix/index.html',
          replayUrl: './constellation/celestial-matrix/index.html#phase-1',
          replayText: '↺ Replay Calibration from Phase 1'
        },
        7: {
          badge: 'STATION 07 // OUTPOST CACHE SECURED',
          status: 'CACHE SECURED ✓',
          statusClass: 'status-done-badge',
          phase: 'done',
          title: 'The Zodiacal Engine',
          thumb: './assets/thumbnails/zodiac_journal_preview.webp',
          lore: 'Silvia calibrated the seven dials to breach the outpost chambers, recovering the iron cipher chest abandoned by the raiders.',
          rewardsTitle: 'REWARDS EARNED',
          rewards: [
            { get icon() { return glyphChip('K'); }, label: 'Secret Key K', desc: 'Secondary guide & [O]−[A]=16' },
            { icon: '📜', label: 'Raider Dispatches', desc: 'Recovered iron chest records' }
          ],
          btnText: 'Inspect Secured Cache ➔',
          url: './constellation/zodiac-engine/index.html#victory',
          replayUrl: './constellation/zodiac-engine/index.html',
          replayText: '↺ Replay Outpost Patrol'
        },
        8: () => {
          const isMidnightDone = getSeekerMidnightCompleted();
          const tester = typeof window.isAdminTester === 'function' && window.isAdminTester();
          const isUnlocked = isStation8Unlocked() || isMidnightDone || tester;
          if (isMidnightDone) {
            return {
              badge: 'STATION 08 // TRANSIT SECURED',
              status: 'SECURED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Midnight Calibration',
              thumb: './assets/thumbnails/midnight_calibration_preview.webp',
              lore: 'At true astronomical midnight, Silvia calibrated the reserve astrolabe, endured the Shifting Tempest, and relayed the polar transit chords before blackout.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '★', label: 'Vega Meridian', desc: 'Optical alignment locked' },
                { icon: '🧭', label: 'Polar Transit Chords', desc: 'Achernar–Polaris bridge relayed' },
                { get icon() { return glyphChip('V'); }, label: 'The Glyph V', desc: 'The September 1st glyph, for the Cipher Ledger' }
              ],
              btnText: 'Inspect Secured Transit ➔',
              url: './constellation/midnight-calibration/transit.html#victory',
              replayUrl: './constellation/midnight-calibration/index.html#replay',
              replayText: '↺ Replay from the Start'
            };
          }
          if (!isUnlocked) {
            return {
              badge: 'STATION 08 // CONSTELLATION PATH',
              status: 'ASTRONOMICAL ALIGNMENT ⏳',
              statusClass: 'status-veiled-badge',
              phase: 'locked',
              veiled: true,
              title: 'The Midnight Calibration',
              thumb: './assets/thumbnails/midnight_calibration_preview.webp',
              lore: 'The cliffside observatory remains veiled until true astronomical midnight aligns the northern sky.',
              rewards: [],
              btnText: '🔒 Awaiting Astronomical Midnight',
              btnDisabled: true,
              action: () => null
            };
          }
          return {
            badge: 'STATION 08 // ALIGNMENT OPEN',
            status: 'CALIBRATION READY ✦',
            statusClass: 'status-live-badge',
            phase: 'open',
            title: 'The Midnight Calibration',
            thumb: './assets/thumbnails/midnight_calibration_preview.webp',
            lore: 'At astronomical midnight, the cliffside observatory terrace opens beneath the winter sky. Step out to calibrate the reserve instruments.',
            rewards: [],
            btnText: '✦ ENTER MERIDIAN ALIGNMENT ➔',
            url: './constellation/midnight-calibration/index.html'
          };
        },
        9: () => {
          const isCipherDone = getSeekerCipherCompleted();
          const isMidnightDone = getSeekerMidnightCompleted();
          const tester = typeof window.isAdminTester === 'function' && window.isAdminTester();

          if (isCipherDone) {
            return {
              badge: 'STATION 09 // PROPHETIC MERIDIAN SECURED',
              status: 'DECRYPTED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Celestial Cipher',
              thumb: './assets/thumbnails/desert_frontier_preview.webp',
              lore: 'Reading the folio of Deserti Limen, Silvia uncovered the Cartographer’s true name and sacred vow as the storm parted onto the dunes.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '📜', label: 'Hermes’s Celestial Vow', desc: '“You were always the treasure”' },
                { icon: '🏜️', label: 'Desert Threshold', desc: 'Road to Tower II unlocked' },
                { get icon() { return glyphChip('BGVF'); }, label: 'Four Glyphs · B G V F', desc: 'For the Cipher Ledger' }
              ],
              btnText: 'Read "The Man Behind the Maps" ➔',
              url: './constellation/celestial-cipher/index.html',
              replayUrl: './constellation/celestial-cipher/index.html',
              replayText: '↺ Re-read Chapter'
            };
          }
          if (!isMidnightDone && !tester) {
            return {
              badge: 'STATION 09 // CONSTELLATION PATH',
              status: 'LOCKED · AFTER STATION 08',
              statusClass: 'status-veiled-badge',
              phase: 'locked',
              veiled: true,
              title: 'The Celestial Cipher',
              thumb: './assets/thumbnails/desert_frontier_preview.webp',
              lore: 'At the southern cliff where alpine stone meets the desert sands, a sealed brass threshold waits beyond Station 08.',
              rewards: [],
              btnText: '🔒 Complete Station 08 first',
              btnDisabled: true,
              action: () => null
            };
          }
          return {
            badge: 'STATION 09 // ACTIVE OBJECTIVE',
            status: 'THRESHOLD OPEN ✦',
            statusClass: 'status-live-badge',
            phase: 'open',
            title: 'The Celestial Cipher',
            thumb: './assets/thumbnails/desert_frontier_preview.webp',
            lore: 'Where the alpine cliff meets the burning sands lies the brass threshold of Deserti Limen. Step forward to decipher the record left behind.',
            rewards: [],
            btnText: '✦ ENTER CELESTIAL CIPHER ➔',
            url: './constellation/celestial-cipher/index.html'
          };
        },
        10: () => {
          const isCairnDone = localStorage.getItem('order_cairn1_completed') === 'true';
          const isCairnBypassed = localStorage.getItem('order_cairn1_bypassed') === 'true';
          const isDawnDone = parseInt(localStorage.getItem('order_dawn_step') || '0', 10) >= 3;
          const isChasmUnlocked = isCairnDone || isCairnBypassed || isDawnDone;
          const isChasmDone = localStorage.getItem('order_whispering_chasm_completed') === 'true';

          if (!isChasmUnlocked) {
            return {
              badge: 'STATION 10 // EXPEDITION BASECAMP',
              status: 'DAWN AT WATCHTOWER VI ✦',
              statusClass: 'status-live-badge',
              phase: 'open',
              title: 'Outer Watchtower VI · The Canyon Mouth',
              thumb: './assets/thumbnails/whispering_chasm_preview.webp',
              lore: 'The red sandstorm has settled into dawn silence. Hermes is sheltered at Outer Watchtower VI and waiting on the Field Wire.',
              rewards: [],
              btnText: '✦ OPEN CLIFFSIDE WORKSHOP WIRE ➔',
              action: () => {
                if (typeof activateHubView === 'function') activateHubView('view-field-wire');
              }
            };
          }

          if (isChasmDone) {
            return {
              badge: 'STATION 10 // CANYON CLEARED',
              status: 'GORGE CLEARED · MIRAGE SOLVED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Whispering Chasm',
              thumb: './assets/thumbnails/whispering_chasm_preview.webp',
              lore: 'Silvia guided Hermes through the red canyon maze fork by fork until the six stone relics aligned and opened the Oasis Gate.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🗝️', label: 'Passphrase: MIRAGE', desc: 'Collected across six canyon relics' },
                { icon: '📐', label: 'Ledger: [X] + [E] = 17', desc: 'Gate equation & Oasis road opened' }
              ],
              btnText: 'Walk the Canyon Again ➔',
              action: () => (window.openWhisperingChasmModal ? window.openWhisperingChasmModal() : null)
            };
          }

          const isMarchOver = (typeof window.isChasmMarchOver === 'function') ? window.isChasmMarchOver() : true;
          if (!isMarchOver && window.isChasmCamped()) {
            return {
              badge: 'STATION 10 // DESERT PATH',
              status: 'CAMP BY THE NORTH PORTAL ⛺',
              statusClass: 'status-veiled-badge',
              phase: 'locked',
              veiled: true,
              title: 'Camp Below the North Portal',
              thumb: './assets/thumbnails/whispering_chasm_preview.webp',
              lore: 'Hermes has made camp beneath the crimson cliff and rests before entering the canyon. He will call on the Field Wire when ready.',
              rewards: [],
              btnText: '⛺ HERMES IS RESTING AT HIS CAMP',
              btnDisabled: true
            };
          }
          if (!isMarchOver) {
            const isBypassed = localStorage.getItem('order_cairn1_bypassed') === 'true';
            return {
              badge: 'STATION 10 // TREK IN PROGRESS',
              status: 'ON THE ROAD TO THE CANYON ⏳',
              statusClass: 'status-veiled-badge',
              phase: 'locked',
              veiled: true,
              title: isBypassed ? 'Western Shelf Trek · Heading to North Portal' : 'Dry Wash Trek · Heading to North Portal',
              thumb: './assets/thumbnails/whispering_chasm_preview.webp',
              lore: 'Hermes is crossing toward the canyon mouth and will signal on the Field Wire upon arrival.',
              rewards: [],
              countdown: window.getChasmMarchArrivesAt() ? {
                title: 'ARRIVAL AT THE NORTH PORTAL IN',
                ref: 'STATION 10 · ON THE ROAD',
                arrivesAt: window.getChasmMarchArrivesAt(),
                footer: '✦ Hermes will call on the Field Wire the moment he reaches the canyon mouth. ✦',
                skip: typeof window.isAdminTester === 'function' && window.isAdminTester() ? window.skipChasmMarch : null
              } : null,
              btnText: '✦ OPEN FIELD WIRE & CHECK TREK ETA ➔',
              action: () => {
                if (typeof activateHubView === 'function') activateHubView('view-field-wire');
              }
            };
          }

          const briefHeard = typeof window.isChasmBriefHeard === 'function' ? window.isChasmBriefHeard() : true;
          return {
            badge: 'STATION 10 // DESERT PATH',
            status: briefHeard ? 'NORTH PORTAL REACHED · READY ✦' : 'NORTH PORTAL REACHED · HERMES IS CALLING 📻',
            statusClass: 'status-live-badge',
            phase: 'open',
            title: 'The Whispering Chasm',
            thumb: './assets/thumbnails/whispering_chasm_preview.webp',
            lore: briefHeard
              ? 'Hermes stands at the narrow North Portal where towering sandstone walls twist into an ancient maze. Step inside and guide him out.'
              : 'Hermes has reached the narrow North Portal and wants a word on the Field Wire before stepping inside the canyon.',
            rewards: [],
            btnText: briefHeard ? '✦ ENTER THE CANYON WITH HERMES ➔' : '📻 HERMES IS CALLING · OPEN THE FIELD WIRE ➔',
            action: briefHeard
              ? () => (window.openWhisperingChasmModal ? window.openWhisperingChasmModal() : null)
              : () => { if (typeof activateHubView === 'function') activateHubView('view-field-wire'); }
          };
        },
        11: () => {
          const isLexiconDone = localStorage.getItem('order_desert_lexicon_completed') === 'true';

          if (isLexiconDone) {
            return {
              badge: 'STATION 12 // AL-QIBLA BEARING LOCKED',
              status: 'TOWER II LIES 14° NNE ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Desert Lexicon & Al-Qibla',
              thumb: './assets/thumbnails/desert_lexicon_preview.webp',
              lore: 'By moonlight at Camp VII, Silvia decoded the carved steles and locked the Al-Qibla compass toward Tower II, uncovering the raiders’ name: the BC Ashes.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🦅', label: 'Sigil: PHOENIX', desc: 'Key from the nomad steles' },
                { icon: '🧭', label: 'Al-Qibla · 14° NNE', desc: 'Bearing to Tower II & glyph Z' }
              ],
              cinematic: 'night_of_steles',
              btnText: 'Return to the steles of Camp VII ➔',
              action: () => (window.openDesertLexiconModal ? window.openDesertLexiconModal() : null)
            };
          }

          let ruinsWire = {};
          try { ruinsWire = JSON.parse(localStorage.getItem('order_chasm_wire') || '{}') || {}; } catch (e) { ruinsWire = {}; }
          if (ruinsWire.reply2 === undefined && localStorage.getItem('order_salt_playa_completed') !== 'true') {
            return veiledStation({
              station: 12, march: 'lexicon', thumb: './assets/thumbnails/desert_lexicon_preview.webp', etaLabel: 'HERMES REACHES THE RUINS IN',
              walking: 'The road beyond the Salt Playa is still unknown.',
              waiting: 'The road beyond the Salt Playa is still unknown. Guide Hermes across the salt first.'
            });
          }
          if (ruinsWire.reply2 !== undefined) {
            if (!marchOver('lexicon')) {
              return veiledStation({
                station: 12, march: 'lexicon', cinematic: 'road_of_salt', thumb: './assets/thumbnails/desert_lexicon_preview.webp', etaLabel: 'HERMES REACHES THE RUINS IN',
                walking: 'Hermes is walking south through the dunes toward an ancient nomad ruin while darkness falls.',
                waiting: localStorage.getItem('order_salt_playa_completed') === 'true'
                  ? 'Hermes rests on the south shore of the salt. Answer him on the Field Wire before he walks on.'
                  : 'The road beyond the Salt Playa is still unknown. Guide Hermes across the salt first.'
              });
            }
            if (ruinsWire.reply4 === undefined) {
              return {
                badge: 'STATION 12 // DESERT PATH',
                status: 'THE NOMAD RUINS AT DUSK · HERMES IS CALLING 📻',
                statusClass: 'status-live-badge',
                phase: 'open',
                title: 'The Desert Lexicon & Al-Qibla',
                thumb: './assets/thumbnails/desert_lexicon_preview.webp',
                lore: 'Hermes has reached the ruins of Camp VII at sunset and whispers across the Field Wire that riders are nearby.',
                rewards: [],
                btnText: '📻 HERMES IS CALLING · OPEN THE FIELD WIRE ➔',
                action: () => { if (typeof window.activateHubView === 'function') window.activateHubView('view-field-wire'); }
              };
            }
          }

          return {
            badge: 'STATION 12 // DESERT PATH',
            status: 'NOMAD RUINS AT MOONRISE ✦',
            statusClass: 'status-live-badge',
            phase: 'open',
            title: 'The Desert Lexicon & Al-Qibla',
            thumb: './assets/thumbnails/desert_lexicon_preview.webp',
            lore: 'Among the moonlit ruins of Camp VII stand weathered sandstone stelae and an immovable bronze sun compass. Step quietly into the camp.',
            rewards: [],
            btnText: '✦ ENTER THE NOMAD RUINS ➔',
            action: () => (window.openDesertLexiconModal ? window.openDesertLexiconModal() : null)
          };
        },
        12: () => {
          const isClepsydraDone = localStorage.getItem('order_oasis_clepsydra_completed') === 'true';

          if (isClepsydraDone) {
            return {
              badge: 'STATION 13 // EXPEDITION COMPLETE',
              status: 'MIRAGE DISPELLED · SPRING FOUND ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Oasis Clepsydra (4 Wells)',
              thumb: './assets/thumbnails/oasis_clepsydra_preview.webp',
              lore: 'Silvia broke the desert fever mirage, kept Hermes lucid through the four wells, and uncovered a living spring beneath a carved falcon.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🦅', label: 'The Falcon Weight', desc: 'Brass weight & full water skins' },
                { icon: '📐', label: 'Ledger: [P]−[A]=14 · [Q]+[Z]=19', desc: 'Engraved beside the spring' }
              ],
              btnText: 'Review the Balanced Clepsydra ➔',
              action: () => (window.openOasisClepsydraModal ? window.openOasisClepsydraModal() : null)
            };
          }

          if (window.isNextAdventureHeld && window.isNextAdventureHeld()) {
            return {
              badge: 'STATION 13 // DESERT PATH',
              status: 'HERMES IS RESTING AT CAMP VII ⛺',
              statusClass: 'status-veiled-badge',
              phase: 'locked',
              title: 'Station 13 · [ Sealed ]',
              thumb: './assets/thumbnails/oasis_clepsydra_preview.webp',
              veiled: true,
              lore: 'Hermes is resting at Camp VII before crossing the Great Erg. The next stretch opens once he sets out.',
              rewards: [],
              btnText: '⛺ HERMES IS RESTING AT CAMP VII',
              btnDisabled: true
            };
          }
          const thumb13 = './assets/thumbnails/oasis_clepsydra_preview.webp';
          const act1 = localStorage.getItem('order_clepsydra_act1') === 'true';
          const wire5 = (() => { try { return JSON.parse(localStorage.getItem('order_chasm_wire') || '{}'); } catch (e) { return {}; } })();
          const replied = wire5.reply5 !== undefined;
          const started = typeof window.isClepsydraMarchStarted === 'function' && window.isClepsydraMarchStarted();
          const arrived = typeof window.isClepsydraMarchOver === 'function' && window.isClepsydraMarchOver();
          const eta = typeof window.getClepsydraMarchEta === 'function' ? window.getClepsydraMarchEta() : '';
          const tester = typeof window.isAdminTester === 'function' && window.isAdminTester();
          const openWire = () => { if (typeof window.activateHubView === 'function') window.activateHubView('view-field-wire'); };
          const openVisions = () => { if (typeof window.openOasisVisions === 'function') window.openOasisVisions(); };
          if (act1) {
            return {
              badge: 'STATION 13 // DESERT PATH',
              status: 'AT THE CLEPSYDRA ✦',
              statusClass: 'status-live-badge',
              phase: 'open',
              title: 'The Oasis Clepsydra',
              thumb: thumb13,
              lore: 'The four wells have answered across the stone ring, and the dry brass vessel awaits its final measure.',
              rewards: [],
              btnText: '✦ RETURN TO THE CLEPSYDRA ➔',
              action: openVisions
            };
          }
          if (!tester && !started) {
            return {
              badge: 'STATION 13 // DESERT PATH',
              status: 'FIRST LIGHT AT CAMP VII ✦',
              statusClass: 'status-veiled-badge',
              phase: 'locked',
              veiled: localStorage.getItem('order_desert_lexicon_completed') !== 'true',
              title: 'The Oasis Clepsydra',
              thumb: thumb13,
              lore: localStorage.getItem('order_desert_lexicon_completed') === 'true'
                ? 'At dawn Hermes leaves Camp VII along the compass bearing toward the oasis. Open the Field Wire.'
                : 'Deep across the Great Erg lies a quiet desert oasis. Complete Station 12 first.',
              rewards: [],
              btnText: localStorage.getItem('order_desert_lexicon_completed') === 'true' ? 'Open the Field Wire ➔' : '🔒 Complete Station 12 first',
              btnDisabled: localStorage.getItem('order_desert_lexicon_completed') !== 'true',
              action: localStorage.getItem('order_desert_lexicon_completed') === 'true' ? openWire : () => null
            };
          }
          if (!tester && !arrived) {
            return {
              badge: 'STATION 13 // DESERT PATH',
              status: 'CROSSING THE GREAT ERG ⏳',
              statusClass: 'status-veiled-badge',
              phase: 'locked',
              title: 'Station 13 · [ Sealed ]',
              thumb: thumb13,
              veiled: true,
              lore: 'Hermes is crossing the Great Erg beneath the rising sun. Arrival in ' + (eta || 'a few hours') + '.',
              rewards: [],
              btnText: 'HERMES IS CROSSING THE ERG',
              btnDisabled: true
            };
          }
          if (!tester && !replied) {
            return {
              badge: 'STATION 13 // DESERT PATH',
              status: 'NOON AT CAMP VIII · HERMES IS CALLING',
              statusClass: 'status-live-badge',
              phase: 'open',
              title: 'The Oasis Clepsydra',
              thumb: thumb13,
              lore: 'At high noon Hermes has reached a ring of ancient wells at Camp VIII and calls on the Field Wire through the shimmering heat.',
              rewards: [],
              btnText: 'Answer Hermes on the Field Wire ➔',
              action: openWire
            };
          }
          return {
            badge: 'STATION 13 // DESERT PATH',
            status: 'THE HEAT IS SPEAKING ✦',
            statusClass: 'status-live-badge',
            phase: 'open',
            title: 'The Oasis Clepsydra',
            thumb: thumb13,
            lore: 'Beside an ancient sandstone water clock at Camp VIII, four stone wells shimmer in the midday glare. Step into the ring and keep Hermes clear of the mirage.',
            rewards: [],
            btnText: '✦ STAND AT THE FOUR WELLS ➔',
            action: openVisions
          };
        },
        // Station 13B · At the Gates of Tower II (The Sanctuary Servant · Sheet 13A)
        27: () => {
          const thumb = './assets/thumbnails/tower2_gates_preview.webp';
          const open = () => (window.openGatesTowerIIModal ? window.openGatesTowerIIModal() : null);
          const gatesDone = localStorage.getItem('order_gates_scene_completed') === 'true';
          if (gatesDone) {
            return {
              badge: 'TOWER II // THE THRESHOLD',
              status: 'THE FIVE SEALS DEMANDED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'At the Gates of Tower II',
              thumb,
              lore: 'Hermes set the first stone seal into the sandstone arch before the Sanctuary Servant, beginning the survey across the four remaining cairns.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🪨', label: 'Seal of Cairn I Fitted', desc: 'First socket lit in the arch' },
                { icon: '🧭', label: 'Bearing 14° NNE', desc: 'Survey opened across the Erg' }
              ],
              btnText: 'Revisit the Gates of Tower II ➔',
              action: open
            };
          }
          const clepDone = localStorage.getItem('order_oasis_clepsydra_completed') === 'true';
          const tester = typeof window.isAdminTester === 'function' && window.isAdminTester();
          if (clepDone && !tester) {
            if (window.ensureGatesMarch) window.ensureGatesMarch();
            if (!marchOver('gates')) {
              return veiledStation({ station: '13B', march: 'gates', thumb, place: 'The Gates of Tower II',
                walking: 'Hermes left Camp VIII with full skins and walks north-north-east toward the red cliff of Tower II.' });
            }
          }
          const isOpen = clepDone || tester;
          return {
            badge: 'TOWER II // AT THE GATES',
            status: isOpen ? 'HERMES AT THE GATES ✦' : 'LOCKED · AFTER STATION 13',
            statusClass: isOpen ? 'status-live-badge' : 'status-veiled-badge',
            phase: isOpen ? 'open' : 'locked',
            veiled: !isOpen,
            title: 'At the Gates of Tower II',
            thumb,
            lore: isOpen
              ? 'At last light Hermes stands before the monumental bronze gates carved into the sandstone cliff, where a robed watcher waits beside the portico.'
              : 'The monumental cliff gates of the Sandstone Sanctuary rise far to the north-north-east beyond Station 13.',
            rewards: [],
            btnText: isOpen ? '✦ STAND AT THE GATES ➔' : '🔒 Complete Station 13 first',
            btnDisabled: !isOpen,
            action: isOpen ? open : () => null
          };
        },
        // Station 14 · The Sun Monolith & Cairn II (node id 23: 15–17 are aliases)
        23: () => {
          const thumb = './assets/thumbnails/sun_monolith_preview.webp';
          const open = () => (window.openSunMonolithModal ? window.openSunMonolithModal() : null);
          if (localStorage.getItem('order_sun_monolith_completed') === 'true') {
            return {
              badge: 'STATION 14 // CAIRN II AWAKE',
              status: 'SEAL OF CAIRN II SECURED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Sun Monolith & Cairn II',
              thumb,
              lore: 'Silvia turned the sundial shadow across the founders’ marks until Cairn II opened, revealing its sandstone seal and cipher clue.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🪨', label: 'The Seal of Cairn II', desc: 'Second of the five seals' },
                { icon: '📐', label: 'Ledger: [D]+[F]=24 · [C]−[T]=8', desc: 'Carved inside the niche lid' }
              ],
              btnText: 'Review the Sun Monolith ➔',
              action: open
            };
          }
          if (!marchOver('monolith')) {
            return veiledStation({ station: 14, march: 'monolith', thumb, place: 'The Sun Monolith',
              walking: 'Hermes is crossing the Great Erg toward the high north-eastern ridge.' });
          }
          const eta = typeof window.getMonolithMarchEta === 'function' ? window.getMonolithMarchEta() : '';
          const arrived = (typeof window.isMonolithMarchOver === 'function' && window.isMonolithMarchOver()) || (typeof window.isAdminTester === 'function' && window.isAdminTester());
          return {
            badge: 'STATION 14 // DESERT PATH',
            status: arrived ? 'THE RIDGE OF THE SUN REACHED ✦' : (eta ? 'CROSSING THE GREAT ERG ⏳' : 'NORTH-NORTH-EAST OF TOWER II ✦'),
            statusClass: arrived ? 'status-live-badge' : 'status-veiled-badge',
            phase: arrived ? 'open' : 'locked',
            veiled: !arrived,
            title: 'The Sun Monolith & Cairn II',
            thumb,
            lore: arrived
              ? 'High on the north-eastern ridge stands a slender sandstone obelisk casting its long shadow across an inlaid desert sundial. Approach the monolith.'
              : (eta
                ? 'Hermes is crossing the Great Erg from the gates of Tower II toward the Sun Monolith. Arrival in ' + eta + '.'
                : 'The road north-north-east from the gates of Tower II leads toward the Sun Monolith once Hermes sets out on the wire.'),
            rewards: [],
            btnText: arrived ? '✦ WAKE THE SUN MONOLITH ➔' : '🔒 Hermes is on his way',
            btnDisabled: !arrived,
            action: arrived ? open : () => null
          };
        },
        // Station 15 · The Sandstone Labyrinth & Cairn III (node id 24)
        24: () => {
          const thumb = './assets/thumbnails/sandstone_labyrinth_preview.webp';
          const open = () => (window.openLabyrinthModal ? window.openLabyrinthModal() : null);
          if (localStorage.getItem('order_sandstone_labyrinth_completed') === 'true') {
            return {
              badge: 'STATION 15 // CAIRN III OPEN',
              status: 'SEAL OF CAIRN III SECURED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Sandstone Labyrinth & Cairn III',
              thumb,
              lore: 'Silvia turned the copper plate of Cairn III and guided Hermes safely through the shadowed arches past the BC Ashes.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🪨', label: 'The Seal of Cairn III', desc: 'Third of the five seals' },
                { icon: '📐', label: 'Ledger: [W]+[A]=26 · [N]−[E]=9', desc: 'Carved under the copper plate' }
              ],
              btnText: 'Review the Sandstone Labyrinth ➔',
              action: open
            };
          }
          if (!marchOver('labyrinth')) {
            return veiledStation({ station: 15, march: 'labyrinth', thumb,
              walking: 'Hermes is walking south along the stone shelves away from the riders’ trail.' });
          }
          const eta = typeof window.getLabyrinthMarchEta === 'function' ? window.getLabyrinthMarchEta() : '';
          const arrived = (typeof window.isLabyrinthMarchOver === 'function' && window.isLabyrinthMarchOver()) || (typeof window.isAdminTester === 'function' && window.isAdminTester());
          return {
            badge: 'STATION 15 // DESERT PATH',
            status: arrived ? 'CAIRN III REACHED ✦' : (eta ? 'HERMES ON THE ROAD ⏳' : 'BEYOND THE ARCHES ✦'),
            statusClass: arrived ? 'status-live-badge' : 'status-veiled-badge',
            phase: arrived ? 'open' : 'locked',
            veiled: !arrived,
            title: 'The Sandstone Labyrinth & Cairn III',
            thumb,
            lore: arrived
              ? 'Carved beneath the canyon wind arches lies a deep sandstone maze where the raiders’ torches flicker through the corridors. Step inside carefully.'
              : (eta
                ? 'Hermes is walking down from the ridge toward the Sandstone Labyrinth. Arrival in ' + eta + '.'
                : 'Hermes rests beneath the Sun Monolith and will signal on the Field Wire at first light.'),
            rewards: [],
            btnText: arrived ? '✦ ENTER THE LABYRINTH ➔' : '🔒 Hermes is on his way',
            btnDisabled: !arrived,
            action: arrived ? open : () => null
          };
        },
        // Station 16 · Cairn IV, Sentry of the Canyon (node id 25)
        25: () => {
          const thumb = './assets/thumbnails/cairn_iv_preview.webp';
          const open = () => (window.openCairnFourModal ? window.openCairnFourModal() : null);
          if (localStorage.getItem('order_cairn_iv_completed') === 'true') {
            return {
              badge: 'STATION 16 // THE PILLARS SANG',
              status: 'SEAL OF CAIRN IV SECURED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'Cairn IV · Sentry of the Canyon',
              thumb,
              lore: 'Silvia answered the singing canyon pillars at the Sentinel Mesa, opening the founders’ chamber to claim the fourth seal and Tuning Pebble.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🪨', label: 'The Seal of Cairn IV', desc: 'Fourth seal & Tuning Pebble' },
                { icon: '📐', label: 'Ledger: [U]+[Z]=9 · [S]+[U]=17', desc: 'Engraved on the bronze reed' }
              ],
              btnText: 'Review the Song of the Pillars ➔',
              action: open
            };
          }
          if (!marchOver('cairnFour')) {
            return veiledStation({ station: 16, march: 'cairnFour', thumb, place: 'Cairn IV · Sentry of the Canyon',
              walking: 'Hermes walks the desert hardpan by night beneath the mesas.' });
          }
          const eta = typeof window.getCairnFourMarchEta === 'function' ? window.getCairnFourMarchEta() : '';
          const arrived = (typeof window.isCairnFourMarchOver === 'function' && window.isCairnFourMarchOver()) || (typeof window.isAdminTester === 'function' && window.isAdminTester());
          return {
            badge: 'STATION 16 // DESERT PATH',
            status: arrived ? 'CAIRN IV REACHED ✦' : (eta ? 'CROSSING THE HARDPAN ⏳' : 'THE SOUTHERN MOUTH OF THE GORGE ✦'),
            statusClass: arrived ? 'status-live-badge' : 'status-veiled-badge',
            phase: arrived ? 'open' : 'locked',
            veiled: !arrived,
            title: 'Cairn IV · Sentry of the Canyon',
            thumb,
            lore: arrived
              ? 'At the southern mouth of the gorge beneath Sentinel Mesa, wind echoes through two tall canyon pillars beside a stone watch-cairn. Approach the sentry.'
              : (eta
                ? 'Hermes is crossing the hardpan toward the Sentinel Mesa. Arrival in ' + eta + '.'
                : 'Far to the south-west stands Cairn IV beneath Sentinel Mesa. Hermes awaits your word on the wire.'),
            rewards: [],
            btnText: arrived ? '✦ WAKE THE SENTRY ➔' : '🔒 Hermes is on his way',
            btnDisabled: !arrived,
            action: arrived ? open : () => null
          };
        },
        // Station 17 · The Arch of the Solstice & Cairn V (node id 26)
        26: () => {
          const thumb = './assets/thumbnails/solstice_arch_preview.webp';
          const open = () => (window.openSolsticeModal ? window.openSolsticeModal() : null);
          if (localStorage.getItem('order_arch_solstice_completed') === 'true') {
            return {
              badge: 'STATION 17 // THE LAST SEAL',
              status: 'SEAL OF CAIRN V SECURED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Arch of the Solstice & Cairn V',
              thumb,
              lore: 'Silvia aligned the mirrors of the Solar Altar and exchanged a distant night signal with Tower II just before smoke rose over the Sanctuary.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🪨', label: 'The Seal of Cairn V', desc: 'Fifth seal & Signal Mirror' },
                { icon: '📐', label: 'Ledger: [Y]−[O]=2 · [L]+[G]=23', desc: 'Spelled in light from Tower II' }
              ],
              btnText: 'Review the Arch of the Solstice ➔',
              action: open
            };
          }
          if (!marchOver('solstice')) {
            return veiledStation({ station: 17, march: 'solstice', thumb,
              walking: 'Hermes is walking east through the night dunes without rest.' });
          }
          const eta = typeof window.getSolsticeMarchEta === 'function' ? window.getSolsticeMarchEta() : '';
          const arrived = (typeof window.isSolsticeMarchOver === 'function' && window.isSolsticeMarchOver()) || (typeof window.isAdminTester === 'function' && window.isAdminTester());
          return {
            badge: 'STATION 17 // DESERT PATH',
            status: arrived ? 'THE ARCH REACHED ✦' : (eta ? 'WALKING EAST ⏳' : 'UNDER THE ARCH ✦'),
            statusClass: arrived ? 'status-live-badge' : 'status-veiled-badge',
            phase: arrived ? 'open' : 'locked',
            veiled: !arrived,
            title: 'The Arch of the Solstice & Cairn V',
            thumb,
            lore: arrived
              ? 'Beyond a soaring red-sandstone canyon arch lies a quiet solar courtyard watched over by the fifth cairn. Step under the arch.'
              : (eta
                ? 'Hermes is walking east across the dunes toward Cairn V. Arrival in ' + eta + '.'
                : 'Near the Sanctuary stands the Arch of the Solstice. Hermes awaits your word on the Field Wire.'),
            rewards: [],
            btnText: arrived ? '✦ ENTER THE COURTYARD ➔' : '🔒 Hermes is on his way',
            btnDisabled: !arrived,
            action: arrived ? open : () => null
          };
        },
        // Station 18 · The Polybius Stele · Tower II in Flames (node id 13)
        13: () => {
          const open = () => (window.openSteleModal ? window.openSteleModal() : null);
          if (localStorage.getItem('order_polybius_stele_completed') === 'true') {
            return {
              badge: 'STATION 18 // THE SERVANT LIVES',
              status: 'THE WELL OPENED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Polybius Stele · Tower II',
              thumb: './assets/thumbnails/polybius_stele_preview.webp',
              lore: 'Silvia answered the trapped Servant through the stele and guided Hermes safely across the burning atrium to open the inner hatch.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🗝️', label: "The Servant's Key", desc: 'Bronze key & 348° NNW bearing' },
                { icon: '🧮', label: 'Ledger: [H]−[U]=16 · [M]+[T]=25', desc: 'Two new sanctuary equations' }
              ],
              btnText: 'Revisit the Atrium ➔',
              action: open
            };
          }
          if (!marchOver('stele')) {
            return veiledStation({ station: 18, march: 'stele', thumb: './assets/thumbnails/polybius_stele_preview.webp',
              walking: 'Hermes follows a dry bed through the dunes toward rising smoke on the horizon.' });
          }
          const eta = typeof window.getSteleMarchEta === 'function' ? window.getSteleMarchEta() : '';
          const arrived = (typeof window.isSteleMarchOver === 'function' && window.isSteleMarchOver()) || (typeof window.isAdminTester === 'function' && window.isAdminTester());
          return {
            badge: 'STATION 18 // DESERT PATH',
            status: arrived ? 'TOWER II IS BURNING ✦' : (eta ? 'WALKING TOWARD THE SMOKE ⏳' : 'WATCHING THE SMOKE ✦'),
            statusClass: arrived ? 'status-live-badge' : 'status-veiled-badge',
            phase: arrived ? 'open' : 'locked',
            veiled: !arrived,
            title: 'The Polybius Stele · Tower II',
            thumb: './assets/thumbnails/polybius_stele_preview.webp',
            lore: arrived
              ? 'Smoke fills the Sandstone Sanctuary while someone knocks faintly beneath the atrium floor. Step into the smoke beside the ancient stele.'
              : (eta
                ? 'Hermes is following the dry wash toward the smoke over the Sanctuary. Arrival in ' + eta + '.'
                : 'Smoke rises over Tower II. Answer Hermes on the Field Wire before he sets out.'),
            rewards: [],
            btnText: arrived ? '✦ ENTER THE ATRIUM ➔' : '🔒 Hermes is on his way',
            btnDisabled: !arrived,
            action: arrived ? open : () => null
          };
        },
        // Stage Path · the nine rooms of Tower III (nodes 40–48). A built room replaces its card in STAGE_CARDS.
        ...(() => {
          const cards = {};
          const rooms = [
            [40, 20, 'The Gate of a Thousand Masks', '19B', 'A threshold of carved faces guards the entrance to Tower III.'],
            [41, 21, 'The Camera Obscura', '20A', 'A darkened optical chamber high inside the theatre walls.'],
            [42, 22, 'The Whispering Gallery', '20B', 'A curved stone rotunda where faint voices carry across the dark.'],
            [43, 23, 'The Automaton Orchestra', '21B', 'A gilded alcove where three silent clockwork musicians wait.'],
            [44, 24, 'The Fly Tower', '22A', 'The high timber rigging loft suspended above the opera stage.'],
            [45, 25, 'The Shadow Theatre', '23A', 'An intimate candlelit playhouse built for light and silhouette.'],
            [46, 26, 'The Hall of Mirrors', '24A', 'A silvered Venetian corridor where reflections stretch without end.'],
            [47, 27, 'The Kaleidoscope Lantern', '25A', 'A high circular gallery crowned by a suspended prism lantern.'],
            [48, 28, 'The Stage of the Mirror Speaker', '26A', 'The grand upper stage of Tower III, where the great mirror waits.']
          ];
          rooms.forEach(([node, station, room, sheet, teaser], i) => {
            cards[node] = () => {
              const card = roomCard();
              // The rooms are played in order: a room whose earlier rooms are not all won stays shut (stage-pause.js, before)
              const first = window.EclipseStagePause && window.EclipseStagePause.before ? window.EclipseStagePause.before(node) : null;
              if (first) {
                const testerNow = typeof window.isAdminTester === 'function' && window.isAdminTester();
                return Object.assign({}, card, {
                  status: 'LOCKED · AFTER STATION ' + first.station,
                  statusClass: 'status-veiled-badge',
                  phase: 'locked',
                  veiled: true,
                  rewards: [],
                  lore: teaser + ' Unlocks once Station ' + first.station + ', ' + first.room + ', is complete.',
                  btnText: testerNow ? '⏩ Tester: open it now' : '🔒 Complete Station ' + first.station + ' first',
                  btnDisabled: !testerNow,
                  action: testerNow && card.action ? card.action : () => null
                });
              }
              // A pause after the last fragment (hub/js/stage-pause.js): the door stays shut until its hour
              const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(node) : '';
              const tester = typeof window.isAdminTester === 'function' && window.isAdminTester();
              // Then the seal on its sheet (hub/js/sheet-seals.js): the QR on the game face is the key of the room
              const face = !wait && window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(node) : '';
              if (face) {
                const sealPage = window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(node) : 'its page in your journal';
                return Object.assign({}, card, {
                  status: 'SEAL REQUIRED ✦',
                  statusClass: 'status-live-badge',
                  phase: 'open',
                  veiled: false,
                  rewards: [],
                  lore: teaser + ' Scan the seal printed on ' + sealPage + ' to open the door.',
                  btnText: tester ? '⏩ Tester: open it now' : '🔒 Scan seal on ' + sealPage,
                  btnDisabled: !tester,
                  action: tester ? () => { window.EclipseSheetSeals.skip(node); return card.action ? card.action() : null; } : () => null
                });
              }
              if (!wait) return card;
              return Object.assign({}, card, {
                status: 'INTERVAL · OPENS IN ' + wait.toUpperCase() + ' ✦',
                statusClass: 'status-veiled-badge',
                phase: 'locked',
                veiled: true,
                rewards: [],
                lore: teaser + ' The candles of Tower III are burning down; the door opens in ' + wait + '.',
                btnText: tester ? '⏩ Tester: open it now' : '🔒 Opens in ' + wait,
                btnDisabled: !tester,
                action: tester ? () => { window.EclipseStagePause.skip(node); return card.action ? card.action() : null; } : () => null
              });
            };
            const roomCard = () => {
              const builtCard = window.STAGE_CARDS && window.STAGE_CARDS[node];
              if (typeof builtCard === 'function') {
                const built = builtCard();
                if (built && !built.btnDisabled && typeof (window.STAGE_OPENERS || {})[node] === 'function') {
                  return Object.assign({}, built, { action: () => window.STAGE_OPENERS[node]() });
                }
                return built;
              }
              const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][i];
              // the room's own script has not registered its card yet (the Hub is still starting): a room already won says so
              const entry = window.StageMirror && Array.isArray(window.StageMirror.stations) ? window.StageMirror.stations.find((r) => r.node === node) : null;
              if (entry && localStorage.getItem(entry.flag) === 'true') {
                return {
                  badge: 'STATION ' + station + ' // STAGE PATH',
                  status: 'COMPLETED ✓',
                  statusClass: 'status-done-badge',
                  phase: 'done',
                  title: room,
                  thumb: './assets/thumbnails/stage_mirror_preview.webp',
                  lore: teaser + ' Completed: Fragment ' + roman + ' has been restored to the mirror.',
                  rewardsTitle: 'REWARDS EARNED',
                  rewards: [
                    { icon: '🪞', label: 'Fragment ' + roman, desc: 'Piece ' + roman + ' of the mirror of Tower III' }
                  ],
                  btnText: 'The room is still being set…',
                  btnDisabled: true,
                  action: () => null
                };
              }
              return {
                badge: 'STATION ' + station + ' // STAGE PATH',
                status: 'LOCKED · NOT YET OPEN',
                statusClass: 'status-veiled-badge',
                phase: 'locked',
                veiled: true,
                title: room,
                thumb: './assets/thumbnails/stage_mirror_preview.webp',
                lore: teaser + ' Still closed.',
                rewards: [],
                btnText: '🔒 The door is still closed',
                btnDisabled: true,
                action: () => null
              };
            };
          });
          return cards;
        })(),
        // Refresh initial inspector card once downstream station scripts (s20-s32) finish registering STAGE_CARDS / PEAK_CARDS
        ...((() => {
          const refreshBootCard = () => {
            if (window.__inspNodeId != null && document.body && document.body.getAttribute('data-active-view') === 'view-trail' && typeof window.selectMapNode === 'function') {
              try { window.selectMapNode(window.__inspNodeId, false, true); } catch (e) {}
            }
          };
          if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', refreshBootCard, { once: true });
          else setTimeout(refreshBootCard, 0);
          return {};
        })()),
        // Tower I, the return · Stations 29–31 and the last door (nodes 49–52; assets/js/tower-dome.js). A built room adds to its card through PEAK_CARDS.
        ...(() => {
          const cards = {};
          const teasers = {
            49: ['27A', 'The Cold Dome', 'Hermes’s frosted alpine observatory dome, dark and silent since 1971.', './assets/thumbnails/cold_dome_preview.webp'],
            50: ['28A', 'The Burnt Chart', 'The timber chart room beneath the dome, waiting in quiet lamplight.', './assets/thumbnails/burnt_chart_preview.webp'],
            51: ['28A', 'The Alignment', 'The snow-dusted roof terrace of Tower I beneath the alpine stars.', './assets/thumbnails/alignment_preview.webp'],
            52: ['28B', 'The Fourth Door', 'A hidden threshold waiting somewhere in the snowy alpine gorge.', './assets/thumbnails/fourth_door_preview.webp']
          };
          (window.TowerDome ? window.TowerDome.rooms : []).forEach((room) => {
            const node = room.node;
            cards[node] = () => {
              const D = window.TowerDome, s = D.state(node), t = teasers[node];
              const tester = typeof window.isAdminTester === 'function' && window.isAdminTester();
              const built = window.PEAK_CARDS && typeof window.PEAK_CARDS[node] === 'function' ? (window.PEAK_CARDS[node]() || {}) : {};
              const open = () => (typeof (window.PEAK_OPENERS || {})[node] === 'function' ? window.PEAK_OPENERS[node]() : (window.showDesertToast && window.showDesertToast(room.room + ': Hermes has not reached it yet.')));
              const isWon = s === 'won';
              const isOpen = s === 'open';
              const isVeiled = s === 'shut' || s === 'climb' || s === 'watch';
              const card = {
                badge: (room.station ? 'STATION ' + room.station : 'THE LAST DOOR') + ' // THE RETURN',
                status: isWon ? (built.status || 'COMPLETED ✓') : D.line(room).toUpperCase() + (s === 'shut' ? '' : ' ✦'),
                statusClass: isWon ? 'status-done-badge' : (isOpen || s === 'seal' ? 'status-live-badge' : 'status-veiled-badge'),
                phase: isWon ? 'done' : (isOpen || s === 'seal' ? 'open' : 'locked'),
                veiled: isVeiled,
                title: built.title || room.room,
                thumb: built.thumb || t[3] || './assets/thumbnails/chronicle_station8_locked.webp',
                lore: isWon ? (built.note || t[2]) : isOpen ? (built.preview || t[2]) : (built.lockedLore || t[2]),
                rewardsTitle: isWon ? (built.rewardsTitle || 'REWARDS EARNED') : '',
                rewards: isWon ? (built.rewards || []) : [],
                btnText: isWon ? 'Revisit ➔' : isOpen ? '✦ ENTER ➔' : '🔒 ' + D.line(room),
                btnDisabled: !(isWon || isOpen),
                action: isWon || isOpen ? open : () => null
              };
              if (tester && card.btnDisabled) {
                card.btnText = '⏩ Tester: open it now'; card.btnDisabled = false;
                card.action = () => { if (window.EclipsePeakWatch) window.EclipsePeakWatch.skip(node); if (window.EclipseSheetSeals && window.EclipseSheetSeals.skip) window.EclipseSheetSeals.skip(node); return open(); };
              }
              if (s === 'seal') card.lore = (built.preview || t[2]) + ' Scan the seal printed on “' + t[1] + '” to enter.';
              if (s === 'watch') card.lore = (built.lockedLore || t[2]) + (node === 49 ? ' Hermes and Aurelia are climbing the Chasm Pass: arrival in ' : ' Watch ends in ') + (window.EclipsePeakWatch ? window.EclipsePeakWatch.opensIn(node) : '') + '.';
              if (s === 'climb' && built.note) card.lore = built.note;
              return card;
            };
          });
          return cards;
        })(),
        // Station 19 · The Oracle's Horizon (node id 14)
        14: () => {
          const open = () => (window.openOracleModal ? window.openOracleModal() : null);
          if (localStorage.getItem('order_oracle_horizon_completed') === 'true') {
            return {
              badge: 'STATION 19 // THE FIRST TRUTH',
              status: 'THE ORACLE REMEMBERS ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: "The Oracle's Horizon",
              thumb: './assets/thumbnails/oracle_horizon_preview.webp',
              lore: 'Silvia sealed the horizon and weighed three words on the Oracle’s balance, uncovering the first truth—the WHEN—as Aurelia lifted her veil.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '📅', label: 'The WHEN', desc: '18 – 20 December' },
                { icon: '🧮', label: 'Ledger: I, J · [I]+[E]=12', desc: 'Two glyphs & gilded star earned' }
              ],
              btnText: 'Revisit the Inner Chamber ➔',
              action: open
            };
          }
          const seals = [1, 2, 3, 4, 5].filter((i) => localStorage.getItem('order_seal_cairn_' + i) === 'true').length;
          const tester = typeof window.isAdminTester === 'function' && window.isAdminTester();
          const steleDone = localStorage.getItem('order_polybius_stele_completed') === 'true';
          if (!steleDone && !tester) {
            return {
              badge: 'STATION 19 // TOWER II · THE ORACLE',
              status: 'LOCKED · AFTER STATION 18',
              statusClass: 'status-veiled-badge',
              phase: 'locked',
              veiled: true,
              title: "The Oracle's Horizon",
              thumb: './assets/thumbnails/oracle_horizon_preview.webp',
              lore: 'Deep within the Sandstone Sanctuary waits the inner stair of the Oracle. Unlocks after Station 18.',
              rewards: [],
              btnText: '🔒 Complete Station 18 first',
              btnDisabled: true,
              action: () => null
            };
          }
          const ready = steleDone && seals === 5 && typeof window.isOracleStairOver === 'function' && window.isOracleStairOver();
          const arrived = ready || tester;
          const fourSeals = steleDone && seals < 5 && !tester;
          return {
            badge: 'STATION 19 // TOWER II · THE ORACLE',
            status: arrived ? 'THE INNER STAIR ✦' : (fourSeals ? 'FOUR SEALS OF FIVE ✦' : 'HERMES WAITS AT DAWN ⏳'),
            statusClass: arrived || fourSeals ? 'status-live-badge' : 'status-veiled-badge',
            phase: arrived || fourSeals ? 'open' : 'locked',
            veiled: !arrived && !fourSeals,
            title: "The Oracle's Horizon",
            thumb: './assets/thumbnails/oracle_horizon_preview.webp',
            lore: arrived
              ? 'At the foot of Tower II’s inner stair stands a bronze door carved with the desert horizon. Descend into the stillness before the Oracle.'
              : (fourSeals
                ? "'She receives no one until the five seals are home.' One seal still sleeps beside Wadi al-Hajar; the Servant will show you back."
                : 'Hermes waits for dawn at the head of the inner stair and will call you on the Field Wire before descending.'),
            rewards: [],
            btnText: arrived ? '✦ DESCEND THE INNER STAIR ➔' : (fourSeals ? 'Speak with the Servant ➔' : '🔒 The door is still closed'),
            btnDisabled: !arrived && !fourSeals,
            action: (arrived || fourSeals) ? open : () => null
          };
        },
        21: () => {
          const isPlayaDone = localStorage.getItem('order_salt_playa_completed') === 'true';
          if (isPlayaDone) {
            return {
              badge: 'STATION 11 // BASIN CROSSED',
              status: 'SALT CRUST CROSSED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'The Salt Playa (Dry Basin)',
              thumb: './assets/thumbnails/salt_playa_preview.webp',
              lore: 'Silvia guided Hermes safely across seven crystalline slabs to the south shore, unlocking the Salt Sump plates and recovering glyph Q.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🗝️', label: 'Keyword: CRYSTAL', desc: 'Safe crossing across the basin' },
                { icon: '🔣', label: 'New Glyph: Q', desc: 'Line of the Shore & Nomad road' }
              ],
              cinematic: 'road_of_salt',
              btnText: 'Review the Crossing ➔',
              action: () => (window.openSaltPlayaModal ? window.openSaltPlayaModal() : null)
            };
          }

          if (window.EclipseMarches && window.EclipseMarches.playa.camped()) {
            return {
              badge: 'STATION 11 // DESERT PATH',
              status: 'CAMP AT THE EDGE OF THE SALT ⛺',
              statusClass: 'status-veiled-badge',
              phase: 'locked',
              title: 'Camp at the Edge of the Salt',
              thumb: './assets/thumbnails/salt_playa_preview.webp',
              veiled: true,
              lore: 'Hermes has made camp at first light beside the white salt flats and is testing the crust before stepping out.',
              rewards: [],
              btnText: '⛺ HERMES IS TESTING THE CRUST',
              btnDisabled: true
            };
          }
          if (!marchOver('playa')) {
            return veiledStation({
              station: 11, march: 'playa', thumb: './assets/thumbnails/salt_playa_preview.webp', etaLabel: 'FIRST LIGHT IN',
              walking: 'Hermes rests outside the canyon gate until first light, when the next stretch opens.',
              waiting: localStorage.getItem('order_whispering_chasm_completed') === 'true'
                ? 'Hermes is calling from the Oasis Gate. Open the Field Wire to hear him.'
                : 'The road beyond the Whispering Chasm is still unknown. Guide Hermes through the canyon first.'
            });
          }
          let edgeHeard = false;
          try { edgeHeard = (JSON.parse(localStorage.getItem('order_chasm_wire') || '{}') || {}).reply2 !== undefined; } catch (e) { edgeHeard = false; }
          return {
            badge: 'STATION 11 // DESERT PATH',
            status: edgeHeard ? 'FIRST LIGHT ON THE SALT ✦' : 'FIRST LIGHT ON THE SALT · HERMES IS CALLING 📻',
            statusClass: 'status-live-badge',
            phase: 'open',
            title: 'The Salt Playa (Dry Basin)',
            thumb: './assets/thumbnails/salt_playa_preview.webp',
            lore: edgeHeard
              ? 'South of the Oasis Gate stretches a blinding white salt flat broken by mirrored brine pools. Guide Hermes safely across to the southern shore.'
              : 'Hermes waits at the northern edge of the salt beside an old surveyor’s tripod and calls on the Field Wire before stepping onto the crust.',
            rewards: [],
            btnText: edgeHeard ? '✦ STEP ONTO THE SALT WITH HERMES ➔' : '📻 HERMES IS CALLING · OPEN THE FIELD WIRE ➔',
            action: edgeHeard
              ? () => (window.openSaltPlayaModal ? window.openSaltPlayaModal() : null)
              : () => { if (typeof window.activateHubView === 'function') window.activateHubView('view-field-wire'); }
          };
        },
        22: () => {
          const openChat = () => { if (typeof window.activateHubView === 'function') window.activateHubView('view-field-wire'); };
          const cairnDone = localStorage.getItem('order_cairn1_completed') === 'true';
          const isBypassed = localStorage.getItem('order_cairn1_bypassed') === 'true';
          const isLockedTemp = localStorage.getItem('order_cairn1_locked_until_3_cairns') === 'true';
          const found = cairnDone || (!isBypassed && parseInt(localStorage.getItem('order_dawn_step') || '0', 10) >= 2);
          if (cairnDone) {
            return {
              badge: 'CAIRN I // THE WASH RIVER MARKER',
              status: 'SEAL SECURED ✓',
              statusClass: 'status-done-badge',
              phase: 'done',
              title: 'Cairn I · The Wash River Marker',
              thumb: './assets/chat/sketch_cairn_one.webp',
              lore: 'Silvia shifted the four river stones across the ancient slab foundations, uncovering the sandstone Seal of Cairn I hidden in its base.',
              rewardsTitle: 'REWARDS EARNED',
              rewards: [
                { icon: '🪨', label: 'Seal of Cairn I', desc: 'Safe in Hermes’s satchel' },
                { icon: '🚪', label: 'Canyon Way Open', desc: 'Road toward the North Portal' }
              ],
              btnText: 'Review the River Stones ➔',
              action: () => (window.openCairnOneModal ? window.openCairnOneModal() : null)
            };
          }
          if (isBypassed) {
            return {
              badge: 'WADI AL-HAJAR // DRY RIVER',
              status: isLockedTemp ? 'PATH BARRED · ?' : 'LEFT UNDISTURBED · ?',
              statusClass: 'status-veiled-badge',
              phase: isLockedTemp ? 'locked' : 'open',
              veiled: isLockedTemp,
              title: 'Wadi al-Hajar · The Dry River',
              thumb: './assets/chat/sketch_dry_wash.webp',
              lore: isLockedTemp
                ? 'The Servant has temporarily barred the bend of Wadi al-Hajar until further desert cairn seals are recovered.'
                : 'A quiet bend in the dry river left untouched when you guided Hermes straight toward the canyon.',
              rewards: [],
              btnText: isLockedTemp ? '🔒 Locked by the Servant of Tower II' : '💬 Review Notes in Workshop ➔',
              btnDisabled: isLockedTemp,
              action: isLockedTemp ? () => { if (typeof window.showDesertToast === 'function') window.showDesertToast('The path to Cairn I is temporarily closed until you hold 2–3 other cairn seals.'); } : openChat
            };
          }
          if (found) {
            return {
              badge: 'WADI AL-HAJAR // THE RIVER STONES',
              status: 'RIVER STONES FOUND ✦',
              statusClass: 'status-live-badge',
              phase: 'open',
              title: 'The River Stones · Wadi al-Hajar',
              thumb: './assets/chat/sketch_cairn_one.webp',
              lore: 'Half-buried in the silt of the dry river rests an ancient stone marker slab bearing four heavy river stones. Step down to inspect the slab.',
              rewards: [],
              btnText: '✦ GUIDE HERMES AT THE STONES ➔',
              action: () => (window.openCairnOneModal ? window.openCairnOneModal() : null)
            };
          }
          return {
            badge: 'WADI AL-HAJAR // THE DRY RIVER',
            status: 'HERMES FOLLOWS A HUNCH ✦',
            statusClass: 'status-live-badge',
            phase: 'open',
            title: 'The Dry River · Wadi al-Hajar',
            thumb: './assets/chat/sketch_dry_wash.webp',
            lore: 'Hermes walks south along the dry riverbed on a quiet hunch. Keep the Field Wire open to see what awaits.',
            rewards: [],
            btnText: '💬 Back to the Cliffside Workshop ➔',
            action: openChat
          };
        },
        15: () => nodesData[10](),
        16: () => nodesData[12](),
        17: () => nodesData[14]()
      };

      const inspBadge = document.getElementById('insp-badge');
      const inspStatus = document.getElementById('insp-status');
      const inspTitle = document.getElementById('insp-title');
      const inspLore = document.getElementById('insp-lore');
      const inspThumb = document.getElementById('insp-thumb-img');
      const inspBtn = document.getElementById('insp-btn-primary');
      const inspBtnReplay = document.getElementById('insp-btn-replay');
      const inspBtnReset = document.getElementById('insp-btn-reset');
      const inspRelicsBox = document.getElementById('insp-relics-box');
      const inspRelicsChips = document.getElementById('insp-relics-chips');

      let thumbLightboxEls = null;
      let thumbLightboxReturnFocus = null;

      function closeThumbLightbox(quiet = false) {
        if (!thumbLightboxEls || thumbLightboxEls.overlay.hidden) return;
        if (!quiet && sfx && typeof sfx.playMechanicalClick === 'function') sfx.playMechanicalClick();
        thumbLightboxEls.overlay.hidden = true;
        thumbLightboxEls.overlay.classList.remove('is-open');
        if (thumbLightboxReturnFocus && typeof thumbLightboxReturnFocus.focus === 'function') {
          thumbLightboxReturnFocus.focus();
        }
        thumbLightboxReturnFocus = null;
      }

      function ensureThumbLightbox() {
        if (thumbLightboxEls) return thumbLightboxEls;
        const overlay = document.createElement('div');
        overlay.className = 'thumb-lightbox-overlay';
        overlay.id = 'thumb-lightbox-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'thumb-lightbox-title');
        overlay.hidden = true;
        overlay.innerHTML = `
          <div class="thumb-lightbox-frame">
            <button type="button" class="thumb-lightbox-close" id="btn-close-thumb-lightbox" aria-label="Close preview" title="Close (Esc)">✕</button>
            <div class="thumb-lightbox-mat">
              <img id="thumb-lightbox-img" alt="">
            </div>
            <div class="thumb-lightbox-caption">
              <span class="thumb-lightbox-badge" id="thumb-lightbox-badge"></span>
              <strong class="thumb-lightbox-title" id="thumb-lightbox-title"></strong>
            </div>
          </div>
        `;
        document.body.appendChild(overlay);
        const img = overlay.querySelector('#thumb-lightbox-img');
        const badge = overlay.querySelector('#thumb-lightbox-badge');
        const title = overlay.querySelector('#thumb-lightbox-title');
        const closeBtn = overlay.querySelector('#btn-close-thumb-lightbox');
        closeBtn.addEventListener('click', () => closeThumbLightbox());
        overlay.addEventListener('click', (e) => {
          if (e.target === overlay) closeThumbLightbox();
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && thumbLightboxEls && !thumbLightboxEls.overlay.hidden) {
            e.preventDefault();
            closeThumbLightbox();
          }
        });
        thumbLightboxEls = { overlay, img, badge, title, closeBtn };
        return thumbLightboxEls;
      }

      function openThumbLightbox(opts) {
        if (!opts || !opts.src) return;
        const els = ensureThumbLightbox();
        if (sfx && typeof sfx.playMechanicalClick === 'function') sfx.playMechanicalClick();
        thumbLightboxReturnFocus = document.activeElement;
        els.img.src = opts.src;
        els.img.alt = opts.title || 'Station illustration';
        els.badge.textContent = opts.badge || '';
        els.badge.hidden = !opts.badge;
        els.title.textContent = opts.title || '';
        els.overlay.hidden = false;
        requestAnimationFrame(() => els.overlay.classList.add('is-open'));
        els.closeBtn.focus();
      }

      window.selectMapNode = function (id, shouldScroll = false, quiet = false) {
        if (!quiet) sfx.playMechanicalClick();
        const data = (typeof nodesData[id] === 'function') ? nodesData[id]() : nodesData[id];
        if (!data) return;
        window.__inspNodeId = id;   // the card on show: drawn again, silently, when the Quest Map is opened or the tab comes back (a sealed card must not outlive the walk)
        if (+id >= 40 && +id <= 48 && window.StageMirror && typeof window.StageMirror.select === 'function') window.StageMirror.select(+id);

        // Switch to trail view if not already there
        const trailNavBtn = document.querySelector('[data-view="view-trail"]');
        if (trailNavBtn && !trailNavBtn.classList.contains('active')) {
          trailNavBtn.click();
        }

        if (inspBadge) inspBadge.innerText = data.badge;
        if (inspStatus) {
          inspStatus.innerText = data.status;
          inspStatus.className = 'inspector-status ' + data.statusClass;
        }
        if (inspTitle) inspTitle.innerText = data.title;
        if (inspLore) inspLore.innerText = data.lore;
        if (data.thumb && inspThumb) inspThumb.src = data.thumb;
        const thumbFrame = inspThumb ? inspThumb.parentElement : null;
        if (thumbFrame) {
          thumbFrame.classList.toggle('is-veiled', !!data.veiled);
          thumbFrame.classList.remove('is-launchable');
          const canZoom = !data.veiled && !!data.thumb;
          thumbFrame.classList.toggle('is-zoomable', canZoom);
          if (canZoom) {
            thumbFrame.title = 'View illustration';
            thumbFrame.tabIndex = 0;
            thumbFrame.setAttribute('role', 'button');
            thumbFrame.setAttribute('aria-label', 'View illustration: ' + (data.title || 'Station preview'));
            thumbFrame.onclick = (e) => {
              e.preventDefault();
              e.stopPropagation();
              openThumbLightbox({ src: data.thumb, badge: data.badge || '', title: data.title || '' });
            };
            thumbFrame.onkeydown = (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                thumbFrame.onclick(e);
              }
            };
          } else {
            thumbFrame.title = '';
            thumbFrame.onclick = null;
            thumbFrame.onkeydown = null;
            thumbFrame.removeAttribute('tabindex');
            thumbFrame.removeAttribute('role');
            thumbFrame.removeAttribute('aria-label');
          }
        }

        const inspectorEl = document.getElementById('star-inspector');
        const inspRelicsTitle = document.getElementById('insp-relics-title');
        if (inspectorEl) {
          inspectorEl.dataset.cardPhase = data.phase || (data.veiled ? 'locked' : (data.statusClass === 'status-done-badge' ? 'done' : 'open'));
        }
        if (inspRelicsTitle) {
          inspRelicsTitle.innerText = data.rewardsTitle || 'RECOVERED RELICS & DECODED DISPATCHES';
        }

        // Render Unlocked Relics & Canonical Rewards
        if (inspRelicsChips && data.rewards && data.rewards.length > 0) {
          if (inspRelicsBox) inspRelicsBox.style.display = 'flex';
          inspRelicsChips.innerHTML = data.rewards.map(r => `
            <div class="relic-chip" title="${r.desc || ''}">
              <span class="relic-chip-icon">${r.icon}</span>
              <span class="relic-chip-body">
                <span class="relic-chip-text">${r.label}</span>
                ${r.desc ? `<span class="relic-chip-desc">${r.desc}</span>` : ''}
              </span>
            </div>
          `).join('');
        } else if (inspRelicsBox) {
          inspRelicsBox.style.display = 'none';
        }

        // Primary Action Button (Launch / Inspect)
        if (inspBtn) {
          if (data.btnText) {
            inspBtn.style.display = 'inline-flex';
            const span = inspBtn.querySelector('span');
            if (span) span.innerText = data.btnText;
            inspBtn.setAttribute('aria-disabled', data.btnDisabled ? 'true' : 'false');
            if (data.btnDisabled) {
              inspBtn.style.opacity = '0.55';
              inspBtn.style.cursor = 'not-allowed';
              inspBtn.removeAttribute('href');
              inspBtn.onclick = (e) => {
                e.preventDefault();
                if (typeof data.action === 'function') data.action();
              };
            } else {
              inspBtn.style.opacity = '1';
              inspBtn.style.cursor = 'pointer';
              if (data.action) {
                inspBtn.removeAttribute('href');
                inspBtn.onclick = (e) => { e.preventDefault(); data.action(); };
              } else {
                inspBtn.onclick = null;
                inspBtn.href = data.url;
              }
            }
          } else {
            inspBtn.style.display = 'none';
          }
        }

        // Replay Button (Seamless replay from scratch)
        if (inspBtnReplay) {
          if (data.replayUrl) {
            inspBtnReplay.style.display = 'inline-flex';
            inspBtnReplay.href = data.replayUrl;
            const span = inspBtnReplay.querySelector('span');
            if (span) span.innerText = data.replayText || '↺ Replay';
          } else {
            inspBtnReplay.style.display = 'none';
          }
        }

        if (window.EclipseCinematic) window.EclipseCinematic.inspector(data.cinematic || null);

        const inspCountdownBar = document.getElementById('insp-countdown-bar');
        if (inspCountdownBar) {
          // Show countdown ONLY if Station 08 is active AND NOT yet unlocked!
          inspCountdownBar.style.display = (id == 8 && !isStation8Unlocked()) ? 'flex' : 'none';
        }

        // The walk to a sealed station: a live countdown, and at zero the card opens by itself (on the Quest Map)
        if (window.__inspMarchTimer) { clearInterval(window.__inspMarchTimer); window.__inspMarchTimer = null; }
        const inspMarchBar = document.getElementById('insp-march-bar');
        if (inspMarchBar) {
          const cd = data.countdown;
          inspMarchBar.style.display = cd ? 'flex' : 'none';
          if (cd) {
            inspMarchBar.querySelector('.countdown-title-text').textContent = cd.title;
            inspMarchBar.querySelector('.countdown-station-ref').textContent = cd.ref;
            inspMarchBar.querySelector('.countdown-footer-msg').textContent = cd.footer;
            const skipBtn = inspMarchBar.querySelector('.insp-march-skip');
            skipBtn.hidden = !cd.skip;
            skipBtn.onclick = cd.skip ? () => { cd.skip(); selectMapNode(id, false); } : null;
            const digits = inspMarchBar.querySelectorAll('.countdown-unit-box strong');
            const tick = (live) => {
              const rem = Math.max(0, cd.arrivesAt - Date.now());
              [Math.floor(rem / 3600000), Math.floor((rem % 3600000) / 60000), Math.floor((rem % 60000) / 1000)]
                .forEach((v, i) => { digits[i].textContent = String(v).padStart(2, '0'); });
              if (rem > 0 || !live) return;
              clearInterval(window.__inspMarchTimer); window.__inspMarchTimer = null;
              if (sfx && typeof sfx.playCelestialChime === 'function') sfx.playCelestialChime();
              if (window.Desert3D && typeof window.Desert3D.refresh === 'function') window.Desert3D.refresh();
              if (document.body.getAttribute('data-active-view') === 'view-trail') selectMapNode(id, false);
            };
            tick(false);
            if (cd.arrivesAt > Date.now()) window.__inspMarchTimer = setInterval(() => tick(true), 1000);
          }
        }

        if (inspBtnReset) {
          const isMidnightDone = getSeekerMidnightCompleted();
          // On the Desert Path the active quest is Hermes's next station; before it, Station 08 or 09
          const desertNo = { 10: '10', 21: '11', 11: '12', 12: '13', 27: 'Gates', 23: '14', 24: '15', 25: '16', 26: '17', 13: '18', 14: '19', 22: 'Cairn I' };
          const desertTarget = desertNo[id] && typeof window.getNextDesertNodeId === 'function' ? window.getNextDesertNodeId() : null;
          const targetStation = desertTarget || (isMidnightDone ? 9 : 8);
          if (id == targetStation || data.hideReturnBtn || (+id >= 40 && +id <= 52)) {   // the Stage rooms and those of Tower I keep their own ribbon
            // On the Desert Path the button keeps its box (display:none shrinks the inspector and the 3D map under it repaints every frame)
            inspBtnReset.style.display = desertNo[id] ? 'inline-flex' : 'none';
            inspBtnReset.style.visibility = desertNo[id] ? 'hidden' : '';
            inspBtnReset.tabIndex = -1;
          } else {
            inspBtnReset.style.display = 'inline-flex';
            inspBtnReset.style.visibility = '';
            inspBtnReset.tabIndex = 0;
            const isCarles = (currentSeeker || 'Silvia').toLowerCase() === 'carles';
            const targetName = desertTarget ? (desertNo[desertTarget] === 'Cairn I' ? 'Cairn I' : 'Station ' + desertNo[desertTarget]) : `Station 0${targetStation}`;
            const label = (desertTarget || !isMidnightDone || isCarles)
              ? `➔ Return to Active Quest (${targetName})`
              : `➔ Return to Horizon (${targetName})`;
            const span = inspBtnReset.querySelector('span');
            if (span) {
              span.innerText = label;
            } else {
              inspBtnReset.innerText = label;
            }
            inspBtnReset.onclick = () => selectMapNode(targetStation, true);
          }
        }

        if (inspectorEl) {
          inspectorEl.classList.remove('inspector-pulse-update');
          void inspectorEl.offsetWidth; // trigger reflow
          inspectorEl.classList.add('inspector-pulse-update');

          if (shouldScroll) {
            inspectorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        }
      };

      document.querySelectorAll('.map-node-trigger').forEach(trigger => {
        trigger.addEventListener('click', () => {
          const id = trigger.getAttribute('data-node');
          selectMapNode(id, true);
        });

        trigger.addEventListener('mouseenter', () => {
          sfx.playChimeHover();
        });
      });

      // 4. Archives Document Switcher & Real Images (Physical Dispatches Only)
      const archiveDocs = {
        doc1: {
          metaId: 'DISPATCH 01 // PARCHMENT IMAGE',
          metaDate: '1 SEP 2026 · 22:22 EXACT',
          imgSrc: './assets/emails/email-01-parchment.webp',
          fullImgSrc: './assets/emails/email-01-parchment-full.webp',
          bodyHtml: `
            <p class="archive-record-note">
              <strong>Dispatch I · September 1, 2026 (22:22):</strong> Opening dispatch parchment from the Eclipse Order. Confirms Silvia's designated path along <em>The Constellation Path</em> and the forthcoming delivery of the journal for the 56-day cycle.
            </p>
          `
        },
        doc2: {
          metaId: 'DISPATCH 02 // CARTOGRAPHER ARRIVAL',
          metaDate: 'FRAGMENT 1 · THE CARTOGRAPHER',
          imgSrc: './assets/emails/email-02-fragment-1.webp',
          fullImgSrc: './assets/emails/email-02-fragment-1-full.webp',
          bodyHtml: `
            <p class="archive-record-note">
              <strong>Dispatch II · Fragment 1 (The Cartographer):</strong> Welcome letter from the Cartographer of Distant Light to the seeker who answered with the stars, standing watch at the Observatory at the edge of the dark.
            </p>
          `
        },
        doc3: {
          metaId: 'DISPATCH 03 // SUBTERRANEAN OUTPOST',
          metaDate: 'SOUTHERN FOOTHILLS · 142.85 MHz',
          imgSrc: './assets/emails/email-03-zodiac-outpost.webp',
          fullImgSrc: './assets/emails/email-03-zodiac-outpost-full.webp',
          bodyHtml: `
            <p class="archive-record-note">
              <strong>Dispatch III · The Subterranean Outpost:</strong> Transmission received from the Cartographer at the desert threshold. Informs Silvia of the dormant central command console and directs her to solve the page “The Zodiacal Engine” to extract the emergency override sequence.
            </p>
          `
        },
        doc4: {
          metaId: 'RECORD 09-A // THE MAN BEHIND THE MAPS',
          metaDate: 'FOLIO LIMEN · MEMOIRS OF HERMES (ANNO 1970–2026)',
          imgSrc: './constellation/celestial-cipher/assets/distant-light-precipice.jpg',
          fullImgSrc: './constellation/celestial-cipher/assets/distant-light-precipice.jpg',
          bodyHtml: `
            <p class="archive-record-note">
              <strong>Folio Limen · The Man Behind the Maps (Anno 1970–2026):</strong> The recovered personal memoirs of Hermes, the Cartographer of Distant Light. Documents the fall of the Southern Bridge in 1971, twenty-seven years of rebuilding the Alpine Observatory stone by stone, the grueling 1998 frontier survey along the gorge precipice, and the midnight beacon of 2016 that reignited his lifelong search for Aurelia.
            </p>
            <div style="margin-top: 14px;">
              <a href="./constellation/celestial-cipher/index.html" class="btn-historical-web" style="display: inline-flex; align-items: center; gap: 8px; text-decoration: none; padding: 8px 16px; font-size: 0.85rem; cursor: pointer;">
                <span>📖 Read Complete Folio in Celestial Cipher ➔</span>
              </a>
            </div>
          `
        },
        vid1: {
          kind: 'video',
          metaId: 'OPTICAL LOG 01 // THE SHIFTING TEMPEST',
          metaDate: 'STATION 08 · 00:24 · 1080p',
          videoSrc: './constellation/midnight-calibration/video/tempest_cinematic_master.mp4',
          posterSrc: './constellation/midnight-calibration/video/tempest_poster.jpg',
          bodyHtml: `
            <p class="archive-record-note">
              <strong>Optical Log I · The Shifting Tempest:</strong> Master cinematic captured when the observatory aperture locked on Vega. A wall of copper sand and violet lightning crosses the foothills as the Cartographer's carrier begins to fail.
            </p>
          `
        }
      };

      const docMetaId = document.getElementById('doc-meta-id');
      const docMetaDate = document.getElementById('doc-meta-date');
      const docViewImg = document.getElementById('doc-view-img');
      const docViewText = document.getElementById('doc-view-text');
      const imgFrame = document.getElementById('doc-image-frame');
      const videoFrame = document.getElementById('doc-video-frame');
      const docViewVideo = document.getElementById('doc-view-video');

      function selectArchiveDoc(docKey) {
        const doc = archiveDocs[docKey];
        if (!doc) return;

        document.querySelectorAll('.archive-item-card').forEach(c => {
          c.classList.toggle('active', c.getAttribute('data-doc') === docKey);
        });

        if (docMetaId) docMetaId.innerText = doc.metaId;
        if (docMetaDate) docMetaDate.innerText = doc.metaDate;
        if (docViewText) docViewText.innerHTML = doc.bodyHtml;

        if (doc.kind === 'video') {
          if (imgFrame) imgFrame.style.display = 'none';
          if (videoFrame) videoFrame.hidden = false;
          if (docViewVideo) {
            if (doc.posterSrc) docViewVideo.poster = doc.posterSrc;
            if (docViewVideo.dataset.src !== doc.videoSrc) {
              docViewVideo.dataset.src = doc.videoSrc;
              docViewVideo.src = doc.videoSrc;
            }
          }
          return;
        }

        if (docViewVideo) docViewVideo.pause();
        if (videoFrame) videoFrame.hidden = true;
        if (imgFrame) imgFrame.style.display = '';

        if (docViewImg && imgFrame) {
          const targetSrc = doc.imgSrc;
          if (!docViewImg.src || !docViewImg.src.endsWith(targetSrc.replace('./', ''))) {
            imgFrame.classList.remove('loaded');
            imgFrame.classList.add('loading');
            docViewImg.onload = () => {
              imgFrame.classList.remove('loading');
              imgFrame.classList.add('loaded');
            };
            docViewImg.src = targetSrc;
          } else if (docViewImg.complete && docViewImg.naturalWidth > 0) {
            imgFrame.classList.remove('loading');
            imgFrame.classList.add('loaded');
          }
        }

        // Pre-fetch selected document's high-res plate in background
        if (doc.fullImgSrc) {
          const preImg = new Image();
          preImg.src = doc.fullImgSrc;
        }
      }

      // Initialize initial image state
      if (docViewImg && imgFrame) {
        if (docViewImg.complete && docViewImg.naturalWidth > 0) {
          imgFrame.classList.remove('loading');
          imgFrame.classList.add('loaded');
        } else {
          docViewImg.addEventListener('load', () => {
            imgFrame.classList.remove('loading');
            imgFrame.classList.add('loaded');
          });
        }
      }

      // 5. Transmissions Player Controls (Audio Intercept & Video Stream)
      const txRadioAudio = document.getElementById('tx-radio-audio');
      const btnTxRadioPlay = document.getElementById('btn-tx-radio-play');
      const txCardRadio = document.getElementById('tx-card-radio');
      const txTimeDisplay = document.getElementById('tx-time-display');

      if (btnTxRadioPlay && txRadioAudio) {
        btnTxRadioPlay.addEventListener('click', () => {
          sfx.playMechanicalClick();
          if (txRadioAudio.paused) {
            txRadioAudio.play().then(() => {
              btnTxRadioPlay.innerText = '⏸';
              if (txCardRadio) txCardRadio.classList.add('playing');
            }).catch(e => console.log('Audio playback prevented:', e));
          } else {
            txRadioAudio.pause();
            btnTxRadioPlay.innerText = '▶';
            if (txCardRadio) txCardRadio.classList.remove('playing');
          }
        });

        txRadioAudio.addEventListener('timeupdate', () => {
          if (!txTimeDisplay) return;
          const cur = Math.floor(txRadioAudio.currentTime);
          const dur = Math.floor(txRadioAudio.duration) || 48;
          const curM = Math.floor(cur / 60);
          const curS = (cur % 60).toString().padStart(2, '0');
          const durM = Math.floor(dur / 60);
          const durS = (dur % 60).toString().padStart(2, '0');
          txTimeDisplay.innerText = `${curM}:${curS} / ${durM}:${durS}`;
        });

        txRadioAudio.addEventListener('ended', () => {
          btnTxRadioPlay.innerText = '▶';
          if (txCardRadio) txCardRadio.classList.remove('playing');
        });
      }

      const btnTxCinematicPlay = document.getElementById('btn-tx-cinematic-play');
      if (btnTxCinematicPlay) {
        btnTxCinematicPlay.addEventListener('click', () => {
          openCinematicTheater();
        });
      }

      document.querySelectorAll('.archive-item-card').forEach(card => {
        card.addEventListener('click', () => {
          sfx.playMechanicalClick();
          const docKey = card.getAttribute('data-doc');
          selectArchiveDoc(docKey);
        });
      });

      // 5. Image Lightbox Modal
      const lightboxModal = document.getElementById('image-lightbox');
      const lightboxImg = document.getElementById('lightbox-full-img');
      const lightboxWrap = document.getElementById('lightbox-img-wrap');
      const btnCloseLightbox = document.getElementById('btn-close-lightbox');

      function closeLightbox() {
        if (!lightboxModal) return;
        lightboxModal.classList.remove('open');
      }

      if (imgFrame && lightboxModal) {
        // Pre-fetch on hover for immediate 0ms readiness
        imgFrame.addEventListener('mouseenter', () => {
          const activeCard = document.querySelector('.archive-item-card.active');
          const docKey = activeCard ? activeCard.getAttribute('data-doc') : 'doc1';
          const doc = archiveDocs[docKey];
          if (doc && doc.fullImgSrc) {
            const pre = new Image();
            pre.src = doc.fullImgSrc;
          }
        });

        imgFrame.addEventListener('click', () => {
          const activeCard = document.querySelector('.archive-item-card.active');
          const docKey = activeCard ? activeCard.getAttribute('data-doc') : 'doc1';
          const doc = archiveDocs[docKey];
          if (doc && doc.kind === 'video') return;
          sfx.playMechanicalClick();
          const targetFullSrc = doc ? (doc.fullImgSrc || doc.imgSrc) : docViewImg.src;

          const isAlreadyLoaded = lightboxImg.src && lightboxImg.src.endsWith(targetFullSrc.replace('./', '')) && lightboxImg.complete && lightboxImg.naturalWidth > 0;

          if (isAlreadyLoaded) {
            if (lightboxWrap) {
              lightboxWrap.classList.remove('loading');
              lightboxWrap.classList.add('loaded');
            }
          } else {
            if (lightboxWrap) {
              lightboxWrap.classList.remove('loaded');
              lightboxWrap.classList.add('loading');
            }

            lightboxImg.onload = () => {
              if (lightboxWrap) {
                lightboxWrap.classList.remove('loading');
                lightboxWrap.classList.add('loaded');
              }
            };

            lightboxImg.src = targetFullSrc;
            if (lightboxImg.complete && lightboxImg.naturalWidth > 0) {
              if (lightboxWrap) {
                lightboxWrap.classList.remove('loading');
                lightboxWrap.classList.add('loaded');
              }
            }
          }

          lightboxModal.classList.add('open');
        });
      }

      if (btnCloseLightbox && lightboxModal) {
        btnCloseLightbox.addEventListener('click', closeLightbox);
      }

      if (lightboxModal) {
        lightboxModal.addEventListener('click', (e) => {
          if (e.target === lightboxModal) {
            closeLightbox();
          }
        });
      }

      // Canonical Active Quest on Hub Load: Station 08 is the active objective (Zodiac completed)
      try {
        localStorage.setItem('order_zodiac_completed', 'true');
      } catch (e) {}

      const n7Tag = document.getElementById('node-7-tag');
      if (n7Tag) {
        n7Tag.textContent = '07 · SECURED ✓';
        n7Tag.style.fill = 'var(--brass-bright)';
      }
      const n7Dot = document.getElementById('node-7-dot');
      if (n7Dot) {
        n7Dot.classList.remove('node-dot-active');
        n7Dot.classList.add('node-dot-completed');
      }
      const n7Beacon = document.getElementById('node-7-beacon');
      if (n7Beacon) n7Beacon.style.display = 'none';

      // Illuminate filament 7 -> 8
      const fil78 = document.getElementById('filament-7-8');
      if (fil78) fil78.classList.add('lit');

      // Astronomical Midnight Countdown for Station 08: 29 Sep 2026, 00:00 local time.
      const COUNTDOWN_STORAGE_KEY = 'order_station8_unlock_target';
      const UNLOCKED_STORAGE_KEY = 'order_station8_unlocked';
      const MIDNIGHT_CALIBRATION_TARGET_MS = new Date(2026, 8, 29, 0, 0, 0).getTime();

      function getOrCreateCountdownTarget() {
        return MIDNIGHT_CALIBRATION_TARGET_MS;
      }

      // Update Chronicles of the Raid - Game 06
      const chronCard7 = document.getElementById('chronicle-card-7');
      const chron7Tag = document.getElementById('chronicle-7-tag');
      const chron7Title = document.getElementById('chronicle-7-title');
      const chron7Text = document.getElementById('chronicle-7-text');
      const chron7Btn = document.getElementById('chronicle-7-btn');

      if (chronCard7) {
        chronCard7.removeAttribute('style');
        chronCard7.style.display = 'flex';
      }
      if (chron7Tag) {
        chron7Tag.textContent = 'Game 07 · Subterranean Cache Secured ✓';
        chron7Tag.removeAttribute('style');
        chron7Tag.style.color = 'var(--brass-base)';
      }
      if (chron7Title) {
        chron7Title.textContent = 'The Zodiac Engine & Outpost Patrol';
        chron7Title.removeAttribute('style');
        chron7Title.style.color = 'var(--brass-bright)';
      }
      if (chron7Text) {
        chron7Text.textContent = 'Calibrating the seven dials on the page “The Zodiacal Engine”, Silvia locked the emergency beacon (142.85 MHz) and breached the subterranean outpost beneath the dunes. Attuning the celestial obelisks of Sol, Luna, and Stella, she recovered the iron cipher chest and unmasked Letter K.';
      }
      if (chron7Btn) {
        chron7Btn.className = 'btn-historical-web';
        chron7Btn.removeAttribute('style');
        chron7Btn.style.cursor = 'pointer';
        const span = chron7Btn.querySelector('span');
        if (span) span.textContent = '↺ Revisit Outpost Patrol ➔';
      }

      function updateProgressionStateUI() {
        const isCarles = (currentSeeker || 'Silvia').toLowerCase() === 'carles';
        const isMidnightCompleted = getSeekerMidnightCompleted();
        const isCipherCompleted = getSeekerCipherCompleted();

        // Keep global keys in sync for child pages (transit.html, astrolabe.js, cipher.js, navigator.js)
        try {
          localStorage.setItem('order_midnight_completed', isMidnightCompleted ? 'true' : 'false');
          localStorage.setItem('order_cipher_completed', isCipherCompleted ? 'true' : 'false');
          localStorage.setItem(UNLOCKED_STORAGE_KEY, 'true');
        } catch (e) {}

        // 1. Transmission Logs
        const midnightTxCards = document.querySelectorAll('.tx-log-card-midnight');
        midnightTxCards.forEach(card => {
          card.hidden = !isMidnightCompleted;
        });
        const cipherTxCards = document.querySelectorAll('.tx-log-card-cipher');
        cipherTxCards.forEach(card => {
          card.hidden = !isCipherCompleted && !isCarles;
        });
        const txArchiveCount = document.getElementById('tx-archive-count');
        const txDossierDesc = document.getElementById('tx-dossier-desc');
        if (txArchiveCount) {
          if (isCipherCompleted) {
            txArchiveCount.textContent = 'FREQUENCY ARCHIVE // 6 RECORDINGS READY';
          } else if (isMidnightCompleted) {
            txArchiveCount.textContent = 'FREQUENCY ARCHIVE // 5 RECORDINGS READY';
          } else {
            txArchiveCount.textContent = 'FREQUENCY ARCHIVE // 3 RECORDINGS READY';
          }
        }
        if (txDossierDesc) {
          if (isCipherCompleted) {
            txDossierDesc.textContent = 'Six intercepted audio broadcasts recovered from the Cartographer\'s field receiver, including the emergency wire from the southern sandstorm at Deserti Limen.';
          } else if (isMidnightCompleted) {
            txDossierDesc.textContent = 'Five intercepted audio broadcasts recovered from the Cartographer\'s field receiver. Select an intercepted log below to initialize its dedicated relay console and examine its authentic telemetry.';
          } else {
            txDossierDesc.textContent = 'Three intercepted audio broadcasts recovered from the Cartographer\'s field receiver. Select an intercepted log below to initialize its dedicated relay console, play the recorded signal, and examine its authentic telemetry.';
          }
        }

        // 2. The Order Archives (Optical Logs & Station 09 Folio Limen)
        const opticalLogs = document.getElementById('archive-optical-logs');
        if (opticalLogs) {
          opticalLogs.hidden = !isMidnightCompleted;
        }
        const cipherArchiveCard = document.getElementById('archive-item-doc4');
        if (cipherArchiveCard) {
          cipherArchiveCard.hidden = !isCipherCompleted && !isCarles;
        }

        // 3. SVG Map Relics (Relic 8 text & Relic 9 dial)
        const relic8Text = document.getElementById('relic-8-text');
        if (relic8Text) {
          relic8Text.textContent = isMidnightCompleted ? '2090 LY · 97°' : 'MERIDIAN AXIS';
        }
        const relic9Art = document.getElementById('relic-9-art');
        if (relic9Art) {
          relic9Art.style.display = isMidnightCompleted ? '' : 'none';
        }

        // 4. Celestial Route Map (Node 8, Node 9 & Filaments)
        const n8Beacon = document.getElementById('node-8-beacon');
        const n8Dot = document.getElementById('node-8-dot');
        const n8Tag = document.getElementById('node-8-tag');
        const n8Title = document.getElementById('node-8-title');
        const n8Icon = document.getElementById('node-8-icon');

        const node9 = document.getElementById('map-node-9');
        const n9Beacon = document.getElementById('node-9-beacon');
        const n9Gear = document.getElementById('node-9-gear');
        const n9Ring = document.getElementById('node-9-ring');
        const n9Glow = document.getElementById('node-9-glow');
        const n9Dot = document.getElementById('node-9-dot');
        const n9Icon = document.getElementById('node-9-icon');
        const n9Tag = document.getElementById('node-9-tag');
        const n9Title = document.getElementById('node-9-title');

        const fil89 = document.getElementById('filament-8-9');
        const fadeFil = document.getElementById('filament-future-fade');

        if (isMidnightCompleted) {
          // Node 8 completed
          if (n8Beacon) n8Beacon.style.display = 'none';
          if (n8Icon) n8Icon.style.display = 'none';
          if (n8Dot) {
            n8Dot.className.baseVal = 'node-dot-completed';
          }
          if (n8Tag) {
            n8Tag.textContent = '08 · SECURED ✓';
            n8Tag.style.fill = 'var(--brass-bright)';
            n8Tag.style.opacity = '1';
          }
          if (n8Title) {
            n8Title.textContent = 'The Midnight Calibration';
            n8Title.style.opacity = '1';
          }

          // Node 9 is visible on the map
          if (node9) node9.style.display = '';
          if (fil89) {
            fil89.style.display = '';
            fil89.classList.add('lit');
          }
          if (fadeFil) fadeFil.style.display = 'none';

          // Node 9 is visible and interactive for both Silvia and Carles
          if (n9Gear) n9Gear.style.opacity = '0.85';
          if (n9Ring) n9Ring.style.opacity = '0.85';
          if (n9Glow) n9Glow.style.opacity = '0.7';
          if (n9Icon) n9Icon.style.display = 'none';

          if (isCipherCompleted) {
            if (n9Beacon) n9Beacon.style.display = 'none';
            if (n9Dot) {
              n9Dot.className.baseVal = 'node-dot-completed';
              n9Dot.removeAttribute('fill');
            }
            if (n9Tag) {
              n9Tag.textContent = '09 · DECRYPTED ✓';
              n9Tag.style.fill = 'var(--brass-bright)';
            }
            if (n9Title) {
              n9Title.textContent = 'The Celestial Cipher';
              n9Title.style.fill = '#ffffff';
            }
          } else {
            if (n9Beacon) n9Beacon.style.display = 'block';
            if (n9Dot) {
              n9Dot.className.baseVal = 'node-dot-active';
              n9Dot.removeAttribute('fill');
            }
            if (n9Tag) {
              n9Tag.textContent = '09 · ACTIVE OBJECTIVE ✦';
              n9Tag.style.fill = '#fde68a';
            }
            if (n9Title) {
              n9Title.textContent = 'The Celestial Cipher';
              n9Title.style.fill = '#ffffff';
            }
          }
        } else {
          // Game 8 NOT completed (Silvia initial state):
          if (n8Beacon) {
            n8Beacon.style.display = 'block';
            n8Beacon.style.stroke = 'var(--brass-bright)';
          }
          if (n8Icon) n8Icon.style.display = 'none';
          if (n8Dot) {
            n8Dot.className.baseVal = 'node-dot-active';
          }
          if (n8Tag) {
            n8Tag.textContent = '08 · CALIBRATION READY ✦';
            n8Tag.style.fill = 'var(--brass-bright)';
            n8Tag.style.opacity = '1';
          }
          if (n8Title) {
            n8Title.textContent = 'The Midnight Calibration';
            n8Title.style.opacity = '1';
          }

          // Node 9 is hidden
          if (node9) node9.style.display = 'none';
          if (fil89) fil89.style.display = 'none';
          if (fadeFil) fadeFil.style.display = '';
        }

        // 5. Chronicles of the Raid
        const chronCard8 = document.getElementById('chronicle-card-8');
        if (chronCard8) {
          chronCard8.style.display = 'flex';
          const chron8Tag = document.getElementById('chronicle-8-tag') || chronCard8.querySelector('.chronicle-step-tag');
          const chron8Title = document.getElementById('chronicle-8-title') || chronCard8.querySelector('.chronicle-title');
          const chron8Text = document.getElementById('chronicle-8-text') || chronCard8.querySelector('.chronicle-text');
          const chron8Thumb = document.getElementById('chronicle-8-thumb') || chronCard8.querySelector('img');
          const chron8Countdown = document.getElementById('chronicle-8-cd-strip') || chronCard8.querySelector('.chronicle-countdown-strip');
          const chron8Btn = document.getElementById('chron-btn-locked');

          if (chron8Countdown) chron8Countdown.style.display = 'none';

          if (isMidnightCompleted) {
            chronCard8.classList.remove('chronicle-locked-card', 'chronicle-unlock-glow');
            if (chron8Tag) {
              chron8Tag.textContent = 'Station 08 · Meridian Transit Secured ✓';
              chron8Tag.style.color = 'var(--brass-base)';
            }
            if (chron8Title) {
              chron8Title.textContent = 'The Midnight Calibration';
              chron8Title.style.color = 'var(--brass-bright)';
            }
            if (chron8Text) {
              chron8Text.textContent = 'At true astronomical midnight, Silvia calibrated the astrolabe rig against Vega (97°), survived the electrostatic surge of The Shifting Tempest, and relayed the 2090 ly polar transit chords to the Cartographer before the radio blackout.';
            }
            if (chron8Thumb) {
              chron8Thumb.src = './assets/thumbnails/midnight_calibration_preview.webp';
              chron8Thumb.alt = 'The Midnight Calibration';
            }
            if (chron8Btn) {
              chron8Btn.className = 'btn-historical-web';
              chron8Btn.href = './constellation/midnight-calibration/transit.html#victory';
              chron8Btn.onclick = null;
              const span = chron8Btn.querySelector('span');
              if (span) span.textContent = '↺ Revisit Midnight Calibration ➔';
            }
          } else {
            chronCard8.classList.remove('chronicle-locked-card');
            if (chron8Tag) {
              chron8Tag.textContent = 'Station 08 · Meridian Open ✦';
              chron8Tag.style.color = 'var(--brass-bright)';
            }
            if (chron8Title) {
              chron8Title.textContent = 'The Midnight Calibration';
              chron8Title.style.color = 'var(--brass-bright)';
            }
            if (chron8Text) {
              chron8Text.textContent = 'The celestial meridian has aligned at astronomical midnight. The instruments of the Order and the reserve astrolabe rig are now calibrated and ready for observation against the guide stars.';
            }
            if (chron8Thumb) {
              chron8Thumb.src = './assets/thumbnails/midnight_calibration_preview.webp';
              chron8Thumb.alt = 'The Midnight Calibration';
            }
            if (chron8Btn) {
              chron8Btn.className = 'btn-historical-web';
              chron8Btn.href = './constellation/midnight-calibration/index.html';
              chron8Btn.onclick = null;
              const span = chron8Btn.querySelector('span');
              if (span) span.textContent = '✦ ENTER MERIDIAN ALIGNMENT ➔';
            }
          }
        }

        const chronCard9 = document.getElementById('chronicle-card-9');
        if (chronCard9) {
          if (!isMidnightCompleted) {
            chronCard9.style.display = 'none';
          } else {
            chronCard9.style.display = 'flex';
            const chron9Tag = document.getElementById('chronicle-9-tag') || chronCard9.querySelector('.chronicle-step-tag');
            const chron9Title = document.getElementById('chronicle-9-title') || chronCard9.querySelector('.chronicle-title');
            const chron9Text = document.getElementById('chronicle-9-text') || chronCard9.querySelector('.chronicle-text');
            const chron9Thumb = document.getElementById('chronicle-9-thumb') || chronCard9.querySelector('img');
            const chron9Btn = document.getElementById('chronicle-9-btn');

            chronCard9.className = 'chronicle-card';
            if (chron9Thumb) {
              chron9Thumb.src = './assets/thumbnails/desert_frontier_preview.webp';
              chron9Thumb.alt = 'The Celestial Cipher';
            }
            if (isCipherCompleted) {
              if (chron9Tag) {
                chron9Tag.textContent = 'Game 09 · Constellation Finale Decrypted ✓';
                chron9Tag.style.color = 'var(--brass-base)';
              }
              if (chron9Title) {
                chron9Title.textContent = 'The Celestial Cipher';
                chron9Title.style.color = 'var(--brass-bright)';
              }
              if (chron9Text) {
                chron9Text.textContent = 'Reading the folio of Deserti Limen, Silvia uncovered the Cartographer\'s true name and spoke his sacred vow across 142.85 MHz: \'You were always the treasure\'. As the transmission ended, the great sandstorm broke, sealing the Constellation Path behind her, for now.';
              }
              if (chron9Btn) {
                chron9Btn.className = 'btn-historical-web';
                chron9Btn.href = './constellation/celestial-cipher/index.html';
                chron9Btn.onclick = null;
                const span = chron9Btn.querySelector('span');
                if (span) span.textContent = '↺ Re-read Chapter ➔';
              }
            } else {
              if (chron9Tag) {
                chron9Tag.textContent = 'Game 09 · Active Objective ✦';
                chron9Tag.style.color = 'var(--brass-bright)';
              }
              if (chron9Title) {
                chron9Title.textContent = 'The Celestial Cipher';
                chron9Title.style.color = 'var(--brass-bright)';
              }
              if (chron9Text) {
                chron9Text.textContent = 'At the southern precipice where the Shifting Tempest begins to scour the mountain passes, Silvia reaches the final station of the Constellation Path: Deserti Limen. Here lies the sacred record of the Cartographer: the confession he carved into brass for Aurelia before the world broke. Beyond this threshold, the stars give way to the shifting sands of the Desert Path and the search for the Desert Oracle.';
              }
              if (chron9Btn) {
                chron9Btn.className = 'btn-historical-web';
                chron9Btn.href = './constellation/celestial-cipher/index.html';
                chron9Btn.onclick = null;
                const span = chron9Btn.querySelector('span');
                if (span) span.textContent = '✦ ENTER CELESTIAL CIPHER ➔';
              }
            }
          }
        }

        // 6. Inspector Active Selection
        // After Station 09, Silvia's live frontier is the Desert Path (storm / transceiver offline
        // until Cairn I). Do not pin the inspector on Celestial Cipher once the desert is open.
        const desertFrontier =
          isCipherCompleted &&
          (
            localStorage.getItem('order_desert_path_unlocked') === 'true' ||
            localStorage.getItem('order_sandstorm_active') === 'true' ||
            localStorage.getItem('seeker_silvia_sandstorm_active') === 'true' ||
            localStorage.getItem('order_field_wire_completed') === 'true' ||
            localStorage.getItem('order_active_map_path') === 'desert'
          );

        if (desertFrontier && !isCarles) {
          const dawnId = typeof window.getDawnNodeId === 'function' ? window.getDawnNodeId() : 10;
          if (typeof window.switchMapPath === 'function') {
            window.switchMapPath('desert', true);
          } else {
            selectMapNode(dawnId, false);
          }
        } else if (!isMidnightCompleted) {
          selectMapNode(8, false);
        } else {
          selectMapNode(9, false);
        }

        // 7. Navigation items visibility
        // The Brass Astrolabe: ONLY visible in Carles' developer sandbox; hidden for Silvia
        const navBtnAstrolabe = document.getElementById('nav-btn-astrolabe');
        if (navBtnAstrolabe) {
          navBtnAstrolabe.style.display = isCarles ? '' : 'none';
        }

        // Cliffside Workshop Chat: visible for Carles, and for Silvia ONLY once Game 9 is completed
        const btnHeaderMessenger = document.getElementById('btn-header-messenger');
        if (btnHeaderMessenger) {
          btnHeaderMessenger.style.display = (isCarles || isCipherCompleted) ? '' : 'none';
        }
        if (typeof window.updateSatchelVisibility === 'function') window.updateSatchelVisibility();
      }

      // Initial progression UI synchronization
      updateProgressionStateUI();

      // Astronomical midnight unlock sequence (target already defined above)

      let hasTriggeredUnlockAnim = false;

      function triggerStation8UnlockSequence(isManual = false) {
        if (hasTriggeredUnlockAnim && !isManual) return;
        hasTriggeredUnlockAnim = true;

        try {
          localStorage.setItem(UNLOCKED_STORAGE_KEY, 'true');
        } catch (e) {}

        // Sound fanfare
        try {
          if (sfx && typeof sfx.playCelestialChime === 'function') {
            sfx.playCelestialChime();
          }
        } catch (_) {}

        // Hide countdown bars with smooth fade
        const inspCountdownBar = document.getElementById('insp-countdown-bar');
        if (inspCountdownBar) {
          inspCountdownBar.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
          inspCountdownBar.style.opacity = '0';
          inspCountdownBar.style.transform = 'scaleY(0)';
          setTimeout(() => { inspCountdownBar.style.display = 'none'; }, 400);
        }

        const chronCard8 = document.getElementById('chronicle-card-8');
        if (chronCard8) {
          chronCard8.classList.remove('chronicle-locked-card');
          chronCard8.classList.add('chronicle-unlock-glow');
          const cd = chronCard8.querySelector('.chronicle-countdown-strip');
          if (cd) {
            cd.style.transition = 'opacity 0.4s ease';
            cd.style.opacity = '0';
            setTimeout(() => { cd.style.display = 'none'; }, 400);
          }

          const chron8Tag = chronCard8.querySelector('.chronicle-step-tag');
          const chron8Title = chronCard8.querySelector('.chronicle-title');
          const chron8Text = chronCard8.querySelector('.chronicle-text');
          const chron8Thumb = chronCard8.querySelector('img');
          const chron8Btn = document.getElementById('chron-btn-locked');

          if (chron8Tag) {
            chron8Tag.textContent = 'Station 08 · Meridian Open ✦';
            chron8Tag.style.color = 'var(--brass-bright)';
          }
          if (chron8Title) {
            chron8Title.textContent = 'The Midnight Calibration';
            chron8Title.style.color = 'var(--brass-bright)';
          }
          if (chron8Text) {
            chron8Text.textContent = 'The celestial meridian has aligned at astronomical midnight. The instruments of the Order and the reserve astrolabe rig are now calibrated and ready for observation against the guide stars.';
          }
          if (chron8Thumb) {
            chron8Thumb.src = './assets/thumbnails/midnight_calibration_preview.webp';
          }
          if (chron8Btn) {
            chron8Btn.className = 'btn-historical-web';
            chron8Btn.style.cursor = 'pointer';
            chron8Btn.onclick = () => window.location.href = './constellation/midnight-calibration/index.html';
            const span = chron8Btn.querySelector('span');
            if (span) span.textContent = '✦ ENTER MERIDIAN ALIGNMENT ➔';
          }
        }

        // Map Node 8 visual unlock
        const n8Beacon = document.getElementById('node-8-beacon');
        const n8Dot = document.getElementById('node-8-dot');
        const n8Tag = document.getElementById('node-8-tag');
        const n8Title = document.getElementById('node-8-title');
        if (n8Beacon) {
          n8Beacon.style.display = 'block';
          n8Beacon.style.stroke = '#ffd885';
          n8Beacon.classList.add('node-unlock-beacon-pulse');
        }
        if (n8Dot) {
          n8Dot.classList.remove('node-dot-veiled');
          n8Dot.classList.add('node-dot-active');
        }
        if (n8Tag) {
          n8Tag.textContent = '08 · CALIBRATION READY ✦';
          n8Tag.style.fill = 'var(--brass-bright)';
        }
        if (n8Title) {
          n8Title.textContent = 'The Midnight Calibration';
          n8Title.style.fill = '#ffd885';
        }

        // Refresh Inspector panel with unlocked data
        selectMapNode(8, false);

        // Show Unlock Modal
        const unlockModal = document.getElementById('station8-unlock-modal');
        if (unlockModal) {
          unlockModal.style.display = 'flex';
        }
      }

      window.triggerStation8UnlockAnimation = () => triggerStation8UnlockSequence(true);
      window.resetStation8Lock = () => {
        const u = (currentSeeker || 'Silvia').toLowerCase();
        localStorage.removeItem(`seeker_${u}_midnight_completed`);
        localStorage.removeItem(`seeker_${u}_cipher_completed`);
        localStorage.removeItem(UNLOCKED_STORAGE_KEY);
        localStorage.removeItem('order_midnight_completed');
        localStorage.removeItem('order_cipher_completed');
        window.location.reload();
      };
      window.debugCompleteStation8 = () => {
        const u = (currentSeeker || 'Silvia').toLowerCase();
        localStorage.setItem(`seeker_${u}_midnight_completed`, 'true');
        localStorage.setItem('order_midnight_completed', 'true');
        updateProgressionStateUI();
      };

      const btnUnlockDismiss = document.getElementById('btn-unlock-dismiss');
      if (btnUnlockDismiss) {
        btnUnlockDismiss.addEventListener('click', () => {
          const unlockModal = document.getElementById('station8-unlock-modal');
          if (unlockModal) unlockModal.style.display = 'none';
          if (sfx) sfx.playMechanicalClick();
        });
      }

      function updateCountdownTimer() {
        const cdHours = document.getElementById('cd-hours');
        const cdMins = document.getElementById('cd-mins');
        const cdSecs = document.getElementById('cd-secs');
        const chronHours = document.getElementById('chron-cd-hours');
        const chronMins = document.getElementById('chron-cd-mins');
        const chronSecs = document.getElementById('chron-cd-secs');

        const isUnlocked = isStation8Unlocked();

        // If permanently unlocked, ensure countdown is hidden and buttons are active
        if (isUnlocked) {
          const inspCountdownBar = document.getElementById('insp-countdown-bar');
          if (inspCountdownBar) inspCountdownBar.style.display = 'none';
          const chronCard8 = document.getElementById('chronicle-card-8');
          if (chronCard8) {
            const cd = chronCard8.querySelector('.chronicle-countdown-strip');
            if (cd) cd.style.display = 'none';
          }
          return;
        }

        const target = getOrCreateCountdownTarget();
        const now = Date.now();
        const diff = Math.max(0, target - now);

        if (diff <= 0) {
          triggerStation8UnlockSequence(false);
          return;
        }

        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);

        const hStr = hours.toString().padStart(2, '0');
        const mStr = minutes.toString().padStart(2, '0');
        const sStr = seconds.toString().padStart(2, '0');

        if (cdHours) cdHours.textContent = hStr;
        if (cdMins) cdMins.textContent = mStr;
        if (cdSecs) cdSecs.textContent = sStr;

        if (chronHours) chronHours.textContent = hStr;
        if (chronMins) chronMins.textContent = mStr;
        if (chronSecs) chronSecs.textContent = sStr;

        const chronBtnSpan = document.querySelector('#chron-btn-locked span');
        if (chronBtnSpan) {
          chronBtnSpan.textContent = `⏳ Calibration Window in ${hours}h ${minutes}m ${seconds}s`;
        }

        const inspBadgeEl = document.getElementById('insp-badge');
        if (inspBadgeEl && inspBadgeEl.innerText.includes('STATION 08')) {
          const btnSpan = document.querySelector('#insp-btn-primary span');
          if (btnSpan) {
            btnSpan.textContent = `⏳ Calibration Window in ${hours}h ${minutes}m ${seconds}s`;
          }
        }
      }

      setInterval(updateCountdownTimer, 1000);
      updateCountdownTimer();

      // =====================================================================
      // 6. THE CIPHER LEDGER & CELESTIAL MATH WORKBENCH CONTROLLER
      // =====================================================================
      const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      const CLUE_EQUATIONS = [
        { id: 'lat-deg', station: 'Station 06 → 07 Bearing', name: 'Latitude Degrees', expr: 'K + G', l1: 'K', op: '+', l2: 'G', target: 48, unit: '° N' },
        { id: 'lat-min', station: 'Station 06 → 07 Bearing', name: 'Latitude Minutes', expr: 'A + O', l1: 'A', op: '+', l2: 'O', target: 30, unit: "' N" },
        { id: 'zod-diff', station: 'Station 07 · Zodiacal Differential', name: 'Meridian Resonance', expr: 'O − A', l1: 'O', op: '-', l2: 'A', target: 16, unit: ' S' },
        { id: 'lon-deg', station: 'Vector I · Deep Desert Vector', name: 'Longitude Degrees', expr: 'B + P', l1: 'B', op: '+', l2: 'P', target: 38, unit: '° E' },
        { id: 'lon-min', station: 'Vector I · Deep Desert Vector', name: 'Longitude Minutes', expr: 'E + V', l1: 'E', op: '+', l2: 'V', target: 14, unit: "' E" },
        { id: 'lon-sec', station: 'Vector I · Deep Desert Vector', name: 'Longitude Seconds', expr: 'F + T', l1: 'F', op: '+', l2: 'T', target: 22, unit: "'' E" },
        { id: 'diff-kg', station: 'Station 09 · Folio Limen', name: 'Meridian Parallax', expr: 'K − G', l1: 'K', op: '-', l2: 'G', target: 4, unit: ' N', requires: 'order_cipher_completed' },
        { id: 'diff-pb', station: 'Station 09 · Folio Limen', name: 'Frontier Shift', expr: 'P − B', l1: 'P', op: '-', l2: 'B', target: 4, unit: ' E', requires: 'order_cipher_completed' },
        { id: 'diff-ve', station: 'Station 09 · Folio Limen', name: 'Solar Amplitude', expr: 'V − E', l1: 'V', op: '-', l2: 'E', target: 10, unit: ' S', requires: 'order_cipher_completed' },
        { id: 'diff-tf', station: 'Station 09 · Folio Limen', name: 'Polar Resonance', expr: 'T − F', l1: 'T', op: '-', l2: 'F', target: 10, unit: ' W', requires: 'order_cipher_completed' },
        { id: 'chasm-xe', station: 'Station 10 · Above the Oasis Gate', name: 'The Line of the Gate', expr: 'X + E', l1: 'X', op: '+', l2: 'E', target: 17, unit: '', requires: 'order_whispering_chasm_completed' },
        { id: 'playa-ta', station: 'Station 11 · The South Shore marker', name: 'The Line of the Salt', expr: 'T − A', l1: 'T', op: '-', l2: 'A', target: 9, unit: '', requires: 'order_salt_playa_completed' },
        { id: 'playa-qe', station: 'Station 11 · Foot of the South Shore marker', name: 'The Line of the Shore', expr: 'Q + E', l1: 'Q', op: '+', l2: 'E', target: 16, unit: '', requires: 'order_salt_playa_completed' },
        { id: 'stele-rf', station: 'Station 12 · Nomad Ruins Stele', name: 'Stargazer Proportion', expr: 'R × 2', l1: 'R', op: 'x2', l2: 'F', target: null, unit: '', requires: 'order_desert_lexicon_completed' },
        { id: 'stele-oz', station: 'Station 12 · Foot of the Al-Qibla stele', name: 'The Line of the Dial', expr: 'O − Z', l1: 'O', op: '-', l2: 'Z', target: 18, unit: '', requires: 'order_desert_lexicon_completed' },
        { id: 'falcon-pa', station: 'Station 13 · Falcon Stone', name: 'Falcon Inscription', expr: 'P − A', l1: 'P', op: '-', l2: 'A', target: 14, unit: '', requires: 'order_oasis_clepsydra_completed' },
        { id: 'falcon-qz', station: 'Station 13 · The cleft under the falcon', name: 'The Line of the Cleft', expr: 'Q + Z', l1: 'Q', op: '+', l2: 'Z', target: 19, unit: '', requires: 'order_oasis_clepsydra_completed' },
        { id: 'cairn2-df', station: 'Station 14 · Lid of Cairn II', name: 'The Deneb Line', expr: 'D + F', l1: 'D', op: '+', l2: 'F', target: 24, unit: '', requires: 'order_sun_monolith_completed' },
        { id: 'cairn2-ct', station: 'Station 14 · Lid of Cairn II', name: 'The Cygnus Line', expr: 'C − T', l1: 'C', op: '-', l2: 'T', target: 8, unit: '', requires: 'order_sun_monolith_completed' },
        { id: 'cairn3-wa', station: 'Station 15 · Under the copper plate of Cairn III', name: 'The West Wind Line', expr: 'W + A', l1: 'W', op: '+', l2: 'A', target: 26, unit: '', requires: 'order_sandstone_labyrinth_completed' },
        { id: 'cairn3-ne', station: 'Station 15 · Under the copper plate of Cairn III', name: 'The Wind Rose Line', expr: 'N − E', l1: 'N', op: '-', l2: 'E', target: 9, unit: '', requires: 'order_sandstone_labyrinth_completed' },
        { id: 'cairn4-diff', station: 'Station 16 · The bronze reed of Cairn IV', name: 'The Falling Echo', expr: 'U + Z', l1: 'U', op: '+', l2: 'Z', target: 9, unit: '', requires: 'order_cairn_iv_completed' },
        { id: 'cairn4-sum', station: 'Station 16 · The bronze reed of Cairn IV', name: 'The Rising Echo', expr: 'S + U', l1: 'S', op: '+', l2: 'U', target: 17, unit: '', requires: 'order_cairn_iv_completed' },
        { id: 'cairn5-yo', station: 'Station 17 · The light on Tower II', name: 'The First Line of Light', expr: 'Y − O', l1: 'Y', op: '-', l2: 'O', target: 2, unit: '', requires: 'order_arch_solstice_completed' },
        { id: 'cairn5-lg', station: 'Station 17 · The light on Tower II', name: 'The Second Line of Light', expr: 'L + G', l1: 'L', op: '+', l2: 'G', target: 23, unit: '', requires: 'order_arch_solstice_completed' },
        { id: 'stele-hu', station: 'Station 18 · Under the hatch of the well', name: 'The Line of the Well', expr: 'H − U', l1: 'H', op: '-', l2: 'U', target: 16, unit: '', requires: 'order_polybius_stele_completed' },
        { id: 'stele-mt', station: 'Station 18 · Under the hatch of the well', name: 'The Line of the Hatch', expr: 'M + T', l1: 'M', op: '+', l2: 'T', target: 25, unit: '', requires: 'order_polybius_stele_completed' },
        { id: 'oracle-ie', station: 'Station 19 · The back of the disc', name: 'The Line of the Heart', expr: 'I + E', l1: 'I', op: '+', l2: 'E', target: 12, unit: '', requires: 'order_oracle_horizon_completed' },
        { id: 'oracle-ij', station: 'Station 19 · The back of the disc', name: 'The Line of the Shared Cell', expr: 'I + J', l1: 'I', op: '+', l2: 'J', target: 18, unit: '', requires: 'order_oracle_horizon_completed' }
      ];

      // Desert equations (and the four of Station 09's Folio Limen) only appear once their station is solved, so the Ledger never spoils them
      const isEquationUnlocked = (eq) => !eq.requires || localStorage.getItem(eq.requires) === 'true';
      const getVisibleEquations = () => CLUE_EQUATIONS.filter(isEquationUnlocked);

      // Most equations read [L1] ± [L2] = N; the stele's proportion reads [R] × 2 = [F]
      const isProportion = (eq) => eq.op === 'x2';
      function equationFormula(eq) {
        if (isProportion(eq)) return `[${eq.l1}] × 2 = [${eq.l2}]`;
        const opSymbol = (eq.op === '-') ? '−' : '+';
        return `[${eq.l1}] ${opSymbol} [${eq.l2}] = ${eq.target}${eq.unit}`;
      }
      function equationCheck(eq, v1, v2) {
        if (isProportion(eq)) {
          const ok = v1 * 2 === v2;
          return { ok, line: ok ? `${v1} × 2 = ${v2}` : `${v1} × 2 = ${v1 * 2} ≠ ${v2}` };
        }
        const opSymbol = (eq.op === '-') ? '−' : '+';
        const result = (eq.op === '-') ? (v1 - v2) : (v1 + v2);
        const ok = result === eq.target;
        return { ok, line: ok ? `${v1} ${opSymbol} ${v2} = ${result}${eq.unit}` : `${v1} ${opSymbol} ${v2} = ${result} (Target: ${eq.target}${eq.unit})` };
      }

      const alphabetGridEl = document.getElementById('alphabet-grid');
      const clueEquationsContainer = document.getElementById('clue-equations-container');
      const sanctuaryStatusPill = document.getElementById('sanctuary-status-pill');
      const btnCopyLedger = document.getElementById('btn-copy-ledger');
      const copyBtnText = document.getElementById('copy-btn-text');
      const btnResetLedger = document.getElementById('btn-reset-ledger');
      const hudLettersPill = document.getElementById('hud-letters-pill');
      const hudLettersCount = document.getElementById('hud-letters-count');
      const hudEquationsPill = document.getElementById('hud-equations-pill');
      const hudEquationsCount = document.getElementById('hud-equations-count');
      const hudConflictsPill = document.getElementById('hud-conflicts-pill');
      const hudConflictsCount = document.getElementById('hud-conflicts-count');
      const ledgerProgressFill = document.getElementById('ledger-progress-fill');
      const alphabetStatusPill = document.getElementById('alphabet-status-pill');
      const btnClearLetterFilter = document.getElementById('btn-clear-letter-filter');
      const numberPoolEl = document.getElementById('ledger-number-pool');
      const numberPoolSummaryEl = document.getElementById('number-pool-summary');
      const eqLetterFilterBadge = document.getElementById('eq-letter-filter-badge');
      const eqEmptyState = document.getElementById('eq-empty-state');
      const eqEmptyMsg = document.getElementById('eq-empty-msg');
      const btnShowAllEq = document.getElementById('btn-show-all-eq');
      const eqFilterTabEls = Array.from(document.querySelectorAll('.eq-filter-tab'));

      // Automatic Migration of Legacy Un-namespaced Keys into Silvia's Profile
      function migrateLegacySilviaData() {
        try {
          if (!localStorage.getItem('seeker_silvia_cipher_ledger') && localStorage.getItem('silvia_cipher_ledger')) {
            localStorage.setItem('seeker_silvia_cipher_ledger', localStorage.getItem('silvia_cipher_ledger'));
          }
          if (!localStorage.getItem('seeker_silvia_equations_order') && localStorage.getItem('silvia_equations_order')) {
            localStorage.setItem('seeker_silvia_equations_order', localStorage.getItem('silvia_equations_order'));
          }
          if (!localStorage.getItem('seeker_silvia_equations_resolved') && localStorage.getItem('silvia_equations_resolved')) {
            localStorage.setItem('seeker_silvia_equations_resolved', localStorage.getItem('silvia_equations_resolved'));
          }
          if (!localStorage.getItem('seeker_silvia_equations_open_editors') && localStorage.getItem('silvia_equations_open_editors')) {
            localStorage.setItem('seeker_silvia_equations_open_editors', localStorage.getItem('silvia_equations_open_editors'));
          }
        } catch (e) {}
      }
      migrateLegacySilviaData();

      // Profile Runtime State
      let cipherLedger = {};
      let resolvedEquations = {};
      let equationsOrder = [];
      let openEquationEditors = {};
      let activeEqFilter = 'all';
      let activeLetterFilter = null;
      let focusedLedgerLetter = null;
      let stickySessionVisibleEqIds = new Set();

      function saveCipherLedger() {
        try {
          localStorage.setItem(getSeekerKey('cipher_ledger'), JSON.stringify(cipherLedger));
        } catch (e) {}
      }

      function saveEquationsOrder() {
        try {
          if (!clueEquationsContainer) return;
          const currentOrder = Array.from(clueEquationsContainer.querySelectorAll('.clue-equation-item'))
            .map(el => el.id.replace('eq-item-', ''));
          localStorage.setItem(getSeekerKey('equations_order'), JSON.stringify(currentOrder));
          equationsOrder = currentOrder;
        } catch (e) {}
      }

      function saveResolvedEquations() {
        try {
          localStorage.setItem(getSeekerKey('equations_resolved'), JSON.stringify(resolvedEquations));
        } catch (e) {}
      }

      function saveOpenEquationEditors() {
        try {
          localStorage.setItem(getSeekerKey('equations_open_editors'), JSON.stringify(openEquationEditors));
        } catch (e) {}
      }

      function getSortedEquations() {
        const visible = getVisibleEquations();
        if (!Array.isArray(equationsOrder) || equationsOrder.length === 0) {
          return visible;
        }
        const eqMap = new Map(visible.map(eq => [eq.id, eq]));
        const sorted = [];
        equationsOrder.forEach(id => {
          if (eqMap.has(id)) {
            sorted.push(eqMap.get(id));
            eqMap.delete(id);
          }
        });
        eqMap.forEach(eq => sorted.push(eq));
        return sorted;
      }

      function isValidLedgerNumber(val) {
        return typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 26;
      }

      function getLetterUsageStats(visibleEquations) {
        const stats = {};
        ALPHABET.forEach(ch => { stats[ch] = { total: 0, pending: 0 }; });
        visibleEquations.forEach(eq => {
          const isRes = !!resolvedEquations[eq.id];
          [eq.l1, eq.l2].forEach(ch => {
            if (!stats[ch]) return;
            stats[ch].total += 1;
            if (!isRes) stats[ch].pending += 1;
          });
        });
        return stats;
      }

      function buildValueMap() {
        const valToLetters = {};
        ALPHABET.forEach(ch => {
          const val = cipherLedger[ch];
          if (isValidLedgerNumber(val)) {
            if (!valToLetters[val]) valToLetters[val] = [];
            valToLetters[val].push(ch);
          }
        });
        return valToLetters;
      }

      function syncStormDevControlsVisibility() {
        // Absolute rule: Silvia never sees storm DEV controls (Bypass / Wire / Reset / Expire)
        const seeker = String(currentSeeker || localStorage.getItem('the_eclipse_active_seeker') || 'Silvia').toLowerCase();
        const allowDev = seeker === 'carles';
        document.body.setAttribute('data-active-seeker', seeker);
        const stormDev = document.getElementById('storm-dev-controls');
        if (stormDev) stormDev.style.display = allowDev ? 'flex' : 'none';
        const testerPanel = document.getElementById('tester-panel');
        if (testerPanel) testerPanel.style.display = allowDev ? '' : 'none';
      }
      window.syncStormDevControlsVisibility = syncStormDevControlsVisibility;
      // The Ledger as the Surveyor's Balance reads it (js/ledger-balance.js): her lines and her letters, nothing more
      window.EclipseLedger = {
        equations: () => getVisibleEquations().map((eq) => Object.assign({}, eq)),
        value: (ch) => cipherLedger[ch],
        set: (ch, n) => { cipherLedger[ch] = n; saveCipherLedger(); renderAlphabetGrid(); renderClueEquations(); updateAllLedgerUI(ch); }
      };

      function updateProfileHeaderUI() {
        const seekerActivePill = document.getElementById('seeker-active-pill');
        const seekerNameDisplay = document.getElementById('seeker-name-display');
        const isCarles = (currentSeeker.toLowerCase() === 'carles');

        syncStormDevControlsVisibility();

        if (seekerActivePill && seekerNameDisplay) {
          if (isCarles) {
            seekerActivePill.classList.add('is-carles');
            seekerNameDisplay.textContent = 'Carles (Test Sandbox)';
            const urlForce = new URLSearchParams(window.location.search).get('storm') === '1';
            if (window.SandstormLockdown && !urlForce) {
              window.SandstormLockdown.deactivate();
            }
            if (typeof window.switchMapPath === 'function') {
              window.switchMapPath('desert', false);
            }
            if (typeof window.updateSatchelVisibility === 'function') {
              window.updateSatchelVisibility();
            }
            if (typeof window.updateMessengerBadge === 'function') {
              window.updateMessengerBadge();
            }
            if (typeof window.updateInventoryBadge === 'function') {
              window.updateInventoryBadge();
            }
          } else {
            seekerActivePill.classList.remove('is-carles');
            seekerNameDisplay.textContent = 'Seeker: Silvia';
            // Silvia baseline: the storm has ended. Dawn has broken at Outer Watchtower VI.
            try {
              localStorage.removeItem('order_sandstorm_active');
              localStorage.removeItem('seeker_silvia_sandstorm_active');
              localStorage.setItem('order_storm_tester_bypassed', 'true');
              localStorage.setItem('order_sandstorm_wire_unlocked', 'true');
              localStorage.setItem('order_desert_path_unlocked', 'true');
            } catch (e) {}
            if (window.SandstormLockdown) {
              window.SandstormLockdown.deactivate(false);
            }
            if (typeof window.switchMapPath === 'function') {
              window.switchMapPath('desert', false);
            }
            if (typeof window.updateSatchelVisibility === 'function') {
              window.updateSatchelVisibility();
            }
            if (typeof window.updateMessengerBadge === 'function') {
              window.updateMessengerBadge();
            }
            if (typeof window.updateInventoryBadge === 'function') {
              window.updateInventoryBadge();
            }
          }
        }

        const sidebarSeekerDisplay = document.getElementById('sidebar-seeker-display');
        if (sidebarSeekerDisplay) {
          sidebarSeekerDisplay.textContent = isCarles ? "Carles's Sandbox" : "Silvia's Journey";
        }
      }

      function pickDefaultEqFilter() {
        const visible = getVisibleEquations();
        const hasPending = visible.some(eq => !resolvedEquations[eq.id]);
        activeEqFilter = hasPending ? 'pending' : 'all';
        activeLetterFilter = null;
        stickySessionVisibleEqIds.clear();
      }

      // Load Profile Data from Active Seeker Sandbox
      function loadCurrentProfile() {
        if (typeof syncWaypointBaseline === 'function') {
          syncWaypointBaseline();
        } else if (typeof syncSilviaWaypointBaseline === 'function') {
          syncSilviaWaypointBaseline();
        }
        try {
          const savedLedger = localStorage.getItem(getSeekerKey('cipher_ledger'));
          cipherLedger = savedLedger ? JSON.parse(savedLedger) : {};
        } catch (e) {
          cipherLedger = {};
        }

        try {
          const savedOrder = localStorage.getItem(getSeekerKey('equations_order'));
          equationsOrder = savedOrder ? JSON.parse(savedOrder) : [];
        } catch (e) {
          equationsOrder = [];
        }

        try {
          const savedRes = localStorage.getItem(getSeekerKey('equations_resolved'));
          resolvedEquations = savedRes ? JSON.parse(savedRes) : {};
        } catch (e) {
          resolvedEquations = {};
        }

        try {
          const savedOpen = localStorage.getItem(getSeekerKey('equations_open_editors'));
          openEquationEditors = savedOpen ? JSON.parse(savedOpen) : {};
        } catch (e) {
          openEquationEditors = {};
        }

        focusedLedgerLetter = null;
        pickDefaultEqFilter();
        updateProfileHeaderUI();
        renderAlphabetGrid();
        renderClueEquations();
        updateAllLedgerUI(null, true);
        updateProgressionStateUI();
      }

      function setFocusedLetter(char) {
        focusedLedgerLetter = char || null;
        ALPHABET.forEach(c => {
          const card = document.getElementById(`letter-card-${c}`);
          if (card) card.classList.toggle('is-focused-letter', c === focusedLedgerLetter);
        });
        if (clueEquationsContainer) {
          clueEquationsContainer.querySelectorAll('.clue-equation-item').forEach(el => {
            const l1 = el.getAttribute('data-l1');
            const l2 = el.getAttribute('data-l2');
            el.classList.toggle('is-letter-highlight', !!focusedLedgerLetter && (l1 === focusedLedgerLetter || l2 === focusedLedgerLetter));
          });
        }
      }

      function toggleLetterFilter(char) {
        activeLetterFilter = (activeLetterFilter === char) ? null : char;
        stickySessionVisibleEqIds.clear();
        if (activeLetterFilter) {
          activeEqFilter = 'all';
          setFocusedLetter(activeLetterFilter);
        }
        if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
        updateAllLedgerUI(null, true);
      }

      function flashInvalidInput(inputEl, message) {
        const slot = inputEl ? inputEl.closest('.inline-eq-slot, .letter-node-box') : null;
        if (slot) {
          slot.classList.remove('is-invalid-pulse');
          void slot.offsetWidth;
          slot.classList.add('is-invalid-pulse');
          setTimeout(() => slot.classList.remove('is-invalid-pulse'), 360);
        }
        if (numberPoolSummaryEl && message) {
          numberPoolSummaryEl.textContent = message;
        }
        if (typeof sfx !== 'undefined' && sfx.playLedgerWarn) sfx.playLedgerWarn();
      }

      // Shared validated input handler for Alphabet Grid AND Inline Equation Slots
      function handleLedgerInputEvent(char, raw, inputEl) {
        const trimmed = String(raw || '').trim();
        if (trimmed === '') {
          delete cipherLedger[char];
          saveCipherLedger();
          updateAllLedgerUI(char, true);
          if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
          return;
        }

        if (!/^-?\d+$/.test(trimmed)) {
          flashInvalidInput(inputEl, `Enter a whole number 1–26 for ${char}`);
          return;
        }

        const num = parseInt(trimmed, 10);
        if (num < 1 || num > 26) {
          flashInvalidInput(inputEl, `Out of range for ${char}: use 1–26 only`);
          return;
        }

        const prevWasBalanced = new Set();
        getVisibleEquations().forEach(eq => {
          if (eq.l1 === char || eq.l2 === char) {
            const ov1 = cipherLedger[eq.l1];
            const ov2 = cipherLedger[eq.l2];
            if (isValidLedgerNumber(ov1) && isValidLedgerNumber(ov2) && equationCheck(eq, ov1, ov2).ok) {
              prevWasBalanced.add(eq.id);
            }
          }
        });

        cipherLedger[char] = num;
        saveCipherLedger();
        updateAllLedgerUI(char, true);

        const valMap = buildValueMap();
        const isDup = (valMap[num] || []).length > 1;
        let newlyBalanced = false;
        let brokeEquation = false;
        getVisibleEquations().forEach(eq => {
          if (eq.l1 !== char && eq.l2 !== char) return;
          const v1 = cipherLedger[eq.l1];
          const v2 = cipherLedger[eq.l2];
          if (isValidLedgerNumber(v1) && isValidLedgerNumber(v2)) {
            if (equationCheck(eq, v1, v2).ok) {
              if (!prevWasBalanced.has(eq.id)) newlyBalanced = true;
            } else {
              brokeEquation = true;
            }
          }
        });

        if (typeof sfx !== 'undefined') {
          if (isDup || brokeEquation) {
            if (sfx.playLedgerWarn) sfx.playLedgerWarn();
          } else if (newlyBalanced) {
            if (sfx.playLedgerBalanced) sfx.playLedgerBalanced();
          } else if (sfx.playLedgerSnap) {
            sfx.playLedgerSnap();
          }
        }
      }

      function bindLedgerInput(inputEl, char, eqId) {
        inputEl.addEventListener('focus', () => {
          setFocusedLetter(char);
          if (eqId) document.dispatchEvent(new CustomEvent('ledger:focus-eq', { detail: eqId }));
        });
        inputEl.addEventListener('input', (e) => {
          handleLedgerInputEvent(char, e.target.value, e.target);
        });
        inputEl.addEventListener('blur', () => {
          const valid = cipherLedger[char];
          inputEl.value = isValidLedgerNumber(valid) ? String(valid) : '';
        });
      }

      // Render 26 Alphabet Input Cards (9 + 9 + 8 compact on desktop)
      function renderAlphabetGrid() {
        if (!alphabetGridEl) return;
        alphabetGridEl.innerHTML = '';

        const valMap = buildValueMap();
        const eqUsage = getLetterUsageStats(getVisibleEquations());

        ALPHABET.forEach((char) => {
          const val = cipherLedger[char];
          const hasVal = isValidLedgerNumber(val);
          const isDuplicate = hasVal && (valMap[val] || []).length > 1;
          const usage = eqUsage[char] || { total: 0, pending: 0 };

          const card = document.createElement('div');
          card.className = 'letter-node-box';
          card.id = `letter-card-${char}`;
          if (hasVal) card.classList.add('has-value');
          if (isDuplicate) card.classList.add('has-conflict');
          if (!hasVal && usage.pending > 0) card.classList.add('is-pending-clue');

          const statusText = hasVal
            ? (isDuplicate ? `⚠ Dup (${val})` : `Val: ${val}`)
            : (usage.pending > 0 ? `${usage.pending} open eq` : 'Unassigned');

          card.innerHTML = `
            <div class="letter-node-header">
              <span class="letter-char">${char}</span>
              <button type="button" class="letter-eq-pill ${usage.pending > 0 ? 'has-open' : ''}" data-filter-letter="${char}" title="Filter ${usage.total} equation(s) using ${char}" aria-label="Filter equations using letter ${char} (${usage.total})">${usage.total}</button>
            </div>
            <input type="number" min="1" max="26" class="letter-val-input" data-letter="${char}" aria-label="Value for letter ${char}" placeholder="—" value="${hasVal ? val : ''}" autocomplete="off">
            <span class="letter-status-indicator">${statusText}</span>
          `;

          const inputEl = card.querySelector('.letter-val-input');
          bindLedgerInput(inputEl, char);

          const filterPill = card.querySelector('.letter-eq-pill');
          filterPill.addEventListener('click', () => {
            toggleLetterFilter(char);
          });

          alphabetGridEl.appendChild(card);
        });
      }

      // Render Interactive 1–26 Available Numbers Pool
      function renderNumberPool() {
        if (!numberPoolEl) return;
        const valMap = buildValueMap();
        if (numberPoolEl.childElementCount !== 26) {
          numberPoolEl.innerHTML = '';
          for (let n = 1; n <= 26; n++) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pool-num-chip is-free';
            btn.setAttribute('data-pool-num', String(n));
            btn.innerHTML = `<span class="pool-n">${n}</span><span class="pool-let">free</span>`;
            btn.addEventListener('pointerdown', (e) => {
              e.preventDefault();
            });
            btn.addEventListener('click', () => {
              const assigned = buildValueMap()[n] || [];
              if (assigned.length === 1) {
                const owner = assigned[0];
                setFocusedLetter(owner);
                const targetInput = document.querySelector(`#letter-card-${owner} .letter-val-input`);
                if (targetInput) targetInput.focus();
                if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
                return;
              }
              if (assigned.length > 1) {
                activeEqFilter = 'conflicts';
                activeLetterFilter = null;
                updateAllLedgerUI(null, true);
                if (typeof sfx !== 'undefined' && sfx.playLedgerWarn) sfx.playLedgerWarn();
                return;
              }
              const targetLetter = focusedLedgerLetter;
              if (!targetLetter) {
                if (numberPoolSummaryEl) {
                  numberPoolSummaryEl.textContent = `First click/focus any letter box (like W or N), then click ${n} to assign it.`;
                }
                if (typeof sfx !== 'undefined' && sfx.playLedgerWarn) sfx.playLedgerWarn();
                return;
              }
              handleLedgerInputEvent(targetLetter, String(n), document.querySelector(`#letter-card-${targetLetter} .letter-val-input`));
            });
            numberPoolEl.appendChild(btn);
          }
        }

        let freeCount = 0;
        let dupCount = 0;
        for (let n = 1; n <= 26; n++) {
          const chip = numberPoolEl.querySelector(`[data-pool-num="${n}"]`);
          if (!chip) continue;
          const owners = valMap[n] || [];
          const letEl = chip.querySelector('.pool-let');
          chip.classList.remove('is-free', 'is-used', 'is-conflict');
          if (owners.length === 0) {
            freeCount++;
            chip.classList.add('is-free');
            if (letEl) letEl.textContent = 'free';
            chip.setAttribute('aria-label', `Number ${n}, available`);
            chip.title = focusedLedgerLetter ? `Assign ${n} to ${focusedLedgerLetter}` : `Number ${n} is free`;
          } else if (owners.length === 1) {
            chip.classList.add('is-used');
            if (letEl) letEl.textContent = owners[0];
            chip.setAttribute('aria-label', `Number ${n}, assigned to ${owners[0]}`);
            chip.title = `${n} is assigned to ${owners[0]}`;
          } else {
            dupCount++;
            chip.classList.add('is-conflict');
            if (letEl) letEl.textContent = owners.join('/');
            chip.setAttribute('aria-label', `Number ${n}, duplicate on ${owners.join(' and ')}`);
            chip.title = `Duplicate ${n} on ${owners.join(' and ')}`;
          }
        }

        if (numberPoolSummaryEl) {
          numberPoolSummaryEl.textContent = dupCount > 0
            ? `${freeCount} free · ${dupCount} duplicate value${dupCount > 1 ? 's' : ''} highlighted in red`
            : (focusedLedgerLetter
                ? `${freeCount} free · click a free number to assign to [${focusedLedgerLetter}]`
                : `${freeCount} free · focus any letter box, then click a free number`);
        }
      }

      // Drag & Drop / Touch Reordering Engine (Handle or header drag; 2-column grid safe)
      let draggedEqItem = null;

      function setupEquationDragAndDrop(item, eqId) {
        item.setAttribute('draggable', 'true');

        const shouldInsertBefore = (clientX, clientY, targetRect) => {
          const itemRect = item.getBoundingClientRect();
          if (Math.abs(itemRect.top - targetRect.top) < targetRect.height * 0.6) {
            return clientX < (targetRect.left + targetRect.width / 2);
          }
          return clientY < (targetRect.top + targetRect.height / 2);
        };

        // Prevent dragging when clicking inside interactive elements
        item.addEventListener('mousedown', (e) => {
          if (e.target.closest('input, button, label')) {
            item.setAttribute('draggable', 'false');
          } else {
            item.setAttribute('draggable', 'true');
          }
        });

        // HTML5 Desktop Drag Events
        item.addEventListener('dragstart', (e) => {
          if (e.target.closest('input, button, label')) {
            e.preventDefault();
            return;
          }
          draggedEqItem = item;
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', eqId);
          setTimeout(() => {
            if (draggedEqItem) draggedEqItem.classList.add('is-dragging');
          }, 0);
        });

        item.addEventListener('dragend', () => {
          if (draggedEqItem) {
            draggedEqItem.classList.remove('is-dragging');
            draggedEqItem = null;
          }
          if (clueEquationsContainer) {
            clueEquationsContainer.querySelectorAll('.clue-equation-item').forEach(el => {
              el.classList.remove('drag-over-top', 'drag-over-bottom');
            });
          }
        });

        item.addEventListener('dragover', (e) => {
          e.preventDefault();
          if (!draggedEqItem || draggedEqItem === item) return;
          e.dataTransfer.dropEffect = 'move';

          const rect = item.getBoundingClientRect();
          if (shouldInsertBefore(e.clientX, e.clientY, rect)) {
            item.classList.add('drag-over-top');
            item.classList.remove('drag-over-bottom');
          } else {
            item.classList.add('drag-over-bottom');
            item.classList.remove('drag-over-top');
          }
        });

        item.addEventListener('dragleave', () => {
          item.classList.remove('drag-over-top', 'drag-over-bottom');
        });

        item.addEventListener('drop', (e) => {
          e.preventDefault();
          item.classList.remove('drag-over-top', 'drag-over-bottom');
          if (!draggedEqItem || draggedEqItem === item) return;

          const rect = item.getBoundingClientRect();
          if (shouldInsertBefore(e.clientX, e.clientY, rect)) {
            clueEquationsContainer.insertBefore(draggedEqItem, item);
          } else {
            clueEquationsContainer.insertBefore(draggedEqItem, item.nextSibling);
          }

          saveEquationsOrder();
          if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
        });

        // Touch & Pointer hold-and-drag support
        item.addEventListener('pointerdown', (e) => {
          if (e.target.closest('input, button, label')) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;

          const isDirectHandle = !!e.target.closest('.eq-drag-handle');
          let dragTimer = null;
          let activePointerDrag = false;
          const startClientY = e.clientY;

          const activatePointerDrag = () => {
            activePointerDrag = true;
            draggedEqItem = item;
            item.classList.add('is-dragging');
            if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
          };

          if (isDirectHandle) {
            activatePointerDrag();
          } else {
            dragTimer = setTimeout(activatePointerDrag, 220);
          }

          const onPointerMove = (moveEvt) => {
            if (!activePointerDrag) {
              if (Math.abs(moveEvt.clientY - startClientY) > 8) {
                clearTimeout(dragTimer);
              }
              return;
            }

            moveEvt.preventDefault();
            const elements = document.elementsFromPoint(moveEvt.clientX, moveEvt.clientY);
            const targetCard = elements.find(el => el.classList && el.classList.contains('clue-equation-item') && el !== item);

            clueEquationsContainer.querySelectorAll('.clue-equation-item').forEach(el => {
              if (el !== targetCard) el.classList.remove('drag-over-top', 'drag-over-bottom');
            });

            if (targetCard && clueEquationsContainer.contains(targetCard)) {
              const rect = targetCard.getBoundingClientRect();
              if (shouldInsertBefore(moveEvt.clientX, moveEvt.clientY, rect)) {
                targetCard.classList.add('drag-over-top');
                targetCard.classList.remove('drag-over-bottom');
              } else {
                targetCard.classList.add('drag-over-bottom');
                targetCard.classList.remove('drag-over-top');
              }
            }
          };

          const onPointerUp = (upEvt) => {
            clearTimeout(dragTimer);
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
            window.removeEventListener('pointercancel', onPointerUp);

            if (!activePointerDrag) return;
            activePointerDrag = false;
            item.classList.remove('is-dragging');

            const elements = document.elementsFromPoint(upEvt.clientX, upEvt.clientY);
            const targetCard = elements.find(el => el.classList && el.classList.contains('clue-equation-item') && el !== item);

            if (targetCard && clueEquationsContainer.contains(targetCard)) {
              const rect = targetCard.getBoundingClientRect();
              if (shouldInsertBefore(upEvt.clientX, upEvt.clientY, rect)) {
                clueEquationsContainer.insertBefore(item, targetCard);
              } else {
                clueEquationsContainer.insertBefore(item, targetCard.nextSibling);
              }
              saveEquationsOrder();
              if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
            }

            clueEquationsContainer.querySelectorAll('.clue-equation-item').forEach(el => {
              el.classList.remove('drag-over-top', 'drag-over-bottom');
            });
            draggedEqItem = null;
          };

          window.addEventListener('pointermove', onPointerMove, { passive: false });
          window.addEventListener('pointerup', onPointerUp);
          window.addEventListener('pointercancel', onPointerUp);
        });
      }

      // Render Clue Equations DOM with Inline Editable Slots (Option C)
      function renderClueEquations() {
        if (!clueEquationsContainer) return;
        clueEquationsContainer.innerHTML = '';

        const equationsToRender = getSortedEquations();

        equationsToRender.forEach(eq => {
          const item = document.createElement('div');
          item.className = 'clue-equation-item';
          item.id = `eq-item-${eq.id}`;
          item.setAttribute('data-l1', eq.l1);
          item.setAttribute('data-l2', eq.l2);

          const opSymbol = isProportion(eq) ? '× 2 =' : ((eq.op === '-') ? '−' : '+');
          const v1 = cipherLedger[eq.l1];
          const v2 = cipherLedger[eq.l2];
          const val1Str = isValidLedgerNumber(v1) ? v1 : '';
          const val2Str = isValidLedgerNumber(v2) ? v2 : '';
          const targetHtml = isProportion(eq) ? '' : `<span class="inline-eq-op">=</span><span class="inline-eq-target">${eq.target}${eq.unit}</span>`;
          const openTag = eq.requires ? `<span class="eq-open-badge" id="eq-badge-${eq.id}">Open</span>` : '';

          item.innerHTML = `
            <div class="clue-eq-top-row">
              <div class="clue-eq-left-group">
                <div class="eq-drag-handle" title="Hold & drag to reorder">
                  <svg width="10" height="16" viewBox="0 0 12 18" fill="currentColor" aria-hidden="true">
                    <circle cx="3" cy="3" r="1.5"/><circle cx="9" cy="3" r="1.5"/>
                    <circle cx="3" cy="9" r="1.5"/><circle cx="9" cy="9" r="1.5"/>
                    <circle cx="3" cy="15" r="1.5"/><circle cx="9" cy="15" r="1.5"/>
                  </svg>
                </div>
                <div class="clue-eq-meta">
                  <span class="clue-eq-station">${eq.station}</span>
                  <div class="clue-eq-name-row">
                    <span class="clue-eq-name">${eq.name}</span>
                    ${openTag}
                  </div>
                </div>
              </div>
            </div>

            <div class="clue-eq-formula-line">
              <label class="inline-eq-slot" id="eq-slot1-${eq.id}">
                <span class="inline-slot-char">${eq.l1}</span>
                <input type="number" min="1" max="26" class="eq-inline-input eq-number-input eq-input-${eq.l1}" data-letter="${eq.l1}" aria-label="${eq.name} value for ${eq.l1}" placeholder="—" value="${val1Str}" autocomplete="off">
              </label>
              <span class="inline-eq-op">${opSymbol}</span>
              <label class="inline-eq-slot" id="eq-slot2-${eq.id}">
                <span class="inline-slot-char">${eq.l2}</span>
                <input type="number" min="1" max="26" class="eq-inline-input eq-number-input eq-input-${eq.l2}" data-letter="${eq.l2}" aria-label="${eq.name} value for ${eq.l2}" placeholder="—" value="${val2Str}" autocomplete="off">
              </label>
              ${targetHtml}
            </div>

            <div class="clue-eq-footer-row">
              <span class="clue-eq-live-values waiting" id="eq-live-${eq.id}">Assign values</span>
              <button type="button" class="eq-action-btn eq-btn-check" id="eq-btn-check-${eq.id}" title="Toggle equation resolved status">
                <span class="check-icon" aria-hidden="true">○</span>
                <span class="check-label">Resolve</span>
              </button>
            </div>
          `;

          setupEquationDragAndDrop(item, eq.id);

          const checkBtn = item.querySelector(`#eq-btn-check-${eq.id}`);
          checkBtn.addEventListener('click', () => {
            if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
            resolvedEquations[eq.id] = !resolvedEquations[eq.id];
            saveResolvedEquations();
            updateClueEquationsUI(null, true);
          });

          item.querySelectorAll('.eq-inline-input').forEach(input => {
            const ch = input.getAttribute('data-letter');
            bindLedgerInput(input, ch, eq.id);
          });

          item.addEventListener('click', (e) => {
            if (e.target.closest('button, input')) return;
            document.dispatchEvent(new CustomEvent('ledger:focus-eq', { detail: eq.id }));
          });

          clueEquationsContainer.appendChild(item);
        });
      }

      // Wire Equation Filter Tabs
      eqFilterTabEls.forEach(tab => {
        tab.addEventListener('click', () => {
          const next = tab.getAttribute('data-eq-filter') || 'all';
          activeEqFilter = next;
          stickySessionVisibleEqIds.clear();
          if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
          updateClueEquationsUI(null, true);
        });
      });

      if (eqLetterFilterBadge) {
        eqLetterFilterBadge.addEventListener('click', () => toggleLetterFilter(activeLetterFilter));
      }
      if (btnClearLetterFilter) {
        btnClearLetterFilter.addEventListener('click', () => toggleLetterFilter(activeLetterFilter));
      }
      if (btnShowAllEq) {
        btnShowAllEq.addEventListener('click', () => {
          activeEqFilter = 'all';
          activeLetterFilter = null;
          stickySessionVisibleEqIds.clear();
          if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
          updateAllLedgerUI(null, true);
        });
      }

      document.addEventListener('ledger:balance-active', (e) => {
        const activeId = e && e.detail ? e.detail : null;
        if (!clueEquationsContainer) return;
        clueEquationsContainer.querySelectorAll('.clue-equation-item').forEach(card => {
          card.classList.toggle('is-on-balance', card.id === `eq-item-${activeId}`);
        });
      });

      // Update Clue Equations UI in-place (bug-safe sync, filter counts & visibility)
      function updateClueEquationsUI(activeChar, skipSound) {
        if (!clueEquationsContainer) return;

        const valMap = buildValueMap();
        let resolvedDirty = false;
        const visibleEquations = getVisibleEquations();
        const counts = { all: visibleEquations.length, pending: 0, resolved: 0, conflicts: 0 };
        let shownCount = 0;

        visibleEquations.forEach(eq => {
          const card = document.getElementById(`eq-item-${eq.id}`);
          if (!card) return;

          const v1 = cipherLedger[eq.l1];
          const v2 = cipherLedger[eq.l2];
          const hasV1 = isValidLedgerNumber(v1);
          const hasV2 = isValidLedgerNumber(v2);
          const dup1 = hasV1 && (valMap[v1] || []).length > 1;
          const dup2 = hasV2 && (valMap[v2] || []).length > 1;
          const opSymbol = (eq.op === '-') ? '−' : '+';

          // Sync inline input values safely
          const in1 = card.querySelector(`.eq-input-${eq.l1}`);
          const in2 = card.querySelector(`.eq-input-${eq.l2}`);
          if (in1 && document.activeElement !== in1) in1.value = hasV1 ? v1 : '';
          if (in2 && document.activeElement !== in2) in2.value = hasV2 ? v2 : '';

          const slot1 = document.getElementById(`eq-slot1-${eq.id}`);
          const slot2 = document.getElementById(`eq-slot2-${eq.id}`);
          if (slot1) {
            slot1.classList.toggle('is-filled', hasV1);
            slot1.classList.toggle('is-missing', !hasV1);
            slot1.classList.toggle('is-conflict', dup1);
          }
          if (slot2) {
            slot2.classList.toggle('is-filled', hasV2);
            slot2.classList.toggle('is-missing', !hasV2);
            slot2.classList.toggle('is-conflict', dup2);
          }

          let liveText = '';
          let stateClass = 'waiting';
          let imbalanced = false;

          if (hasV1 && hasV2) {
            const check = equationCheck(eq, v1, v2);
            if (check.ok) {
              stateClass = 'is-balanced';
              liveText = dup1 || dup2
                ? `${check.line} · ⚠ Duplicate value`
                : `✓ Balanced · ${check.line}`;
              if (resolvedEquations[eq.id] === undefined || activeChar === eq.l1 || activeChar === eq.l2) {
                if (resolvedEquations[eq.id] !== true) {
                  resolvedEquations[eq.id] = true;
                  resolvedDirty = true;
                }
              }
            } else {
              stateClass = 'is-imbalanced';
              imbalanced = true;
              liveText = `⚠ Not balanced · ${check.line}`;
              // Bugfix: if numbers no longer satisfy the equation, revoke Resolved automatically
              if (resolvedEquations[eq.id] === true) {
                resolvedEquations[eq.id] = false;
                resolvedDirty = true;
              }
            }
          } else {
            if (resolvedEquations[eq.id] === true) {
              resolvedEquations[eq.id] = false;
              resolvedDirty = true;
            }
            if (isProportion(eq)) {
              liveText = hasV1 ? `${v1} × 2 = [${eq.l2}]?` : hasV2 ? `[${eq.l1}] × 2 = ${v2}?` : `Proportion · [${eq.l1}] × 2 = [${eq.l2}]`;
            } else if (hasV1) {
              liveText = `Need ${eq.l2} (${v1} ${opSymbol} [${eq.l2}] = ${eq.target})`;
            } else if (hasV2) {
              liveText = `Need ${eq.l1} ([${eq.l1}] ${opSymbol} ${v2} = ${eq.target})`;
            } else {
              liveText = `Need ${eq.l1} & ${eq.l2}`;
            }
          }

          const isResolved = !!resolvedEquations[eq.id];
          const hasConflict = imbalanced || dup1 || dup2;
          if (isResolved) counts.resolved++; else counts.pending++;
          if (hasConflict) counts.conflicts++;

          const liveBadge = document.getElementById(`eq-live-${eq.id}`);
          if (liveBadge) {
            liveBadge.className = `clue-eq-live-values ${stateClass}`;
            liveBadge.textContent = liveText;
          }

          card.classList.toggle('is-resolved', isResolved);
          card.classList.toggle('is-imbalanced-card', imbalanced);
          card.classList.toggle('is-pending-desert', !isResolved && !!eq.requires);
          card.classList.toggle('is-letter-highlight', !!focusedLedgerLetter && (eq.l1 === focusedLedgerLetter || eq.l2 === focusedLedgerLetter));

          const openBadge = document.getElementById(`eq-badge-${eq.id}`);
          if (openBadge) openBadge.hidden = isResolved;

          const checkBtn = document.getElementById(`eq-btn-check-${eq.id}`);
          if (checkBtn) {
            checkBtn.classList.toggle('is-resolved', isResolved);
            const checkIcon = checkBtn.querySelector('.check-icon');
            const checkLabel = checkBtn.querySelector('.check-label');
            if (checkIcon) checkIcon.textContent = isResolved ? '✓' : '○';
            if (checkLabel) checkLabel.textContent = isResolved ? 'Resolved' : 'Resolve';
          }

          // Keep a card visible in the current filtered view if the user just solved/modified it here
          if (activeChar && (activeChar === eq.l1 || activeChar === eq.l2) && !card.hidden) {
            stickySessionVisibleEqIds.add(eq.id);
          }

          // Filter visibility (keep in DOM so document.querySelectorAll('.clue-equation-item') sees all unlocked)
          let matchFilter = true;
          if (activeEqFilter === 'pending') matchFilter = !isResolved;
          else if (activeEqFilter === 'resolved') matchFilter = isResolved;
          else if (activeEqFilter === 'conflicts') matchFilter = hasConflict;
          const matchLetter = !activeLetterFilter || eq.l1 === activeLetterFilter || eq.l2 === activeLetterFilter;
          const showCard = (matchFilter || stickySessionVisibleEqIds.has(eq.id)) && matchLetter;
          card.hidden = !showCard;
          if (showCard) shownCount++;
        });

        if (resolvedDirty) saveResolvedEquations();

        if (sanctuaryStatusPill) {
          sanctuaryStatusPill.innerText = `${counts.resolved} / ${counts.all} Equations Resolved`;
          sanctuaryStatusPill.classList.toggle('all-balanced', counts.all > 0 && counts.resolved === counts.all);
        }

        // Sync Filter Tabs & Empty State
        const tabCounts = { pending: counts.pending, all: counts.all, resolved: counts.resolved, conflicts: counts.conflicts };
        eqFilterTabEls.forEach(tab => {
          const mode = tab.getAttribute('data-eq-filter');
          const countEl = document.getElementById(`eq-count-${mode}`);
          if (countEl) countEl.textContent = String(tabCounts[mode] || 0);
          if (mode === 'conflicts') tab.hidden = counts.conflicts === 0 && activeEqFilter !== 'conflicts';
          const isAct = mode === activeEqFilter;
          tab.classList.toggle('is-active', isAct);
          tab.setAttribute('aria-selected', isAct ? 'true' : 'false');
        });

        if (eqLetterFilterBadge) {
          eqLetterFilterBadge.hidden = !activeLetterFilter;
          if (activeLetterFilter) eqLetterFilterBadge.textContent = `Letter: ${activeLetterFilter} ×`;
        }
        if (btnClearLetterFilter) {
          btnClearLetterFilter.hidden = !activeLetterFilter;
        }
        if (eqEmptyState && eqEmptyMsg) {
          eqEmptyState.hidden = shownCount > 0;
          if (shownCount === 0) {
            eqEmptyMsg.textContent = activeLetterFilter
              ? `No ${activeEqFilter === 'all' ? '' : activeEqFilter + ' '}equations use letter ${activeLetterFilter}.`
              : (activeEqFilter === 'pending'
                  ? 'All unlocked equations are balanced and resolved!'
                  : activeEqFilter === 'conflicts'
                    ? 'No duplicate letters or imbalanced equations detected.'
                    : 'No resolved equations yet.');
          }
        }

        // Sync Tactical HUD
        const assignedCount = ALPHABET.filter(ch => isValidLedgerNumber(cipherLedger[ch])).length;
        let dupNumbersCount = 0;
        Object.keys(valMap).forEach(k => { if (valMap[k].length > 1) dupNumbersCount++; });
        const alertCount = counts.conflicts + dupNumbersCount;

        if (hudLettersCount) hudLettersCount.textContent = `${assignedCount} / 26`;
        if (hudLettersPill) hudLettersPill.classList.toggle('is-complete', assignedCount === 26 && dupNumbersCount === 0);
        if (hudEquationsCount) hudEquationsCount.textContent = `${counts.resolved} / ${counts.all}`;
        if (hudEquationsPill) hudEquationsPill.classList.toggle('is-complete', counts.all > 0 && counts.resolved === counts.all && counts.conflicts === 0);
        if (hudConflictsPill && hudConflictsCount) {
          hudConflictsPill.hidden = alertCount === 0;
          hudConflictsCount.textContent = String(alertCount);
        }
        if (ledgerProgressFill) {
          ledgerProgressFill.style.width = `${Math.round((assignedCount / 26) * 100)}%`;
        }
        if (alphabetStatusPill) {
          alphabetStatusPill.textContent = `${assignedCount} / 26 Assigned`;
          alphabetStatusPill.classList.toggle('all-balanced', assignedCount === 26 && dupNumbersCount === 0);
        }
      }

      // Update All Ledger UI (Alphabet Grid, Number Pool, Equations & HUD)
      function updateAllLedgerUI(activeChar, skipSound) {
        document.dispatchEvent(new CustomEvent('ledger:changed', { detail: activeChar || null }));
        const valMap = buildValueMap();
        const eqUsage = getLetterUsageStats(getVisibleEquations());

        updateClueEquationsUI(activeChar, skipSound);

        ALPHABET.forEach(char => {
          const card = document.getElementById(`letter-card-${char}`);
          if (!card) return;
          const val = cipherLedger[char];
          const hasVal = isValidLedgerNumber(val);
          const isDuplicate = hasVal && (valMap[val] || []).length > 1;
          const usage = eqUsage[char] || { total: 0, pending: 0 };

          card.classList.toggle('has-value', hasVal);
          card.classList.toggle('has-conflict', isDuplicate);
          card.classList.toggle('is-pending-clue', !hasVal && usage.pending > 0);
          card.classList.toggle('is-filtered-letter', activeLetterFilter === char);

          const eqPill = card.querySelector('.letter-eq-pill');
          if (eqPill) {
            eqPill.textContent = String(usage.total);
            eqPill.classList.toggle('has-open', usage.pending > 0);
            eqPill.classList.toggle('is-active', activeLetterFilter === char);
          }

          const inputEl = card.querySelector('.letter-val-input');
          if (inputEl && document.activeElement !== inputEl) {
            inputEl.value = hasVal ? val : '';
          }

          const statusEl = card.querySelector('.letter-status-indicator');
          if (statusEl) {
            if (isDuplicate) {
              statusEl.textContent = `⚠ Dup (${val})`;
            } else if (hasVal) {
              statusEl.textContent = `Val: ${val}`;
            } else if (usage.pending > 0) {
              statusEl.textContent = `${usage.pending} open eq`;
            } else {
              statusEl.textContent = 'Unassigned';
            }
          }
        });

        renderNumberPool();
      }

      // Copy Ledger Summary Action
      if (btnCopyLedger) {
        btnCopyLedger.addEventListener('click', () => {
          if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();

          const valMap = buildValueMap();
          const freeNums = [];
          for (let n = 1; n <= 26; n++) {
            if (!valMap[n] || valMap[n].length === 0) freeNums.push(n);
          }

          let text = '=========================================\n';
          text += "THE ECLIPSE ORDER · THE CIPHER LEDGER\n";
          text += `${currentSeeker}'s Celestial Cryptanalysis Summary\n`;
          text += '=========================================\n\n';

          text += '[Alphabet Numerical Values (1-26)]\n';
          const chunks = [];
          for (let i = 0; i < ALPHABET.length; i += 6) {
            const slice = ALPHABET.slice(i, i + 6).map(ch => {
              const v = cipherLedger[ch];
              return `${ch}: ${isValidLedgerNumber(v) ? v : '—'}`;
            });
            chunks.push(slice.join(' | '));
          }
          text += chunks.join('\n') + '\n';
          text += `Free numbers (${freeNums.length}): ${freeNums.length ? freeNums.join(', ') : 'None'}\n\n`;

          text += '[Coordinate Equations & Status]\n';
          const equationsToExport = getSortedEquations();
          equationsToExport.forEach(eq => {
            const v1 = cipherLedger[eq.l1];
            const v2 = cipherLedger[eq.l2];
            const hasBoth = isValidLedgerNumber(v1) && isValidLedgerNumber(v2);
            const isRes = !!resolvedEquations[eq.id];
            const resStatus = isRes ? '[RESOLVED ✓]' : '[PENDING]';
            if (hasBoth) {
              const check = equationCheck(eq, v1, v2);
              text += `• ${eq.name}: ${equationFormula(eq)} | Values: ${check.line} [${check.ok ? 'BALANCED' : 'IMBALANCED'}] ${resStatus}\n`;
            } else {
              text += `• ${eq.name}: ${equationFormula(eq)} [Awaiting letter values] ${resStatus}\n`;
            }
          });

          navigator.clipboard.writeText(text).then(() => {
            if (copyBtnText) copyBtnText.innerText = 'Copied! ✓';
            setTimeout(() => {
              if (copyBtnText) copyBtnText.innerText = 'Copy Notes';
            }, 2000);
          }).catch(() => {
            alert('Failed to copy to clipboard automatically.');
          });
        });
      }

      // A desert equation unlocks when its station is solved: show it next time the Ledger opens, without a reload
      function refreshLedgerUnlocks() {
        if (!clueEquationsContainer) return;
        const rendered = clueEquationsContainer.querySelectorAll('.clue-equation-item').length;
        if (rendered !== getVisibleEquations().length) {
          renderAlphabetGrid();
          renderClueEquations();
          pickDefaultEqFilter();
          updateAllLedgerUI(null, true);
        }
      }
      window.refreshLedgerUnlocks = refreshLedgerUnlocks;
      document.querySelectorAll('[data-view="view-cipher"]').forEach(btn => btn.addEventListener('click', refreshLedgerUnlocks));

      // Reset All Letters Action (Sandbox-only for Carles via CSS visibility)
      if (btnResetLedger) {
        btnResetLedger.addEventListener('click', () => {
          if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
          const ok = confirm(`Reset all alphabet letter assignments and resolved equations for ${currentSeeker}?`);
          if (ok) {
            cipherLedger = {};
            resolvedEquations = {};
            saveCipherLedger();
            saveResolvedEquations();
            renderAlphabetGrid();
            renderClueEquations();
            pickDefaultEqFilter();
            updateAllLedgerUI(null, true);
          }
        });
      }

      // Sanctuary Gate Authentication Form & Session Management
      const gateOverlay = document.getElementById('sanctuary-gate-overlay');
      const gateForm = document.getElementById('gate-auth-form');
      const gateUser = document.getElementById('gate-username');
      const gatePass = document.getElementById('gate-password');
      const gateError = document.getElementById('gate-error-msg');
      const btnSeekerSwitch = document.getElementById('btn-seeker-switch');

      // Check Session Authentication on Arrival (never changes the saved seeker)
      const urlAuthParams = new URLSearchParams(window.location.search);
      const isLocalHostEnvironment = window.location.protocol === 'file:' ||
                                     window.location.hostname === 'localhost' ||
                                     window.location.hostname === '127.0.0.1';
      if (urlAuthParams.get('auth') === '1' || isLocalHostEnvironment) {
        sessionStorage.setItem('the_eclipse_session_authenticated', 'true');
      }
      const isSessionAuth = (sessionStorage.getItem('the_eclipse_session_authenticated') === 'true') ||
                            (typeof window.__gateIsOpen === 'function' && window.__gateIsOpen()) ||
                            isLocalHostEnvironment;
      if (isSessionAuth && gateOverlay) {
        gateOverlay.classList.add('gate-hidden');
      } else if (gateOverlay) {
        gateOverlay.classList.remove('gate-hidden');
        if (gateUser) gateUser.value = currentSeeker;
      }

      // Initial Profile Load
      loadCurrentProfile();

      if (gateForm) {
        gateForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const username = (gateUser.value || '').trim();
          const userKey = username.toLowerCase();
          const password = (gatePass.value || '').trim();

          const account = VALID_ACCOUNTS[userKey];
          if (account && account.pass === password) {
            // Switch Seeker → successful login: the ONLY path that may change the active profile
            if (gateError) gateError.style.display = 'none';
            const seekerBefore = currentSeeker;
            persistActiveSeeker(account.name);
            sessionStorage.setItem('the_eclipse_session_authenticated', 'true');
            // A different seeker brings a different adventure: reload so every game reads their progress
            if (normalizeSeekerName(account.name) !== seekerBefore) {
              window.location.reload();
              return;
            }
            if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
            if (gateOverlay) gateOverlay.classList.add('gate-hidden');
            gatePass.value = '';
            loadCurrentProfile();
          } else {
            // Authentication Failure — keep previous seeker untouched
            if (gateError) {
              gateError.style.display = 'block';
            }
            gatePass.value = '';
            gatePass.focus();
          }
        });
      }

      // Switch Seeker: opens the gate only. Profile stays until login succeeds.
      if (btnSeekerSwitch) {
        btnSeekerSwitch.addEventListener('click', () => {
          if (typeof sfx !== 'undefined' && sfx.playMechanicalClick) sfx.playMechanicalClick();
          if (gateOverlay) {
            sessionStorage.removeItem('the_eclipse_session_authenticated');
            try { localStorage.removeItem('the_eclipse_gate_ok_at'); } catch (e) {}
            if (gateError) gateError.style.display = 'none';
            gateOverlay.classList.remove('gate-hidden');
            if (gateUser) {
              // Prefill the OTHER name as a hint only; profile does not change until login succeeds
              gateUser.value = (currentSeeker.toLowerCase() === 'silvia') ? 'Carles' : 'Silvia';
              if (gatePass) gatePass.value = '';
              setTimeout(() => {
                if (gatePass) gatePass.focus();
              }, 100);
            }
          }
        });
      }

      // F5 / back-forward cache: always re-assert the saved seeker (never invent a new one)
      function restoreSavedSeekerOnReload() {
        const saved = normalizeSeekerName(localStorage.getItem('the_eclipse_active_seeker'));
        if (!saved) return;
        if (saved !== currentSeeker || document.body.getAttribute('data-active-seeker') !== saved.toLowerCase()) {
          persistActiveSeeker(saved);
          if (typeof loadCurrentProfile === 'function') loadCurrentProfile();
        } else {
          try { document.body.setAttribute('data-active-seeker', saved.toLowerCase()); } catch (e) {}
        }
      }
      window.addEventListener('pageshow', restoreSavedSeekerOnReload);
      window.addEventListener('focus', restoreSavedSeekerOnReload);

      // 7. Multi-Layered Cosmic Starfield & Dynamic Weather Canvas
      const initialActiveSec = document.querySelector('.hub-view-section.active');
      const initialActiveId = initialActiveSec ? initialActiveSec.id : 'view-trail';
      if (!document.body.getAttribute('data-active-view')) {
        document.body.setAttribute('data-active-view', initialActiveId);
      }
      if (initialActiveId === 'view-trail') {
        document.body.classList.add('constellation-trail');
      }
      const canvas = document.getElementById('ambient-stars');
      if (canvas) {
        const ctx = canvas.getContext('2d');
        let w = canvas.width = window.innerWidth;
        let h = canvas.height = window.innerHeight;

        window.addEventListener('resize', () => {
          w = canvas.width = window.innerWidth;
          h = canvas.height = window.innerHeight;
          initStars();
          initSand();
          initConstellations();
        });

        let stars = [];
        let shootingStars = [];
        let sand = [];
        let constellations = [];

        function initStars() {
          stars = [];
          const count = Math.floor((w * h) / 8000);
          for (let i = 0; i < count; i++) {
            // Chromatic mix: golden, cyan, icy white
            const colorType = Math.random();
            let color = 'rgba(255, 224, 153, '; // gold
            if (colorType > 0.7) color = 'rgba(79, 227, 193, '; // cyan
            else if (colorType > 0.5) color = 'rgba(230, 240, 255, '; // white

            stars.push({
              x: Math.random() * w,
              y: Math.random() * h,
              r: Math.random() * 1.5 + 0.3,
              a: Math.random() * 0.7 + 0.25,
              color: color,
              speed: Math.random() * 0.015 + 0.005,
              phase: Math.random() * Math.PI * 2
            });
          }
        }
        initStars();

        // Faint constellation figures (3 to 6 linked stars) for the Constellation Trail backdrop
        function initConstellations() {
          constellations = [];
          const figures = Math.max(5, Math.floor(w / 230));
          for (let f = 0; f < figures; f++) {
            const pts = [];
            let x = 60 + Math.random() * (w - 120);
            let y = 40 + Math.random() * (h - 80);
            const n = 3 + Math.floor(Math.random() * 4);
            for (let k = 0; k < n; k++) {
              pts.push({ x: x, y: y, r: 1.5 + Math.random() * 1.5, ph: Math.random() * Math.PI * 2 });
              x = Math.max(20, Math.min(w - 20, x + 24 + (Math.random() * 2 - 1) * 120));
              y = Math.max(20, Math.min(h - 20, y + (Math.random() * 2 - 1) * 100));
            }
            constellations.push(pts);
          }
        }
        initConstellations();

        function initSand() {
          sand = [];
          const count = Math.floor((w * h) / 14000);
          for (let i = 0; i < count; i++) {
            sand.push({
              x: Math.random() * w,
              y: Math.random() * h,
              r: Math.random() * 1.1 + 0.25,
              vx: -(0.25 + Math.random() * 0.7),
              vy: 0.12 + Math.random() * 0.4,
              a: 0.04 + Math.random() * 0.12
            });
          }
        }
        initSand();

        function trailIsActive() {
          const trail = document.getElementById('view-trail');
          return !!(trail && trail.classList.contains('active'));
        }

        function maybeSpawnShootingStar() {
          if (shootingStars.length < 2 && Math.random() < 0.007) {
            shootingStars.push({
              x: Math.random() * w * 0.8,
              y: Math.random() * h * 0.4,
              len: Math.random() * 80 + 60,
              speed: Math.random() * 7 + 9,
              angle: (Math.PI / 4) + (Math.random() * 0.2 - 0.1),
              opacity: 1
            });
          }
        }

        let lastStarsTime = 0;
        const targetFPS = 24;
        const frameInterval = 1000 / targetFPS; // 41.67 ms

        function renderStars(timestamp) {
          requestAnimationFrame(renderStars);
          if (document.hidden || window.__eclipseGameOpen) return; // Completely idle in background tabs, and under a game window

          const elapsed = timestamp - lastStarsTime;
          if (elapsed < frameInterval) return;
          lastStarsTime = timestamp - (elapsed % frameInterval);

          ctx.clearRect(0, 0, w, h);
          const t = timestamp * 0.001;
          const activeView = document.body.getAttribute('data-active-view') || (trailIsActive() ? 'view-trail' : '');
          const onTrail = activeView === 'view-trail';
          const onMessenger = activeView === 'view-field-wire';
          const onTransmissions = activeView === 'view-transmissions';
          const onArchives = activeView === 'view-archives';

          if (onMessenger) {
            // The Cliffside Workshop: Warm artisan forge embers & floating candlelight dust motes
            for (let i = 0; i < sand.length; i++) {
              const g = sand[i];
              g.x += Math.sin(t * 0.8 + i) * 0.45;
              g.y -= (g.vy * 0.4 + 0.35); // drift gently upward like warm hearth heat
              if (g.y < -8) {
                g.y = h + 8;
                g.x = Math.random() * w;
              }
              if (g.x < -8) g.x = w + 8;
              if (g.x > w + 8) g.x = -8;
              const flicker = 0.55 + 0.45 * Math.sin(t * 2.5 + i * 0.7);
              ctx.fillStyle = 'rgba(251, 191, 36, ' + (g.a * 0.85 * flicker) + ')';
              ctx.fillRect(g.x, g.y, g.r * 1.2, g.r * 1.2);
            }
            return; // Pure workshop ambiance, no lightning or cold celestial stars
          }

          if (onTransmissions || onArchives) {
            return; // Clean, authentic environmental backdrops
          }

          const onDesertTrail = onTrail && document.documentElement.getAttribute('data-map-path') === 'desert';

          if (onDesertTrail) {
            // Golden-hour desert: a few early stars high in the sky, wind-blown sand streaks and drifting dust
            const gust = 0.75 + 0.5 * Math.sin(t * 0.18);
            for (let i = 0; i < stars.length; i += 6) {
              const s = stars[i];
              if (s.y > h * 0.4) continue;
              const a = (s.a + Math.sin(t * s.speed + s.phase) * 0.3) * 0.35 * (1 - s.y / (h * 0.4));
              ctx.fillStyle = s.color + Math.max(0.03, Math.min(1, a)) + ')';
              ctx.beginPath();
              ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.lineWidth = 1;
            for (let i = 0; i < sand.length; i++) {
              const g = sand[i];
              g.x += g.vx * 3.2 * gust;
              g.y += g.vy * 0.5;
              if (g.x < -30) g.x = w + 30;
              if (g.y > h + 4) g.y = -4;
              ctx.strokeStyle = 'rgba(240, 196, 130, ' + Math.min(0.5, g.a * 2.2) + ')';
              ctx.beginPath();
              ctx.moveTo(g.x, g.y);
              ctx.lineTo(g.x + 12 + g.r * 8, g.y - g.vy * 2);
              ctx.stroke();
            }
            return;
          }

          // Render Calm Twinkling Stars (No mouse lag or parallax)
          const starStep = 1;
          const starDim = onTrail ? 1 : 0.8;
          for (let i = 0; i < stars.length; i += starStep) {
            const s = stars[i];
            const a = (s.a + Math.sin(t * s.speed + s.phase) * 0.3) * starDim;

            ctx.fillStyle = s.color + Math.max(0.04, Math.min(1, a)) + ')';
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
          }

          if (onTrail) {
            // Constellation Trail: faint figures drawn between linked stars
            ctx.lineWidth = 1;
            for (let f = 0; f < constellations.length; f++) {
              const pts = constellations[f];
              ctx.strokeStyle = 'rgba(150, 190, 255, 0.17)';
              ctx.beginPath();
              pts.forEach((p, idx) => {
                if (idx === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
              });
              ctx.stroke();
              pts.forEach((p) => {
                const tw = 0.6 + 0.4 * Math.sin(t * 1.3 + p.ph);
                ctx.fillStyle = 'rgba(200, 222, 255, ' + (0.5 * tw) + ')';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(150, 190, 255, ' + (0.12 * tw) + ')';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r * 3.2, 0, Math.PI * 2);
                ctx.fill();
              });
            }
          }


          // Update & Render Shooting Stars
          maybeSpawnShootingStar();
          for (let i = shootingStars.length - 1; i >= 0; i--) {
            const ss = shootingStars[i];
            const tailX = ss.x - Math.cos(ss.angle) * ss.len;
            const tailY = ss.y - Math.sin(ss.angle) * ss.len;

            const grad = ctx.createLinearGradient(tailX, tailY, ss.x, ss.y);
            grad.addColorStop(0, 'rgba(255, 224, 153, 0)');
            grad.addColorStop(1, `rgba(255, 255, 255, ${ss.opacity})`);

            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(ss.x, ss.y);
            ctx.stroke();

            ss.x += Math.cos(ss.angle) * ss.speed;
            ss.y += Math.sin(ss.angle) * ss.speed;
            ss.opacity -= 0.016;

            if (ss.opacity <= 0 || ss.x > w || ss.y > h) {
              shootingStars.splice(i, 1);
            }
          }
        }
        requestAnimationFrame(renderStars);
      }

      // =======================================================================
      // THE FIELD WIRE (CAMP TELETYPE CONTROLLER)
      // =======================================================================
      const btnHeaderMessenger = document.getElementById('btn-header-messenger');
      const tabWireExpedition = document.getElementById('tab-wire-expedition');
      const tabWireInquiries = document.getElementById('tab-wire-inquiries');
      const wireExpeditionPanel = document.getElementById('wire-expedition-panel');
      const wireInquiriesPanel = document.getElementById('wire-inquiries-panel');
      const wireMessagesStream = document.getElementById('wire-messages-stream');
      const wireInquiriesStream = document.getElementById('wire-inquiries-stream');
      let currentWireTab = 'expedition';
      const wirePromptBox = document.getElementById('wire-prompt-box');
      const wireChoicesGrid = document.getElementById('wire-choices-grid');
      const wireCompletedBar = document.getElementById('wire-completed-bar');
      const btnWireReplay = document.getElementById('btn-wire-replay');
      const btnWireToMap = document.getElementById('btn-wire-to-map');
      const inquiriesQuestionsGrid = document.getElementById('inquiries-questions-grid');
      const inquiryDisplayPanel = document.getElementById('inquiry-display-panel');
      const inquirySelectedQ = document.getElementById('inquiry-selected-q');
      const inquirySelectedA = document.getElementById('inquiry-selected-a');

      const EXPEDITION_THREAD = [
        {
          step: 0,
          hermesInitial: "Silvia, I hope you hear this. If this copper needle twitches on your end, my signal got through the storm.\n\nRed sand is hitting the cliff like broken glass. An hour after reaching the desert border, the sky turned dark. The raiders' tracks are gone under the dust, and mine are gone too. I had to scramble under a rock shelf to keep from being blown away.\n\nI rigged this wire using an old telegraph repeater. Tell me... is the signal working? Are you there?",
          choices: [
            {
              id: "choice-0-grounded",
              text: "I'm here. The signal is crystal clear. Catch your breath—we are connected.",
              silviaMsg: "I'm here. The signal is coming through crystal clear. Catch your breath—we are connected across the canyon.",
              hermesReply: "Thank heavens. Hearing the key click under your hand brings warmth into this cold shelter... Knowing you are listening across the canyon changes everything.\n\nBefore the dust blinds this line completely, tell me something... It has been decades since anyone spoke to me across this waste. How should we address each other on this wire? What name do you give me?"
            },
            {
              id: "choice-0-protective",
              text: "The wire is working! Find secure cover. How bad is the storm, and are you safe from rockfall?",
              silviaMsg: "The wire is working! Find secure cover immediately. How strong is the storm, and are you safe from falling rocks?",
              hermesReply: "I'm tucked beneath a deep shelf of solid granite—the stone above is ancient and sturdy, though red dust is pouring over the ledge like water. Your concern warms an old man's heart.\n\nBefore the storm thickens and we chart our route through the canyon, tell me... how should we address each other across this wire? What name do you choose to call me?"
            },
            {
              id: "choice-0-cipher",
              text: "Loud and clear. I solved your celestial cipher at the cliff. The storm won't stop us—what is your situation?",
              silviaMsg: "Loud and clear. I solved your celestial cipher at the southern cliff. The storm won't stop us—what is your situation out there?",
              hermesReply: "You solved the cipher already? When I carved those letters into the brass plate at the cliff edge, I wondered if anyone would ever read my heart again. Knowing you deciphered it gave me strength to scramble through these rocks.\n\nBefore the dust cuts our frequency, answer me this: how should we address each other on this wire? What name do you choose for me?"
            }
          ]
        },
        {
          step: 1,
          choices: [
            {
              id: "choice-1-name-hermes",
              nameTitle: "Hermes",
              text: "Hermes — We are companions in this desert, not strangers. Call me Silvia, and I will call you Hermes.",
              silviaMsg: "Call you Hermes. We are companions in this desert, not strangers. Call me Silvia, and I will call you Hermes.",
              hermesReply: "Hermes... It has been fifty-five years since anyone spoke that name with warmth. It feels good to put down the heavy mantle of the Order, if only between friends on a copper wire. Hermes it is, Silvia.\n\nNow, about our situation: through my spyglass, I saw the raiders' heavy wagons break down in the sand dunes three leagues south. Their axles are buried to the hubs.\n\nStill, the storm is getting worse and walking blind into this wind is impossible. In the autumn of 1998, I spent three weeks surveying this exact gorge and recorded the only safe passages in my personal notes.\n\nPlease open your physical journal to the page “Field Log: The Desert Frontier”. What does it say about crossing this windy canyon?"
            },
            {
              id: "choice-1-name-cartographer",
              nameTitle: "The Cartographer",
              text: "The Cartographer — You charted these stars and sands; that is the title of honor you earned with your compass.",
              silviaMsg: "I will call you The Cartographer. You mapped these stars and sands; that is the title of honor you earned with your compass.",
              hermesReply: "The Cartographer. Direct, professional, and true to the craft. A surveyor's duty is never finished until every stone and meridian is accounted for. I will wear that title proudly on this wire, Navigator Silvia.\n\nNow, to business: through my spyglass, I saw the raiders' heavy wagons break down in the sand dunes three leagues south. Their axles are buried to the hubs.\n\nStill, the storm is getting worse and walking blind into this wind is impossible. In the autumn of 1998, I spent three weeks surveying this exact gorge and recorded the only safe passages in my personal notes.\n\nPlease open your physical journal to the page “Field Log: The Desert Frontier”. What does it say about crossing this windy canyon?"
            },
            {
              id: "choice-1-name-order",
              nameTitle: "The Cartographer of Distant Light",
              text: "The Cartographer of Distant Light — The sacred title of the Order. We must honor the ancient rites.",
              silviaMsg: "The Cartographer of Distant Light. The sacred title of the Order must not be forgotten in the storm.",
              hermesReply: "The full title... 'The Cartographer of Distant Light'. Hearing those words across the wire makes the old vows echo in these cliffs once more. The Order may be scattered, but its flame still burns in you. I accept the solemn mantle, Seeker Silvia.\n\nNow, heed this report: through my spyglass, I saw the raiders' heavy wagons break down in the sand dunes three leagues south. Their axles are buried to the hubs.\n\nStill, the storm is getting worse and walking blind into this wind is impossible. In the autumn of 1998, I spent three weeks surveying this exact gorge and recorded the only safe passages in my personal notes.\n\nPlease open your physical journal to the page “Field Log: The Desert Frontier”. What does it say about crossing this windy canyon?"
            }
          ]
        },
        {
          step: 2,
          choices: [
            {
              id: "choice-2-wash-flint",
              item: { id: "flint_tinder", name: "Ancient Flint & Juniper Tinder", icon: "🪵", desc: "Dry juniper wood and 1998 expedition flint found along the canyon wash bed." },
              text: "Check the page “Field Log: The Desert Frontier”, Section I: Scramble down to the gravel canyon wash. The rock walls cut the gale, and there is dry juniper wood along the bank.",
              silviaMsg: "I'm checking the page “Field Log: The Desert Frontier”, Section I: you noted that the high rock walls break the fury of the gale. Drop down into the dry gravel wash, keep away from the dunes, and gather whatever dry juniper wood washed down from the winter floods.",
              beats: [
                "Down to the gravel wash it is! I'm sliding down the shale embankment now... The slope is steep and loose rocks are tumbling into the dark, but the high canyon walls are finally cutting the gale overhead. The red dust stays low near the ground, and my boots can actually find firm footing on the dry gravel bed.",
                "Wait, Silvia... look at what's caught against this flood boulder! The winter floods washed down a tangle of ancient, bone-dry juniper root, perfectly sheltered under the rock overhang. And half-buried in the silt right beside it: an old oilskin pouch from 1998 with my spare fire-striker and dark flint stone! We have fuel and fire for the night.",
                "I packed the juniper wood and flint into my satchel and pushed fifty paces along the sheltered cliff trail. Ahead through the swirling dust, the entrance benchmark of the watchtower path emerged through the haze! Beneath the flat sandstone slab lies the copper benchmark plate I buried twenty-eight years ago.\n\nOpen your journal to the page “Field Log: The Desert Frontier”, Silvia: what compass direction was stamped on that plate to guide me to Watchtower VI?"
              ],
              hermesReply: "Down to the wash it is! I slid down the shale embankment onto the gravel bed. What a relief—overhead the gale is screaming, but down here the dust stays near the floor.\n\nAlong the dry bank, caught under a boulder, I found a tangle of dry juniper root and an old oilskin pouch half-buried in silt: my own spare flint from 1998! I stowed both in my satchel.\n\nAhead through the haze, I reached the entrance benchmark of the watchtower trail! Underneath the base slab is the copper reference plate pointing to Watchtower VI.\n\nLook at the page “Field Log: The Desert Frontier” in your journal: what compass direction was stamped on that plate?"
            },
            {
              id: "choice-2-cairns-compass",
              item: { id: "surveyor_compass", name: "1998 Brass Surveyor's Compass", icon: "🧭", desc: "Precision surveyor compass left in 1998 beside the copper benchmark at the foot of the Watchtower VI trail." },
              text: "Check the page “Field Log: The Desert Frontier”, Section III: The Three Cairns & The Copper Benchmark. Keep to the wash bed you surveyed in 1998 and find your benchmark at the foot of the watchtower trail.",
              silviaMsg: "Check the page “Field Log: The Desert Frontier”, Section III: The Three Cairns & The Copper Benchmark. Before climbing to Watchtower VI in 1998, you surveyed the dry wash bed below it. And you wrote that the plate under Cairn III was the FIRST copper benchmark, so there must be another one. Follow the wash bed to the foot of the watchtower trail!",
              beats: [
                "Section III! You read my notes from 1998 more closely than I wrote them, Silvia. 'The first copper benchmark'... I had forgotten that word. I'm sliding down into the sheltered wash bed, keeping my back to the gale. My three cairns run south-south-east from here, the last of them days down the wash; the nearest one was swallowed by flood silt long ago, and I cannot find it in this dust. But tonight I don't need them.",
                "Here it is: the trail-head benchmark at the foot of the bluff, the second copper plate I set that autumn so whoever came after me could find the watchtower. And tucked into a dry stone niche beside it, wrapped tight in oiled canvas, was my precision brass surveyor's compass! I left it there the day I climbed out of this canyon in 1998. The blued-steel needle floated straight true the moment I lifted the latch. Not a speck of rust.",
                "I secured the brass compass in my satchel and brushed the silt from the flat sandstone slab. The copper plate is right here, the twin of the first one I buried under Cairn III, stamped with the same bearing.\n\nLook closely at the page “Field Log: The Desert Frontier” in your journal: what compass heading was stamped on that plate to guide me up to Watchtower VI?"
              ],
              hermesReply: "The first copper benchmark... so you noticed there was a second! My three cairns run on down the wash, the last of them days to the south and far beyond reach in this storm, but I followed the wash bed to the foot of the watchtower trail and found the second plate. In a dry stone niche beside it, wrapped in oiled canvas, was my 1998 brass surveyor's compass! The plate is the twin of the one under Cairn III, stamped with the same bearing.\n\nCheck the page “Field Log: The Desert Frontier” in your journal: what compass heading did I stamp on the copper plate to guide me to Watchtower VI?"
            },
            {
              id: "choice-2-lookout-spyglass",
              item: { id: "spyglass_lens", name: "Scorched Spyglass Lens", icon: "🔍", desc: "A tempered optical lens bearing the raiders' charred ash sigil." },
              text: "Check the page “Field Log: The Desert Frontier”, Upper Panorama: Scout from the northern bluff shelf before dropping down. Check the raiders' wagons and find the sheltered descent.",
              silviaMsg: "Look at the upper panorama on the page “Field Log: The Desert Frontier”: before dropping into the canyon, use the northern bluff shelf as a natural lookout. Scout the raiders' wagons to the south and take the sheltered crack down.",
              beats: [
                "A brilliant scout's eye, Silvia. I'm creeping out onto the northern bluff shelf, staying low on my stomach beneath the crag. Through the red squall, I can see the entire southern basin... Silvia, you were right to have me look.",
                "The raiders' six heavy baggage wagons are completely buried up to the hubs in the great dune drift three leagues south! Their canvas awnings are torn to shreds and their scouts abandoned their outpost in panic. Look what they dropped right by the descent fissure: a heavy optical spyglass lens in a scorched brass ring, finely etched with their burned ash sigil! I'm pocketing it in my satchel.",
                "I slipped down the protected rock fissure, completely bypassing the storm on the ridge, and came out right at the entrance crag of the watchtower path! Beneath the foundation slab lies the copper surveyor's benchmark plate.\n\nCheck the page “Field Log: The Desert Frontier” in your journal: what compass heading did I stamp on that plate to reach Watchtower VI?"
              ],
              hermesReply: "A brilliant tactician's eye, Silvia. I crept along the northern shelf, shielded by the crag, and looked through the storm.\n\nThe raiders' six heavy wagons are completely trapped in the sand dunes three leagues south—their canvas is torn to shreds and they are abandoning their carts! Right by the descent crack, where their scout must have surveyed the gorge, I found a brass optical lens dropped in the dust, etched with their scorched ash sigil. I pocketed it in my satchel—it may reveal how they read our skies.\n\nFrom there, I slipped down the hidden fissure straight to the entrance benchmark of the watchtower path. Under the flat sandstone foundation rests the copper plate.\n\nLook at the page “Field Log: The Desert Frontier” in your journal: what compass direction was stamped on that plate to guide me to Watchtower VI?"
            }
          ]
        },
        {
          step: 3,
          isCompassInput: true,
          choices: [
            {
              id: "choice-3-bearing-direct",
              silviaMsg: "According to your notes on the page “Field Log: The Desert Frontier”, the benchmark plate points 112° East toward Outer Watchtower VI.",
              hermesReply: "112 degrees East... I cleared away the drifted sand with my knife, and the green metal showed the letters: '112° E // WATCHTOWER VI'.\n\nI aligned my field compass, fixed my eyes on the heading, and followed the base of the bluff. Through the swirling dust, a heavy wooden door appeared in the rock! The lock was stiff, but the old key turned with a loud click."
            }
          ]
        },
        {
          step: 4,
          completed: true,
          hermesFinal: "Silvia... the door is barred shut! The wind is howling outside, but inside these thick stone walls, the air is completely calm.\n\nI found dry cedar wood in the corner and lit a spark in the fireplace. The hearth is glowing warm, casting light across an old wooden table.\n\nWe did it, Silvia. We crossed the threshold into the desert together. The storm outside is tearing at the rock face, and neither traveler nor beast can move until it breaks. Rest now by the fire. When the sandstorm calms down, we will meet at dawn to survey Wadi al-Hajar."
        },
        {
          step: 5,
          hermesInitial: "Silvia, it is past midnight at Camp VII and my heart has only just slowed down. The two watchers are gone, south after the others, and their fire has burned down to red eyes. I am sitting with my back against the tallest stele, and the needle of Al-Qibla still points the way they rode. On the hearth stone their name is scratched under a bird of fire: the BC Ashes.\n\nAnd at the foot of this tall stele, under the dial, the nomads cut one more line that I did not see in the dark: O − Z = 18, with a glyph beside it, a zigzag with a dot in its middle. It is the letter Z. One more of the Order's glyphs, and we have never had it, Silvia. Into your Ledger it goes.\n\nI keep thinking of what the nomads knew. When the wind moves the dunes overnight, every track is gone by morning, and the raiders' wagon ruts with them. Out on the Great Erg a man without a true bearing walks in circles until his water runs out. These people carved their bearings into stone so that the desert could never take them away.\n\nTell me again how we read the steles, Silvia. I want to write it down in my own log before I sleep, the way you would tell it.",
          choices: [
            {
              id: "choice-5-crossword",
              text: "Check the page “The Desert Lexicon & Al-Qibla”: Solve the 10 crossword words to assemble the circled letters.",
              silviaMsg: "I'm looking at the page “The Desert Lexicon & Al-Qibla” in my journal. We must carve the 10 desert terms on the sandstone stele to assemble the circled letters.",
              hermesReply: "Ten desert terms... Yes! I can see them carved in the stone: SIROCCO, NOMAD, OASIS, ECLIPSE, HORIZON across... and CARAVAN, SPHINX, MIRAGE, DUNES, SPIRIT down. And seven cells have etched numbered circles!\n\nMIRAGE is there too, Silvia: the passphrase of the canyon walkers, carved by the same hands. And the seven circles, read from 1 to 7, gave us the word that woke the dial.\n\nI will hear that watcher's footsteps in my sleep, Silvia. Every brush I made, I counted his steps with you: toward the cistern, back toward the stones, and the long still moments when I lay with my face in the sand. A word at a time, between his rounds. That is how those ten words came clean."
            },
            {
              id: "choice-5-sigil",
              text: "The circled letters spell PHOENIX. That Desert Sigil unlocks the Al-Qibla sun compass!",
              silviaMsg: "The circled letters spell PHOENIX! That Desert Sigil unlocks the Al-Qibla sun compass dial.",
              hermesReply: "PHOENIX! The sacred Sun-Bird of the desert that rises from its own embers! When I tapped those seven letters into the brass dial, the needle broke free of the sand with a crisp click!\n\nIt settled steadily on 194° South-Southwest: the heading the raiders carved here, the way they fled with the Astrolabe! And the sun-bird's tail points the other way, 14° North-Northeast. That is our true line across the Great Erg to Tower II!\n\nAnd when the bronze rang like a bell, I thought my heart would stop. That run through the walls, one doorway at a time, was your sigil spelled out in brick, Silvia: P, H, O, E, N, I, X. I owe you my skin, and I mean to say so again when we are safe."
            },
            {
              id: "choice-5-oracle",
              text: "The compass must point to Tower II. The Desert Oracle is the only one who can guide us now.",
              silviaMsg: "The compass must point directly to Tower II. The Desert Oracle is the only guardian who can see through this storm.",
              hermesReply: "Exactly so, Silvia! The raiders' tracks are gone, but the Oracle's eye never sleeps. With Al-Qibla locked into our charts, 14° NNE to the Sanctuary and 194° SSW for the raiders, we can cross the Great Erg without losing our way.\n\nAnd look under the shadow curb of the second stele: an ancient mathematical inscription: [R] × 2 = [F]! Update your Cipher Ledger!"
            }
          ]
        },
        {
          step: 6,
          completed: true,
          hermesFinal: "Silvia! Al-Qibla is locked: the raiders fled 194° South-Southwest, and Tower II lies the other way, 14° North-Northeast! And we possess the sacred Desert Sigil PHOENIX to present at the gates of Tower II!\n\nDon't forget to record the math stele in your Cipher Ledger: the Chasm gave you a clue for [R], so [R] × 2 = [F] lets you find [F]! And combined with your Vector Card [F] + [T] = 22, you can work out [T] too! And at the foot of the stele, the new line with the zigzag glyph, [O] − [Z] = 18: your Ledger has a letter it never had.\n\nOne more thing: when the two watchers rode off, their banner opened in the wind, and it bears the same bird of fire that is burned into the wagon's oilcloth. Under that bird, on the hearth stone, their name is cut with a knife. They call themselves the BC Ashes!\n\nBefore we cross the Great Erg we will need water, and somewhere ahead, at Camp VIII, the old nomads built a clepsydra of four wells. But not tonight.\n\nThe camp is quiet, my legs are still shaking, and the road beyond the dunes is not open yet. I am going to sleep by the cold hearth with the needle of Al-Qibla at my head. Rest too, Silvia: you earned it. I will call you on the Field Wire the moment the road opens."
        },
        {
          step: 7,
          hermesInitial: "Silvia, my hands are wet, and the sand under me is real.\n\nThe four basins went out like a lamp the moment the cylinder took the sum. There was never any water in them. The heat had built them out of the plate and the thirst. What is left is one falcon, cut in the rock, and a cleft under its beak that breathes cold. I drank, and I filled the four skins.\n\nIn the cleft, with the old cache, there was a brass weight shaped like a falcon. Beside it, wrapped in oilcloth, a small flask stoppered with wax: lamp oil, nearly full. The nomads buried their clock when the water left, and the fever invented the rest. Beside the carving, scratched deep: [P] − [A] = 14. Under it, smaller: [Q] + [Z] = 19. Two checks for your Cipher Ledger. Neither one is a new letter.\n\nAnd the camel tracks do not stop at the cleft. Whoever passed here did not find the water. The prints keep on, north-northeast, toward a red cliff I can just see when the heat thins.",
          choices: [
            {
              id: "choice-7-ledger",
              text: "Both lines are in my Cipher Ledger. Drink, and sit in the shade.",
              silviaMsg: "Both lines are in my Cipher Ledger: [P] − [A] = 14 and [Q] + [Z] = 19. Drink, Hermes, and sit in the shade. And bring that flask of oil: you will want some light on the night roads.",
              hermesReply: "Drunk, and sitting, with my back against the falcon. The skins are heavy and that is the best weight I have carried all week.\n\nThe brass falcon is in the satchel, wrapped in the spare shirt, next to the seal. And the flask, as you say. It is all the light I will have once the sun goes down, so I will not waste a drop. Look what I found along the way, Silvia."
            },
            {
              id: "choice-7-tracks",
              text: "The tracks keep going. Do not walk in them.",
              silviaMsg: "The tracks keep going, Hermes. Do not walk in them. Stay off to one side until you can see who made them. And take the flask of oil: a night walk with no lamp is a walk in their favour.",
              hermesReply: "Off to the side, on the hard pan, where a boot leaves less of a story. The prints are a day old, maybe two. Camels, and a wagon that bites deep. The same wagon, I think.\n\nThey did not stop for water. Either they did not see the falcon, or they were too hurried to care. They left the cache and its oil alone, too. I have the flask now, Silvia. Look what I found along the way."
            },
            {
              id: "choice-7-weight",
              text: "Keep the falcon weight hidden. It is the only solid thing the heat did not invent.",
              silviaMsg: "Keep the falcon weight hidden, Hermes. It is the only solid thing the heat did not invent. Keep the flask of oil with it.",
              hermesReply: "Hidden, at the bottom of the satchel. It is small enough to close my hand around, and it is cool, which the basins never were.\n\nI will not hold it up in the open. Not with those tracks still fresh. The flask of oil rides beside it, wrapped in the same cloth. Look what I found along the way, Silvia."
            }
          ]
        },
        {
          step: 8,
          completed: true,
          hermesFinal: "The four skins are full, the falcon weight and the flask of lamp oil are in the satchel, and both lines are yours to check: [P] − [A] = 14 and [Q] + [Z] = 19.\n\nI am walking on, north-northeast, off the camel tracks, toward the red cliff. At last light I should see the gates of Tower II. Keep the page “At the Gates of Tower II” close. I will call you when I am on the steps."
        },
        {
          // Tower II · the gates (Sheet 13A) is the 3D scene "At the Gates of Tower II" (the Servant, the seals, the road): it has no chat here.
          // The wire shows only its divider, and Hermes setting out (step 10).
          step: 9
        },
        {
          step: 10,
          completed: true,
          get hermesFinal() {
            if (window.wire10Arrived && window.wire10Arrived()) {
              return "I am not at the gates any more, Silvia. The night is behind me: " + (window.GatesRoad ? window.GatesRoad.hoursWord().toLowerCase() : 'ten') + " hours across the Great Erg, and the Ridge of the Sun is under my boots. Keep the page “The Sun Monolith & Cairn II” close; its seven noons are your work.\n\n" + sealsPhrase(5 - sealsAtGates()) + " to find. One is waiting under the Sun.";
            }
            return "I am setting out now, Silvia: north-north-east across the Great Erg, by night, with the stars for a compass. " + (window.GatesRoad ? window.GatesRoad.hoursWord() : 'Twelve') + " hours on foot to the Ridge of the Sun. Keep the page “The Sun Monolith & Cairn II” close; when I reach the Monolith, its seven noons will be your work.\n\nThe Servant watched me go from the top step until the dark took him. " + sealsPhrase(5 - sealsAtGates()) + " to find. One is waiting under the Sun.";
          }
        },
        {
          // After Station 14: the raiders' marks were in the modal; the blue is told only here, on the wire.
          step: 11,
          hermesInitial: "Silvia, now that the sun is down I can see it properly. On the inner rim of the niche, where the Seal of Cairn II was resting, there is a smear of blue. Not dust, not stone: pigment. Cobalt blue, ground so fine it shines like the night sky.\n\nI have seen this blue only once in my life. Aurelia ground her lapis exactly like this, by the fire, for the star charts... It cannot be. Fifty-five years. Lapis is rare, but the Order had other painters, and the sand keeps everything. I am tired, and tired men see ghosts.\n\nBut someone was here before the raiders, Silvia. Someone who did not force the stone. Someone who knew how to wait for the sun.",
          choices: [
            {
              id: "choice-11-keep",
              text: "Keep a little of the blue. We'll find out at Tower II.",
              silviaMsg: "Keep a little of that blue in your satchel, Hermes. Whatever it is, we'll find out at the gates of Tower II.",
              hermesReply: "I scraped a grain of it into the brass box where I keep my compass. It weighs nothing at all, and it is the heaviest thing I carry."
            },
            {
              id: "choice-11-painter",
              text: "Could another painter of the Order use the same lapis?",
              silviaMsg: "Could another painter of the Order have used the same lapis?",
              hermesReply: "Perhaps. The founders painted their charts with the same stone for centuries. That is the sensible answer, and I am trying very hard to be sensible. Still, I scraped a grain of it into the brass box where I keep my compass."
            },
            {
              id: "choice-11-raiders",
              text: "The raiders know about the seals. We have to be faster.",
              silviaMsg: "Forget the ghosts for now. The raiders know about the seals, and they won't stop at one failed niche. We have to be faster.",
              hermesReply: "You are right. The iron marks are days old, no more. If they cannot open the cairns, they will try to follow the one who can. From now on I will cover my tracks. And I scraped a grain of that blue into the brass box where I keep my compass; I could not leave it all behind."
            }
          ]
        },
        {
          step: 12,
          completed: true,
          get hermesFinal() {
            return sealsPhrase(sealsAtGates() + 1) + " of five, Silvia. The Seal of Cairn II sits in my satchel, and the two lines from the lid of the niche belong in your Cipher Ledger: [D] + [F] = 24 and [C] − [T] = 8.\n\nThe next cairn waits beyond the Arches of the West Wind, inside the Sandstone Labyrinth (Station 15). I will rest under the Monolith tonight and wire you at first light, before I set out.";
          }
        },
        {
          // First light at the Monolith (Sheet 14A/14B). Covers the printed "North of the Sun Monolith" of Sheet 14B:
          // the line comes from the founders' survey, and the Order drew its charts with the south at the top.
          step: 13,
          hermesInitial: "First light, Silvia. From the foot of the Monolith I can see the plateau of the Arches of the West Wind, and under it the Sandstone Labyrinth. It lies south-south-east of here, on the old line of 348° that the founders cut into Cairn III to point back at this very stone (the page “The Five Geodetic Cairns”).\n\nYes, the page “The Sandstone Labyrinth & Cairn III” says 'North of the Sun Monolith'. I copied that line from the founders' survey, and it puzzled me for years. Then, in the shadow of the Sanctuary, I remembered how they drew their charts: with the south at the top, as the great cartographers of the caravans did. Their north is our south. The ground does not lie; only the paper turns.\n\nOne more thing. There are fresh wheel ruts in the sand, going the same way. The BC Ashes fled into that labyrinth with their wagons once before.",
          choices: [
            {
              id: "choice-13-bearing",
              text: "Walk the reverse of the 348° groove.",
              silviaMsg: "Take the bearing from the page “The Five Geodetic Cairns”, Hermes. If Cairn III points to the Monolith at 348°, walk the reverse: 168°, south-south-east, and the cairn will be waiting at the end of it.",
              hermesReply: "One hundred and sixty-eight degrees. You turn the founders' compass faster than I do, Silvia. I will keep the Monolith exactly behind my back all the way down."
            },
            {
              id: "choice-13-ruts",
              text: "Keep off the ruts. Don't let them see you.",
              silviaMsg: "Keep away from those ruts, Hermes. Walk on rock where you can, and don't let them see you coming.",
              hermesReply: "I will walk the stone shelves, where wheels leave no mark and the sand cannot remember me. If they are inside, I want to see their fires before they see my lamp."
            },
            {
              id: "choice-13-tablet",
              text: "Copy the Tablet at the Mouth before you go in.",
              silviaMsg: "When you reach the Southern Mouth, copy the tablet before you go in. I'll trace the true road on the page “The Sandstone Labyrinth & Cairn III” while you walk.",
              hermesReply: "It is already in my log: eight stone arches stand upon the one true road, each bearing a single letter. Find me those eight letters, Silvia, and I will speak them at the cairn."
            }
          ]
        },
        {
          step: 14,
          completed: true,
          get hermesFinal() {
            return "I am going down now. Six hours to the Southern Mouth of the labyrinth: down the line of 168°, then round the eastern rim, keeping to the rock. I will reach it at noon, and I will not go in before dark: the labyrinth is an oven by day, and at night their torches will tell me where they are. Trace the true road on the page “The Sandstone Labyrinth & Cairn III” while I walk: only one road reaches Cairn III, and eight arches stand upon it.\n\n" + sealsPhrase(sealsAtGates() + 1) + " in my satchel, Silvia. " + sealsPhrase(4 - sealsAtGates()) + " still sleeping in the stone.";
          }
        },
        {
          // Station 15 debrief: the raiders' camp and the gold star
          step: 15,
          hermesInitial: "I am out, Silvia. Through the Western Cleft and into the rocks at the edge of the hardpan, with the Seal of Cairn III wrapped in my scarf. They never saw my face.\n\nTwo things I cannot stop thinking about. Their camp: cold ashes, a broken wagon wheel, the charred circle of the BC Ashes scratched on the rock. They have been sleeping in that labyrinth for days, waiting for someone to open the cairn for them. Now they know someone did.\n\nAnd the star. A star painted in gold leaf on the wall of a fissure, eight points over a ground of blue, and the gold still bright. Aurelia gilded her stars exactly like that, the blue first so the gold would seem to burn in the night. First the blue at Cairn II, now this. Either the sun is cooking my mind, or someone walks these cairns ahead of me and knows the old way of painting the sky.",
          choices: [
            {
              id: "choice-15-star",
              text: "Someone is marking the way for you.",
              silviaMsg: "Hermes, that's no accident. Someone is marking the way for you. The blue at Cairn II, the gold in the labyrinth...",
              hermesReply: "Or marking it for someone else, and I happen to be walking it. I copied the star into my log, point by point. Eight points, like the wind rose of the Order. I will look for the next one."
            },
            {
              id: "choice-15-raiders",
              text: "Lose the raiders before Cairn IV.",
              silviaMsg: "The raiders will follow you now. Lose them before Cairn IV, whatever it takes.",
              hermesReply: "The canyon of Cairn IV is far to the south-west, across the open hardpan. I will cross it by night and sleep in the rocks by day. Let them search the labyrinth for a man who is no longer in it."
            },
            {
              id: "choice-15-aurelia",
              text: "Tell me about Aurelia's stars.",
              silviaMsg: "Tell me about Aurelia's stars, Hermes. How did she paint them?",
              hermesReply: "With a brush of squirrel hair, holding her breath so the gold leaf would not fly away. A ground of lapis first, then the gold, then one stroke of white at the tip of each point. I never saw anyone else do it. I never saw anyone else need to."
            }
          ]
        },
        {
          step: 16,
          completed: true,
          get hermesFinal() {
            return sealsPhrase(sealsAtGates() + 2) + " of five, Silvia. The Seal of Cairn III sits next to the second one, and the two lines carved under the copper plate belong in your Cipher Ledger: [W] + [A] = 26 and [N] − [E] = 9.\n\nThe fourth cairn stands far to the south-west, where the canyon narrows: Cairn IV, the Sentry of the Canyon (Station 16). I will sleep in the rocks through tomorrow's heat and wire you at dusk, before I cross the hardpan.";
          }
        },
        {
          // Dusk at the edge of the hardpan: a shepherd, and the veiled woman who sings to the stars
          step: 17,
          // what she answered at the end of the dream of 1998 stays with him (s15b-stones-dream.js)
          get hermesInitial() {
            const end = window.StonesDream && window.StonesDream.done() ? window.StonesDream.answer('end') : null;
            const echo = { hands: "I woke with river stone on my hands, Silvia, and for once I know whose work they have been doing.\n\n", never: "I woke as the last surveyor of the Order, Silvia, and it sits on me more lightly than I feared.\n\n", finish: "I woke with a meridian to finish, Silvia: two cairns never fell, and tonight I start walking toward the first of them.\n\n" }[end] || '';
            return echo + "Dusk, Silvia, and I am not alone. At a seep under the last rocks before the hardpan there is an old shepherd with a dozen black goats. He shared his water and asked me nothing, which is the desert's way of being kind.\n\nHe says the hardpan can be crossed in one night if you walk toward the singing: when the night wind blows, the pillars of Cairn IV can be heard from the Natural Bridge of the Sentinel Mesa. Then he said something I cannot shake off. Every autumn, on the clear nights, a veiled woman comes down from the sandstone and sings to the stars. The herders leave her milk and dates on a flat stone. Nobody has seen her face.\n\nThe raiders' wagons came by here at first light, he says. Heading south-west, in a hurry.";
          },
          choices: [
            {
              id: "choice-17-veiled",
              text: "Ask him about the veiled woman.",
              silviaMsg: "Ask him about the veiled woman, Hermes. What does she sing?",
              hermesReply: "He hummed it for me. No words, just a few notes rising and falling, the way you would sing to a child. He says the goats go quiet when she sings. I wrote the notes in my log, and my hand was shaking, and I do not know why."
            },
            {
              id: "choice-17-bridge",
              text: "Ask him the way over the Natural Bridge.",
              silviaMsg: "Ask him the safest way over the Natural Bridge. The pages “The Natural Bridge of the Sentinel Mesa” and “The Eastern Buttress & Lower Wash” show switchbacks on the eastern side.",
              hermesReply: "He laughed. 'The old cart track crosses the bridge on its back,' he said, 'but the switchbacks below are too tight for a loaded wagon. Men on foot, yes. Wagons, never.' If the raiders try it, they will have to choose between their wagons and their road."
            },
            {
              id: "choice-17-raiders",
              text: "Ask how many raiders he saw.",
              silviaMsg: "Ask him how many raiders he saw, and whether they had the Astrolabe with them.",
              hermesReply: "Three wagons and perhaps a dozen men, with ash on their sleeves. One wagon was covered with oilcloth and guarded day and night. He did not see what was under it. I did not need him to."
            }
          ]
        },
        {
          step: 18,
          completed: true,
          get hermesFinal() {
            return "I am going now, Silvia. Eighteen hours: across the hardpan by night, over the Natural Bridge of the Sentinel Mesa, down to the southern mouth of the gorge where Cairn IV stands guard. I will sleep in the shade of the rocks when the sun is high.\n\nKeep the page “Cairn IV: Sentry of the Canyon” close: the survey log of the seven echoes. " + sealsPhrase(sealsAtGates() + 2) + " in my satchel; " + sealsPhrase(3 - sealsAtGates()).toLowerCase() + " still to find.";
          }
        },
        {
          // Station 16 debrief: the pillars sang the disc's code, Cairn IV never fell, and the raiders split up
          step: 19,
          // the last paragraph remembers the dawn on the Natural Bridge as she lived it (s15c-bridge-spyglass.js)
          get hermesInitial() {
            const c = window.BridgeSpyglass && window.BridgeSpyglass.done() ? window.BridgeSpyglass.choice() : null;
            const foot = { cross: "The four on foot heard the stone I sent into the gorge, and they are behind me on my tracks.", hide: "The four on foot walked over my head and on to the Mesa. They found nothing there, and they will come back along their own prints.", trail: "The four on foot are still hunting a strip of blue cloth along the eastern rim. They will not be fooled for long." }[c];
            const last = foot
              ? "And one more thing: what we saw through the glass at dawn, from the Natural Bridge. The raiders gave up the switchbacks and split. " + foot + " The wagons, and the one under oilcloth, turned back north-east. Toward Tower II."
              : "And one more thing. Yesterday at dawn, from the Natural Bridge, I saw the raiders stuck at the switchbacks. They split. A few men on foot are following my tracks. The wagons, and the one under oilcloth, turned back north-east. Toward Tower II.";
            return "Silvia, I have not slept. I have been sitting between the pillars with the pebble in my hand.\n\nThe chamber of Cairn IV opened with the founders' own mechanism: bronze reeds inside the pillars, untouched since before the first road was cut. This cairn never fell. SUN, ECHO, STONE: the cairns are instruments, and the Order measured the whole desert with them.\n\nBut the last verse... three short calls, a pause, two long. The code I engraved on Aurelia's brass disc, the same rhythm as the light I saw through my telescope in the autumn of 2016, blinking far out in the desert. And wedged in the throat of the Left pillar, a river pebble painted with a small gold star on blue. Someone tuned this canyon to sing that code.\n\n" + last;
          },
          choices: [
            {
              id: "choice-19-pebble",
              text: "Keep the pebble. It's a message.",
              silviaMsg: "Keep that pebble safe, Hermes. Nobody tunes a canyon by accident. It's a message, and it's meant for you.",
              hermesReply: "It is in the brass box with the grain of blue from Cairn II. Two small things, and I feel like I am carrying a whole sky. If it is a message, Silvia, I am afraid to read it to the end."
            },
            {
              id: "choice-19-tower",
              text: "The Sanctuary is in danger. Hurry.",
              silviaMsg: "If the wagons are heading to Tower II, the Sanctuary is in danger. The Servant is alone there. You have to hurry.",
              hermesReply: "The last cairn watches from the dunes by the Arch of the Solstice, near the Sanctuary. One road for both. I will walk until my legs refuse, and then I will walk a little more."
            },
            {
              id: "choice-19-instruments",
              text: "The cairns are instruments...",
              silviaMsg: "Sun, echo, stone... the cairns are instruments. Then the Astrolabe was never meant to work alone, was it?",
              hermesReply: "No. I think the Astrolabe reads what the cairns measure, the way a musician reads a score. Without the five seals it is only brass. That is why the raiders want the seals, and why they wait for me to open the cairns instead of breaking them."
            }
          ]
        },
        {
          step: 20,
          completed: true,
          get hermesFinal() {
            return sealsPhrase(sealsAtGates() + 3) + " of five, Silvia. The Seal of Cairn IV rests with the others, and the two lines engraved on the bronze reed belong in your Cipher Ledger: [U] + [Z] = 9 and [S] + [U] = 17. Read them in that order: the first gives you U, and U opens S.\n\nThe last cairn watches from the dunes above the Arch of the Solstice, and its seal sleeps in the Solar Altar, not far from the Sanctuary (Station 17). The raiders' wagons are on the same road. I will wire you before I set out.";
          }
        },
        {
          // Leaving Cairn IV at dusk. Covers the printed "At midsummer dawn" of Sheet 16B: Hermes arrives in November.
          step: 21,
          hermesInitial: "Dusk again, Silvia, and I am leaving the pillars behind. Before the light went I read the page “Arch of the Solstice & The Solar Altar” one more time, and one line will not let me go: 'At midsummer dawn, the sun's first ray slips beneath the arch.'\n\nMidsummer. The founders built the Courtyard of Rays for the longest day of the year. We are in November. The sun rises far to the south of where it rose for them, and its first ray will strike the arch at another place. If the courtyard is blind in autumn, the last seal is locked until June.\n\nAnd the ruts of the raiders' wagons are fresh on the road east. Eighteen hours to the Arch. I will not stop to sleep.",
          choices: [
            {
              id: "choice-21-mirrors",
              text: "Then we'll turn the mirrors for an autumn sun.",
              silviaMsg: "Then we'll turn the mirrors ourselves, Hermes. If the founders aimed them for June, we can aim them for November.",
              hermesReply: "Turn the founders' mirrors... A year ago I would have called it sacrilege. Tonight it sounds like the only sensible thing anyone has said to me. Bronze can be turned. Let us hope the dawn waits for us."
            },
            {
              id: "choice-21-tower",
              text: "Can you see Tower II from the Arch?",
              silviaMsg: "Will you be able to see Tower II from the Arch? I want to know what's happening at the Sanctuary.",
              hermesReply: "From the terrace of the altar, yes: the Sanctuary is a few hours further on. If the wagons are there, I will see their fires. If something else is there, I will see that too."
            },
            {
              id: "choice-21-raiders",
              text: "Watch your back. They're still following you.",
              silviaMsg: "Watch your back, Hermes. The ones on foot are still following you.",
              hermesReply: "I walk on stone and stop at every ridge to look back. Twice I have seen a glint behind me. Spyglasses. They want me to open the last cairn for them, like the others. They will be disappointed."
            }
          ]
        },
        {
          step: 22,
          completed: true,
          get hermesFinal() {
            return "Eighteen hours east, Silvia, without sleep: back across the Natural Bridge, along the Lower Wash and over the dunes where Cairn V stands guard at 163°. I will reach the Arch of the Solstice tomorrow at noon, with a night to spare before the dawn we need.\n\nKeep the page “Arch of the Solstice & The Solar Altar” close: the midsummer ray and its eight sun-stones. " + sealsPhrase(sealsAtGates() + 3) + " in my satchel. The fifth is waiting under the Arch.";
          }
        },
        {
          // Station 17 debrief: the light answered in the disc's code, then went out; smoke over Tower II
          step: 23,
          get hermesInitial() {
            const all = sealsAtAltar() >= 5;
            return "Silvia, it is dawn again and I have not slept. Let me tell you in order, or I will not be able to tell you at all.\n\nThe light on Tower II asked, and we answered, and it asked again. Then it sent three short flashes, a pause, two long ones: the code I made for Aurelia when we were young, for the nights she worked late in the lower observatory. Nobody else in the world knew it. My hands shook so much I could hardly send it back. And then the light spoke. Not in my code: with the two lines you have now, spelled slowly in the old light-code of the Order, the way a teacher writes on a blackboard.\n\nThen it went out, all at once. When the sky turned grey I saw the smoke. The wagons are at the foot of the Sanctuary steps, and there is no sign of the Servant.\n\n" + (all ? "Five seals, Silvia. Five. The gates of Tower II can no longer refuse me, if there are still gates to open." : "Four seals of five. The first still sleeps by the dry wash, and the Servant will want it. But first the Servant has to be alive to want it.");
          },
          choices: [
            {
              id: "choice-23-go",
              text: "Go now. The Servant is alone.",
              silviaMsg: "Go now, Hermes. The Servant is alone up there, and whoever answered your light is in danger.",
              hermesReply: "I will go as soon as my legs obey me. The seals are sewn into the lining of my coat, where nobody will look. If the raiders want them, they will have to take the coat off a very stubborn old man."
            },
            {
              id: "choice-23-who",
              text: "Who else could know Aurelia's code?",
              silviaMsg: "Hermes... who else could know Aurelia's code? Think. Anyone you told, anything you wrote down?",
              hermesReply: "No one. I never said it aloud to anyone but her, Silvia, and I wrote it only once: on her disc. So either someone has held that disc, or... I have been asking myself that question since the light answered, and every answer I find frightens me more than the smoke."
            },
            {
              id: "choice-23-mirror",
              text: "Keep the mirror. You may need to answer again.",
              silviaMsg: "Keep that mirror close. If the light comes back, I want you to be able to answer it.",
              hermesReply: "It hangs on a cord around my neck, next to the brass box with the blue and the pebble. Three small things, Silvia. I am beginning to think they are one message."
            }
          ]
        },
        {
          step: 24,
          completed: true,
          get hermesFinal() {
            return sealsPhrase(sealsAtAltar()) + " of five, Silvia, and two lines that came to us in light: [Y] − [O] = 2 and [L] + [G] = 23. They are in your Cipher Ledger now; I wrote them on my sleeve.\n\nNow Tower II. If the Servant still stands, his last trial waits in the atrium: Station 18, the page “The Polybius Stele”. If he does not... then we will learn what the raiders came for. I will wire you from under the Arch before I set out.";
          }
        },
        {
          // Under the Arch at noon: the smoke over Tower II and the six-hour walk toward it
          step: 25,
          hermesInitial: "Noon, Silvia. I meant to leave at dawn, and my legs said no. I slept two hours in the shade of the Arch with the seals sewn into my coat, and woke with the smoke still standing over Tower II like a black tree.\n\nThe Sanctuary is six hours from here, along the dry bed under the dunes. If I leave now, I will reach the foot of its steps after dark. The wagons are still there: I can see the glint of their harness from the terrace.\n\nAnd the stele in the atrium, the page “The Polybius Stele”. The Servant called it his last trial. Whoever is inside that tower now, I think we will need it.",
          choices: [
            {
              id: "choice-25-dark",
              text: "Arrive in the dark. Stay out of their sight.",
              silviaMsg: "Use the dark, Hermes. Go round the wagons and get in where nobody is watching.",
              hermesReply: "In the dark, then. The Sanctuary is cut into the cliff, and no house of the Order was ever built with only one door. I will find the other one before they find me."
            },
            {
              id: "choice-25-stele",
              text: "I'll have the page “The Polybius Stele” open and ready.",
              silviaMsg: "I have the page “The Polybius Stele” open on my desk. Whatever the stele says, I'll read it with you.",
              hermesReply: "Then I walk lighter. Keep the founders' grid under your hand, and the Law of the Inverted Mirage under the other. The Servant never chose a word by accident in his life."
            },
            {
              id: "choice-25-servant",
              text: "If the Servant is alive, find him first.",
              silviaMsg: "Find the Servant first, Hermes. The stele can wait; he can't.",
              hermesReply: "He made me wait at his gates until I had five seals, and I would give all five to find him alive. I am going, Silvia."
            }
          ]
        },
        {
          step: 26,
          completed: true,
          get hermesFinal() {
            return "Six hours to Tower II, Silvia, along the dry bed under the dunes, toward the smoke. I will reach the foot of the Sanctuary steps after dark.\n\nKeep the page “The Polybius Stele” close: the stele of the Servant and its Law of the Inverted Mirage. " + sealsPhrase(sealsAtAltar()) + " sewn into my coat.";
          }
        },
        {
          // Station 18 debrief: the Servant is alive, the raiders wanted the charts, and his answer about the light
          step: 27,
          hermesInitial: "Silvia, he is alive. He is sitting next to me on the rim of the well with a wet cloth around his hands, and the fire in the library is down to embers.\n\nHe told me everything in a few words, the way he does. The raiders came at dusk and asked for the Oracle and her charts. He said no. They set fire to the library to smoke out whoever was hiding, and he went down into the old well with the charts in his arms and pulled the hatch shut over his head. The Oracle is safe, he says: deeper in the rock than any fire can reach.\n\nThen I asked him the question I cannot stop asking. Who answered my light? Who knows the code I made for Aurelia? He looked at me for a long time, Silvia. And he said: 'She came from the edge of the sky with a disc in her arms and no name.'\n\nNothing more. He would not say one word more.",
          choices: [
            {
              id: "choice-27-disc",
              text: "A disc in her arms... Ask him more.",
              silviaMsg: "A disc in her arms, Hermes... Ask him more. Please.",
              hermesReply: "I asked. He only bowed his head and said: 'The rest is hers to tell.' My hands are shaking again, Silvia, and this time I know why, and I do not dare to say it."
            },
            {
              id: "choice-27-charts",
              text: "What did the raiders want with the charts?",
              silviaMsg: "Why the charts? What did the raiders want with them?",
              hermesReply: "The Oracle's charts are the earth half of the Astrolabe: the measures of sand and stone that the stars need to point anywhere at all. The raiders asked for them by name. They burned a whole library to find a roll of maps that was under their feet."
            },
            {
              id: "choice-27-servant",
              text: "Is he hurt? Take care of him.",
              silviaMsg: "Is he hurt? Take care of him, Hermes. Water, rest, and don't let him argue.",
              hermesReply: "Burnt hands and smoke in his chest: nothing that water and a night of sleep will not mend. He laughed at me for fussing. 'You walked the whole desert,' he said, 'and now you worry about my hands.'"
            }
          ]
        },
        {
          step: 28,
          completed: true,
          get hermesFinal() {
            const seals = sealsAtWell();
            return "Two lines were cut under the hatch of the well, Silvia: [H] − [U] = 16 and [M] + [T] = 25. Into your Cipher Ledger with them. And the bearing on the back of the stele, 348° north-north-west, the same as Cairn III: I have written it on my sleeve with the others.\n\nThe Servant gave me his key, the bronze key of the inner stair. " + (seals >= 5
              ? "'At dawn,' he said, 'with the five seals, she will receive you.' Station 19, Silvia: the page “The Oracle's Horizon”."
              : "But he counted the seals in my coat, and there are " + sealsPhrase(seals).toLowerCase() + ". 'She receives no one until the five seals are home.' The first still sleeps by the dry wash. Station 19, the page “The Oracle's Horizon”, waits for it.");
          }
        },
        {
          // Dawn at the inner stair of Tower II, with the Servant's key: the audience is about to begin
          step: 29,
          hermesInitial: "Dawn, Silvia. The Servant woke me before first light with a cup of mint tea and the bronze key, and walked me to a door at the back of the atrium I had never noticed: the inner stair, cut down into the rock.\n\nThe raiders' fires at the foot of the steps are cold. Their wagons are gone, and the wheel ruts run east, toward the sunrise. The one under the oilcloth went with them.\n\nAt the bottom of the stair there is a second door: a slab of sandstone carved with a horizon, three mirrors and eight small sockets. It is the page “The Oracle's Horizon”. And behind it, Silvia, someone is humming. The same tune the shepherd hummed for me on the hardpan.",
          choices: [
            {
              id: "choice-29-ready",
              text: "I'm ready. Let's seal the horizon.",
              silviaMsg: "I'm ready, Hermes. The page “The Oracle's Horizon” is open. Let's seal the horizon together.",
              hermesReply: "Together, then. I have climbed down a thousand stairs in my life, Silvia, and never one as short as this. My knees are shaking like a schoolboy's."
            },
            {
              id: "choice-29-hermes",
              text: "Are you all right, Hermes?",
              silviaMsg: "Before you go down: are you all right, Hermes? Really?",
              hermesReply: "No. And yes. I have been afraid of the wrong things for fifty-five years, Silvia: of the dark, of the sand, of being forgotten. This morning I am only afraid of a door. Stay on the wire."
            },
            {
              id: "choice-29-raiders",
              text: "And the raiders? The Astrolabe?",
              silviaMsg: "And the raiders? They still have the Astrolabe, Hermes.",
              hermesReply: "They do, and they have gone east with it, toward the dawn. One thing at a time, Silvia. Whatever is behind this door has waited longer than they have."
            }
          ]
        },
        {
          step: 30,
          completed: true,
          get hermesFinal() {
            return "Down the inner stair, then. The Servant stays at the top with a lamp; he says this door is not his to open.\n\nThe page “The Oracle's Horizon”, Silvia: eight beacons sent east across the three mirrors of the horizon, and the eight letters where they land. When the horizon is sealed, the door will open. " + sealsPhrase(countCairnSeals()) + " in my coat, and the Servant's key in my hand.";
          }
        },
        {
          // Station 19 debrief: Aurelia, the WHEN, and the raiders gone east with the Astrolabe
          step: 31,
          hermesInitial: "Silvia. I have been sitting beside her for an hour, and I still cannot believe my own eyes.\n\nShe did not die in 1971. A deep dune at the foot of the cliff caught her, the Servant found her days later in the dry wash, with no name and no memory, holding the disc to her chest. The Oracle before her had died in the same earthquake. She took the veil, and she has kept this desert ever since: the charts, the songs, the light on the tower. The gold stars. The lapis blue. It was her, all of it, all along.\n\nShe remembers pieces: the fire in the observatory, the cold of the terrace, my voice. Not the bridge. Not yet. When she says my name she says it carefully, the way you carry something full to the brim.\n\nAnd the disc gave you the first truth, Silvia: the WHEN. December, the eighteenth to the twentieth.",
          choices: [
            {
              id: "choice-31-stay",
              text: "Stay with her, Hermes. The rest can wait.",
              silviaMsg: "Stay with her, Hermes. The raiders, the Astrolabe, the next tower: all of it can wait a day.",
              hermesReply: "A day, then. She wants to show me her charts, and I want to watch her hands while she does. She still grinds the lapis exactly the way she did by our fire."
            },
            {
              id: "choice-31-memory",
              text: "Will her memory come back?",
              silviaMsg: "Will her memory come back, Hermes? All of it?",
              hermesReply: "The Servant says it comes back like water into a dry well: slowly, and from below. She remembered the vow when she heard it. She says the rest is waiting somewhere high and cold. I think I know where."
            },
            {
              id: "choice-31-follow",
              text: "Then we follow the raiders to the Stage.",
              silviaMsg: "Then we follow them. The Astrolabe is going to the third tower, and so are we.",
              hermesReply: "East, toward the Stage Tower, where the Mirror Speaker keeps the WHERE. They have the Astrolabe; we have the seals, the charts and the first truth. And this time, Silvia, I am not going alone."
            }
          ]
        },
        {
          step: 32,
          completed: true,
          get hermesFinal() {
            return "Two lines were scratched on the back of the disc, Silvia, under my old engraving, in a hand I would know anywhere: [I] + [E] = 12 and [I] + [J] = 18. Into your Cipher Ledger with them.\n\nAnd she sent you something: a star of gold leaf on a card of lapis blue, painted while we talked. 'For the navigator who brought him back,' she said.\n\nThe Desert Path is done. The first truth is yours: the WHEN, the eighteenth to the twentieth of December. The second waits at the Stage Tower, with the Mirror Speaker. The road ends where the curtain rises.";
          }        },
        {
          // The Stage Path begins: the morning of departure from Tower II, with the unsent letter and the new sheets
          step: 33,
          hermesInitial: "Silvia. A whole day at the Sanctuary, the best one I have had since 1971. She showed me her charts, and I watched her hands.\n\nAt dawn we leave, Aurelia and I, east across the plateau, after the raiders' ruts. The Servant stays to guard the Sanctuary. He packed us bread, dates and a lamp, and would not hear a word of thanks.\n\nAurelia brought something from the cedar chest of the Sanctuary: a letter an Oracle of long ago wrote to the Mirror Speaker of Tower III, and never sent. It is written backwards. And this morning a pigeon of the Order landed on the stair with a packet for you: eight new pages for your journal. Open the page “The Unsent Letter”, Silvia, and find a mirror.",
          choices: [
            {
              id: "choice-33-go",
              text: "I have the sheets. Let's go to the third tower.",
              silviaMsg: "I have the new pages, Hermes, and a mirror. The page “The Unsent Letter” is in front of me. Let's go to the third tower.",
              hermesReply: "Then we walk. Eighteen hours to the gate of Tower III, if the plateau is kind. Aurelia walks faster than I do. She says I have grown slow. She is right."
            },
            {
              id: "choice-33-aurelia",
              text: "How is Aurelia this morning?",
              silviaMsg: "How is Aurelia this morning, Hermes?",
              hermesReply: "She hums when she walks, and she stops to draw things: a lizard, a cloud, the back of my head. She asked me if we used to argue. I said yes, about the stars. She laughed and said she was probably right. She was."
            },
            {
              id: "choice-33-letter",
              text: "What does the letter say?",
              silviaMsg: "What does the letter say, Hermes? Have you read it?",
              hermesReply: "Aurelia read it to me in the lid of my compass, slowly, and then she was quiet for a long time. Read it yourself, Silvia. Then tell me what you make of the last line, and of the Ashes."
            }
          ]
        },
        {
          step: 34,
          completed: true,
          hermesFinal: "East, then. We set out at first light with the raiders' ruts in front of us and the sun in our eyes: eighteen hours across the plateau to the third tower, with a short sleep at noon in the shade of their last camp.\n\nKeep the page “The Gate of a Thousand Masks” close, Silvia. Aurelia says the old charts of the Sanctuary draw the gate of Tower III as a wall of masks, and that the last line of the letter is about it: 'Only the one who sees what is not equal will find it.'"
        },
        {
          // Station 20 debrief: inside the gate, the Mirror Speaker's reflection, Fragment I and a note sealed with ash
          step: 35,
          hermesInitial: "SILVER. The word was SILVER, Silvia, and the wall of masks opened like a curtain.\n\nInside it is dark and warm and smells of candle wax and old velvet: a long corridor of mirrors. In every one of them, behind our own reflections, a woman in a grey gown walks beside us. When I turn round, there is no one there. Only in the glass. She has not said a word. She raised her hand and drew a line in the air, straight and flat as a horizon. Aurelia says that is how the Mirror Speaker signs.\n\nAnd the first piece of her mirror is in my hands. Fragment I: cold, heavy, with a little moon in it that is not in the sky.\n\nThere is something else. On the last mask, someone had pinned a note. Not the Mirror Speaker: the paper smells of smoke, and it is sealed with ash. A circle, with a line across it.",
          choices: [
            {
              id: "choice-35-note",
              text: "What does the note say?",
              silviaMsg: "What does the note say, Hermes? Read it to me.",
              hermesReply: "Three words, in a fine and careful hand: 'Let her through.' Then the seal. Aurelia went pale. She says the Ashes have a leader, and that he never writes to anyone. He has just written about you."
            },
            {
              id: "choice-35-speaker",
              text: "The Mirror Speaker: is she real?",
              silviaMsg: "The Mirror Speaker... is she real, Hermes? Or only a reflection?",
              hermesReply: "Real enough to cast a reflection, Silvia, which is more than I can say for some people I have met. Aurelia says the Mirror Speakers never show themselves: only their reflection, and only to those who come in peace. She drew her line again just now, in the glass beside me. I think she is listening to us."
            },
            {
              id: "choice-35-fragment",
              text: "Keep the fragment safe.",
              silviaMsg: "Keep Fragment I safe, Hermes. Wrap it well.",
              hermesReply: "It is wrapped in my scarf, next to the Gilded Star, against my heart. Eight more, Silvia. Aurelia says every room of this theatre keeps one, and every room has its own trick."
            }
          ]
        },
        {
          step: 36,
          completed: true,
          hermesFinal: "We sleep tonight behind the gate, in the old dressing rooms, on piles of costumes, with the lamp turned low. Aurelia found a crown of paper stars and put it on my head. I have not taken it off.\n\nThe note sealed with ash is in my coat. Whoever wrote it knew you were coming, Silvia. Let us find out what they want before they find out what we have.\n\nFragment I is set in the mirror. Look at Path III on your map: the glass has begun to remember."
        },
        {
          // Station 21: the candles burn down and the Mirror Speaker opens a door onto a stair
          step: 37,
          hermesInitial: "Silvia, are you awake? Nobody sleeps in this theatre for long. The candles along the dressing rooms burned down all together, and in the glass at the end of the corridor the grey gown was standing beside a door that was not there before. She drew her line on it, and it opened on a stair going down.\n\nAurelia has already gone ahead; I can hear her counting the steps. Before I follow: the page “The Camera Obscura”, Silvia. It is the city of the third tower, drawn upside down. Aurelia says it is not a map. It is a memory: the city as it stood yesterday. Have it ready.",
          choices: [
            {
              id: "choice-37-go",
              text: "I have the page “The Camera Obscura”. Go down.",
              silviaMsg: "I have the page “The Camera Obscura” in front of me, Hermes, upside down. Go down the stair.",
              hermesReply: "Then down we go. Thirty-one steps, by Aurelia's count, and the air is colder at every one of them."
            },
            {
              id: "choice-37-upside",
              text: "Why is the city upside down?",
              silviaMsg: "Why is the city on the page “The Camera Obscura” upside down, Hermes?",
              hermesReply: "Aurelia says it is not a mistake. It is the whole point. She would not say more. She smiled at the sheet like someone who has done this before, a long time ago."
            },
            {
              id: "choice-37-careful",
              text: "Be careful on the stair.",
              silviaMsg: "Be careful on the stair, Hermes. Hold the rail.",
              hermesReply: "There is no rail. There is Aurelia's hand, and she has not let go of mine since the gate."
            }
          ]
        },
        {
          step: 38,
          completed: true,
          hermesFinal: "We are at the bottom. A door with a hole in it, no bigger than a coin, and no light anywhere. Aurelia has put her hand over my lamp. In a moment my eyes will learn the dark.\n\nWhen they have, I will tell you what is on the wall. Open Path III on your Quest Map, Silvia, and look with me. You have the sheet. I have a hole in a wall."
        },
        {
          // Station 21 debrief: the narrow house, the warm ashes and Fragment II
          step: 39,
          hermesInitial: "Fragment II is in my hands, Silvia, and my hands are black to the wrists. It was in the chimney of the narrow house, wrapped in a cloth that smelled of old smoke. The Ashes had been there. The hearth was still warm, and the walls were scratched with their sign, a circle with a line across it, over and over. They left in a hurry.\n\nAurelia stood in the street a long time, looking up at the chimney. She says a fire like that is not lit by people who want to hide. It was lit so that someone would look.",
          choices: [
            {
              id: "choice-39-house",
              text: "What was in the house?",
              silviaMsg: "What else was in the house, Hermes?",
              hermesReply: "Nothing but ash, a stool and a broom with no bristles. And a floorboard with a hollow under it, empty. Whatever the raiders carried out of that house, they carried it quickly."
            },
            {
              id: "choice-39-safe",
              text: "Is Fragment II safe?",
              silviaMsg: "Is Fragment II safe, Hermes? Is it wrapped?",
              hermesReply: "In my scarf, beside the first one. The two of them hum when they touch, Silvia, like two glasses on a table. Aurelia says it is only the cold. I do not think she believes it."
            },
            {
              id: "choice-39-where",
              text: "Where did the raiders go?",
              silviaMsg: "Where did the raiders go, Hermes?",
              hermesReply: "Deeper into the theatre. The cellar has a second stair, and from the bottom of it comes a sound like a great many people whispering at once. Aurelia says the next room is made of whispers."
            }
          ]
        },
        {
          step: 40,
          completed: true,
          hermesFinal: "We rest in the cellar of the narrow house, with the hearth for company and the dust of the Ashes on everything. Aurelia has drawn the picture on the wall, upside down, in the margin of her sketchbook, so that she will not forget it.\n\nFragment II is set in the mirror. Look at Path III on your map: two pieces now, and in the second there is a window with a candle in it."
        },
        {
          // Station 22: the hearth goes out and the second stair leads down to the whispers
          step: 41,
          hermesInitial: "Silvia, the hearth has gone out, and the whispering under the floor has not stopped all night. In the black window of the cellar the grey gown stood a moment by the second stair, and drew her line across it.\n\nAurelia is already lacing her boots. She says the room below was built by the Order to keep secrets, and that it keeps them very badly. The page “The Whispering Gallery”, Silvia. A hall shaped like an egg, two pins pulled out long ago, and a rose on the floor that listens. Have it ready.",
          choices: [
            {
              id: "choice-41-ready",
              text: "I have the page “The Whispering Gallery” ready.",
              silviaMsg: "I have the page “The Whispering Gallery” in front of me, Hermes. Go down.",
              hermesReply: "Then down we go, as quietly as two old people can. Aurelia has taken off her boots after all. She says the floor below remembers footsteps."
            },
            {
              id: "choice-41-pins",
              text: "What is the rose on the floor?",
              silviaMsg: "There is a rose drawn on the floor of the page “The Whispering Gallery”, Hermes. What is it?",
              hermesReply: "Aurelia says the Order set a bronze rose in the floor where the western pin stood, so that whoever came to listen would know where to stand. But the hall is dark, Silvia, and I will not see it under my feet. You will have to tell me where it is."
            },
            {
              id: "choice-41-quiet",
              text: "Be very quiet down there.",
              silviaMsg: "Be very quiet down there, Hermes. If you can hear them, they can hear you.",
              hermesReply: "Only at the right place, Aurelia says. Everywhere else the gallery swallows every sound. I will whisper to you from the stair, and nowhere else."
            }
          ]
        },
        {
          step: 42,
          completed: true,
          hermesFinal: "We are at the foot of the stair, at the door of a long hall with no corners. Columns all round it, and the dark in the middle. At the far end two voices are whispering, and I cannot make out one word.\n\nOpen Path III on your Quest Map, Silvia, and stand with me in the gallery. You have the page. I have two ears, and they are not as young as yours."
        },
        {
          // Station 22 debrief: the words of the Ashes, the mirrored tune, Fragment III and Aurelia's three words
          step: 43,
          hermesInitial: "Fragment III is in my scarf with the other two, Silvia. They do not hum any more when they touch: they sing, very softly, the five bells of the niche, backwards.\n\nAnd we heard the Ashes. 'Leave it. She will come.' I have been turning those five words over all night. They are not hunting us. They are waiting for you. Aurelia says the three words scratched inside the niche door are for you: ‘Listen, and answer.’",
          choices: [
            {
              id: "choice-43-she",
              text: "Who is 'she'?",
              silviaMsg: "Who did they mean, Hermes? 'She will come.'",
              hermesReply: "Aurelia looked at me, and I looked at the page of the gallery in my hand, the same page you have. I think we both know, Silvia. What I do not know is why they would wait for you instead of stopping you."
            },
            {
              id: "choice-43-line",
              text: "What do the words mean?",
              silviaMsg: "What does ‘Listen, and answer’ mean, Hermes?",
              hermesReply: "Aurelia says the Order liked its echoes exact: a sound that comes back is not an echo, it is an answer. And whoever listens well is already answering."
            },
            {
              id: "choice-43-aurelia",
              text: "What did Aurelia whisper?",
              silviaMsg: "What does Aurelia whisper toward the east end, Hermes?",
              hermesReply: "She will not tell me. Something short, always the same, and it comes back to us small and clear. Once I thought it was my name. Then I thought it was a date. I am too old to ask twice."
            }
          ]
        },
        {
          step: 44,
          completed: true,
          hermesFinal: "We sleep by the west pin, wrapped in our coats on the cold floor. Every sound in the gallery comes to us here, and none of it is the Ashes any more: only drops of water, and the columns settling.\n\nFragment III is set in the mirror. Look at Path III on your map: three pieces now, and in the third there is an arch, and the edge of a balcony."
        },
        {
          // Station 23: the stair goes up to the Automaton Orchestra
          step: 45,
          hermesInitial: "The little door of the gallery opens on a stair that goes up, Silvia, and at the top there is a door with a lute carved on it. Keep the page “The Automaton Orchestra” close.",
          choices: [
            {
              id: "choice-45-ready",
              text: "I have “The Automaton Orchestra” open. Go in.",
              silviaMsg: "I have “The Automaton Orchestra” open. Go in.",
              hermesReply: "…"
            },
            {
              id: "choice-45-lute",
              text: "Ask Aurelia what the lute means.",
              silviaMsg: "Ask Aurelia what the lute means.",
              hermesReply: "…"
            },
            {
              id: "choice-45-first",
              text: "You go first, Hermes. You can do this.",
              silviaMsg: "You go first, Hermes. You can do this.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 46,
          completed: true,
          hermesFinal: "We are inside: three musicians of pear wood and brass, and a bronze cylinder with every pin pulled out. Open Path III on your Quest Map and stand with me at the cylinder."
        },
        {
          // Station 23 debrief: the orchestra plays, the second note, Fragment IV
          step: 47,
          hermesInitial: "They played, Silvia, the mirrored song from end to beginning. In a drawer of the cylinder: Fragment IV and a second note sealed with ash. Under the lutenist’s stool: the Lutenist’s Key.",
          choices: [
            {
              id: "choice-47-note",
              text: "Who keeps writing these notes?",
              silviaMsg: "Who keeps writing these notes?",
              hermesReply: "…"
            },
            {
              id: "choice-47-song",
              text: "Aurelia knew the song.",
              silviaMsg: "Aurelia knew the song.",
              hermesReply: "…"
            },
            {
              id: "choice-47-key",
              text: "Keep the key. We will need it.",
              silviaMsg: "Keep the key. We will need it.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 48,
          completed: true,
          hermesFinal: "We sleep in the orchestra pit, under the musicians. Fragment IV is set in the mirror: a winged horse in bronze. Four of nine."
        },
        {
          // Station 24: the ropes above the stage and the iron curtain
          step: 49,
          hermesInitial: "The Ashes are up in the fly tower cutting ropes, and the iron curtain comes down a little with every cut. Keep “The Fly Tower” and “The Ashes Before Christ” close.",
          choices: [
            {
              id: "choice-49-climb",
              text: "Both pages are open. Climb.",
              silviaMsg: "Both pages are open. Climb.",
              hermesReply: "…"
            },
            {
              id: "choice-49-cradle",
              text: "Ask Aurelia about the cradle.",
              silviaMsg: "Ask Aurelia about the cradle.",
              hermesReply: "…"
            },
            {
              id: "choice-49-clock",
              text: "Let me handle the clock. You just climb.",
              silviaMsg: "Let me handle the clock. You just climb.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 50,
          completed: true,
          hermesFinal: "We are on the fly gallery, by the empty cradle and the clinometer. Open Path III on your Quest Map, Silvia, and be quick."
        },
        {
          // Station 24 debrief: the curtain rises, the tally of 1970, Fragment V
          step: 51,
          hermesInitial: "The curtain is up. On the cradle, Aurelia’s chalk tally from 1970; in its pulley, Fragment V; and the brass plumb-bob came away in my hand.",
          choices: [
            {
              id: "choice-51-tally",
              text: "Ask Aurelia about the tally.",
              silviaMsg: "Ask Aurelia about the tally.",
              hermesReply: "…"
            },
            {
              id: "choice-51-plumb",
              text: "Keep the plumb-bob. It knows straight down.",
              silviaMsg: "Keep the plumb-bob. It knows straight down.",
              hermesReply: "…"
            },
            {
              id: "choice-51-rest",
              text: "Hermes, sit down and breathe.",
              silviaMsg: "Hermes, sit down and breathe.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 52,
          completed: true,
          hermesFinal: "We rest on the fly gallery. Fragment V is set in the mirror: a stair of white stone under a lamp. Five of nine."
        },
        {
          // Station 25: the shadow stage and the disc of the vow
          step: 53,
          hermesInitial: "Behind the stage, a white screen and three lamps that nobody lit. Aurelia says they made a promise here, with a disc. Keep “The Shadow Theatre” and “The Disc and the Vow” close.",
          choices: [
            {
              id: "choice-53-play",
              text: "The seal is ready. Let’s play the scenes.",
              silviaMsg: "The seal is ready. Let’s play the scenes.",
              hermesReply: "…"
            },
            {
              id: "choice-53-vow",
              text: "Ask Aurelia about the vow.",
              silviaMsg: "Ask Aurelia about the vow.",
              hermesReply: "…"
            },
            {
              id: "choice-53-disc",
              text: "You made a disc, Hermes. Remember it.",
              silviaMsg: "You made a disc, Hermes. Remember it.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 54,
          completed: true,
          hermesFinal: "We are at the shadow stage, with the moon, the tower and the masked figure. Open Path III on your Quest Map and set the scenes with me."
        },
        {
          // Station 25 debrief: ALWAYS, the Twin Disc, Fragment VI
          step: 55,
          hermesInitial: "ALWAYS, Silvia. The shadows said it, and Aurelia remembered the vow. Behind the screen: her bronze disc, Fragment VI and a letter from December 1970.",
          choices: [
            {
              id: "choice-55-give",
              text: "Let Aurelia keep the disc.",
              silviaMsg: "Let Aurelia keep the disc.",
              hermesReply: "…"
            },
            {
              id: "choice-55-say",
              text: "Hermes, you said it once. Say it again.",
              silviaMsg: "Hermes, you said it once. Say it again.",
              hermesReply: "…"
            },
            {
              id: "choice-55-letter",
              text: "Read me her letter first.",
              silviaMsg: "Read me her letter first.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 56,
          completed: true,
          hermesFinal: "We sleep in the wings. Fragment VI is set in the mirror: a fountain with snow on its rim. Six of nine."
        },
        {
          // Station 26: the hall of glass
          step: 57,
          hermesInitial: "Beyond the wings, a hall of mirrors. In 1998 I turned back at this door. Keep “The Hall of Mirrors” and “The Doctrine of the Mirror Speaker” close.",
          choices: [
            {
              id: "choice-57-plan",
              text: "I have the plan. Walk where I say.",
              silviaMsg: "I have the plan. Walk where I say.",
              hermesReply: "…"
            },
            {
              id: "choice-57-again",
              text: "You turned back once. Not this time.",
              silviaMsg: "You turned back once. Not this time.",
              hermesReply: "…"
            },
            {
              id: "choice-57-lead",
              text: "Let Aurelia lead. She remembers.",
              silviaMsg: "Let Aurelia lead. She remembers.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 58,
          completed: true,
          hermesFinal: "We are at the West gate of the hall. Far ahead, in the glass, a figure walks away from us. Open Path III on your Quest Map and walk me through."
        },
        {
          // Station 26 debrief: the man in the glass, the golden feather, Fragment VII
          step: 59,
          hermesInitial: "We are through. The figure in the glass walked ahead of us all the way and left a golden feather at the door. Fragment VII was by the dark glass.",
          choices: [
            {
              id: "choice-59-enemy",
              text: "He is not your enemy, Hermes.",
              silviaMsg: "He is not your enemy, Hermes.",
              hermesReply: "…"
            },
            {
              id: "choice-59-feather",
              text: "Keep the feather for me.",
              silviaMsg: "Keep the feather for me.",
              hermesReply: "…"
            },
            {
              id: "choice-59-glass",
              text: "Ask Aurelia about the dark glass.",
              silviaMsg: "Ask Aurelia about the dark glass.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 60,
          completed: true,
          hermesFinal: "We sleep beside the dark glass. Fragment VII is set in the mirror: a green copper roof under snow. Seven of nine."
        },
        {
          // Station 27: the lantern in the dome and the iron pin
          step: 61,
          hermesInitial: "A lantern of quartz prisms hangs in the dome, and Aurelia’s iron pin of 1970 is still in its gears. Keep “The Kaleidoscope Lantern” and “The Terrace Under the Stars” close.",
          choices: [
            {
              id: "choice-61-climb",
              text: "Climb. I will read the rays.",
              silviaMsg: "Climb. I will read the rays.",
              hermesReply: "…"
            },
            {
              id: "choice-61-terrace",
              text: "Ask her about the terrace.",
              silviaMsg: "Ask her about the terrace.",
              hermesReply: "…"
            },
            {
              id: "choice-61-known",
              text: "You couldn’t have known, Hermes.",
              silviaMsg: "You couldn’t have known, Hermes.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 62,
          completed: true,
          hermesFinal: "We are at the lantern, by the passage dial and the iron pin. Open Path III on your Quest Map and turn the lantern with me."
        },
        {
          // Station 27 debrief: NORTH, the terrace, the third note, Fragment VIII
          step: 63,
          hermesInitial: "NORTH, Silvia. The terrace door opened. On the parapet, the third note sealed with ash; in the lantern’s base, Fragment VIII and her letter of August 1971.",
          choices: [
            {
              id: "choice-63-note",
              text: "Read the note to Aurelia.",
              silviaMsg: "Read the note to Aurelia.",
              hermesReply: "…"
            },
            {
              id: "choice-63-pin",
              text: "Keep the pin. It belongs to both of you.",
              silviaMsg: "Keep the pin. It belongs to both of you.",
              hermesReply: "…"
            },
            {
              id: "choice-63-look",
              text: "Hermes, look at her, not at the mountains.",
              silviaMsg: "Hermes, look at her, not at the mountains.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 64,
          completed: true,
          hermesFinal: "We sleep on the terrace under the lantern. Fragment VIII is set in the mirror: a lamp-post with two globes, in falling snow. Eight of nine."
        },
        {
          // Station 28: the great stage and the empty frame
          step: 65,
          hermesInitial: "The great stage is lit, and in the middle stands an empty frame with nine places. Keep “The Stage of the Mirror Speaker” and “Back to the Peaks” close.",
          choices: [
            {
              id: "choice-65-set",
              text: "I will set them. Lay them out for me.",
              silviaMsg: "I will set them. Lay them out for me.",
              hermesReply: "…"
            },
            {
              id: "choice-65-earned",
              text: "Hermes, you have earned this too.",
              silviaMsg: "Hermes, you have earned this too.",
              hermesReply: "…"
            },
            {
              id: "choice-65-frame",
              text: "Ask Aurelia what the frame remembers.",
              silviaMsg: "Ask Aurelia what the frame remembers.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 66,
          completed: true,
          hermesFinal: "The nine pieces lie at the foot of the frame. Open Path III on your Quest Map, Silvia, one last time."
        },
        {
          // Station 28 debrief: the mirror whole, and the climber far behind
          step: 67,
          hermesInitial: "The mirror is whole. It shows a great house of stone under snow, and far behind it Pope-E climbing toward the peaks with the Astrolabe.",
          choices: [
            {
              id: "choice-67-follow",
              text: "We follow him to the peaks.",
              silviaMsg: "We follow him to the peaks.",
              hermesReply: "…"
            },
            {
              id: "choice-67-right",
              text: "Hermes, you were right to keep going.",
              silviaMsg: "Hermes, you were right to keep going.",
              hermesReply: "…"
            },
            {
              id: "choice-67-bridge",
              text: "Ask Aurelia if she remembers the bridge.",
              silviaMsg: "Ask Aurelia if she remembers the bridge.",
              hermesReply: "…"
            }
          ]
        },
        {
          step: 68,
          completed: true,
          hermesFinal: "We sleep under the whole mirror. Fragment IX is set: nine of nine. At first light we turn north, toward Tower I."
        },
        {
          // Tower I, the return (texts in wire-script-peaks.js): dawn at Tower III, the white dove, north on 354°
          step: 69,
          hermesInitial: "…",
          choices: [
            {
              id: "choice-69-north",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-69-lead",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-69-arm",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            }
          ]
        },
        {
          // the climb up the Chasm Pass (march leg 70, three hours): the dove comes back, the package under the stone
          step: 70,
          completed: true,
          hermesFinal: "…"
        },
        {
          // Station 29: the observatory at dusk, the mirrors turned to the wall, the lamp on the terrace
          step: 71,
          hermesInitial: "…",
          choices: [
            {
              id: "choice-71-turn",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-71-house",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-71-aurelia",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            }
          ]
        },
        {
          // the way in: the crank and the first mirror
          step: 72,
          completed: true,
          hermesFinal: "…"
        },
        {
          // Station 29 debrief: the cedar shelf opens, the chart case, a blue thumbprint
          step: 73,
          hermesInitial: "…",
          choices: [
            {
              id: "choice-73-stair",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-73-sit",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-73-dome",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            }
          ]
        },
        {
          // the watch: two hours at the foot of the terrace stair
          step: 74,
          completed: true,
          hermesFinal: "…"
        },
        {
          // Station 30: who opens the case (she, Hermes or Aurelia)
          step: 75,
          hermesInitial: "…",
          choices: [
            {
              id: "choice-75-silvia",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-75-hermes",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-75-aurelia",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            }
          ]
        },
        {
          // the way in: eight pieces on the light table
          step: 76,
          completed: true,
          hermesFinal: "…"
        },
        {
          // Station 30 debrief: the sky of the vow mended, 41° in the margin
          step: 77,
          hermesInitial: "…",
          choices: [
            {
              id: "choice-77-sums",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-77-date",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-77-moment",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            }
          ]
        },
        {
          // the watch: three hours, the lamp on the terrace
          step: 78,
          completed: true,
          hermesFinal: "…"
        },
        {
          // Station 31: the terrace, the Astrolabe and the man in the mask
          step: 79,
          hermesInitial: "…",
          choices: [
            {
              id: "choice-79-walk",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-79-speak",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-79-aurelia",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            }
          ]
        },
        {
          // the way in: the line goes quiet
          step: 80,
          completed: true,
          hermesFinal: "…"
        },
        {
          // Station 31 debrief: the bridge of 1971, the two discs, the Astrolabe in her hands
          step: 81,
          hermesInitial: "…",
          choices: [
            {
              id: "choice-81-yours",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-81-thanks",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-81-mask",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            }
          ]
        },
        {
          // the mask set down, the note inside it, and the notebook of the clues (the reveal); then the watch
          step: 82,
          completed: true,
          hermesFinal: "…"
        },
        {
          // down into the gorge: the lamp on its hook, the door under the first arch of the Southern Bridge
          step: 83,
          hermesInitial: "…",
          choices: [
            {
              id: "choice-83-knock",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-83-lamp",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-83-aurelia",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            }
          ]
        },
        {
          // the way in: the door and the lamp
          step: 84,
          completed: true,
          hermesFinal: "…"
        },
        {
          // inside the Vault of the Grand Eclipse
          step: 85,
          hermesInitial: "…",
          choices: [
            {
              id: "choice-85-thanks",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-85-now",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            },
            {
              id: "choice-85-book",
              text: "…",
              silviaMsg: "…",
              hermesReply: "…"
            }
          ]
        },
        {
          // the last words on the wire: the Order thanks its Keeper
          step: 86,
          completed: true,
          hermesFinal: "…"
        }
      ];



      // =======================================================================
      // THE DAWN SEGMENT: from the end of the storm to the North Portal of the Whispering Chasm
      // Hermes remembers the tone Silvia used so far (warm / protective / tactical / analytic).
      // =======================================================================
      const HERMES_TONE_MAP = {
        'choice-0-grounded': 'warm', 'choice-0-protective': 'protective', 'choice-0-cipher': 'analytic',
        'choice-1-name-hermes': 'warm', 'choice-1-name-cartographer': 'tactical', 'choice-1-name-order': 'analytic',
        'choice-2-wash-flint': 'protective', 'choice-2-cairns-compass': 'analytic', 'choice-2-lookout-spyglass': 'tactical',
        'choice-2-tactical': 'tactical', 'choice-2-landmarks': 'analytic', 'choice-2-windbreak': 'analytic',
        'choice-3-bearing-direct': 'tactical', 'choice-3-bearing-encouraging': 'warm', 'choice-3-bearing-cautious': 'protective'
      };
      const HERMES_TONE_LINES = {
        warm: "Silvia, your voice is the first sound I wanted to hear this morning. Thank you for staying on the wire all night.",
        protective: "Silvia, I slept sitting up, which you would have scolded me for, but I am in one piece. You can stop worrying for a moment.",
        tactical: "Silvia, shelter first and then the road: that was your plan, and it worked. Now for the road.",
        analytic: "Silvia, you trusted the stones of 1998 over the wind. I tested that this morning, and you were right."
      };
      const HERMES_TONE_FINALE = {
        warm: "I could not have lifted those stones with a heavy heart, and you kept mine light. Thank you.",
        protective: "You watched every step I took, even from so far away. I felt it.",
        tactical: "Clean work: no wasted moves, no loose ends. That is how a good survey is done.",
        analytic: "You found the order in the stones before I did. I think the Order would have liked you."
      };

      // Dawn steps: 0 and 1 are conversations, 2 is Cairn I (the stone-stacking game), 3 is the finale (done).
      const DAWN_DONE = 3;
      const DAWN_THREAD = [
        {
          step: 0,
          divider: "Dawn · The Great Silence",
          hermesInitial: "The wind has stopped. I woke up because of the quiet, not because of any noise.\n\nOut here they call it the Great Silence. After a big storm the desert holds its breath, and every sound carries for miles. I can hear my own heartbeat. I can hear sand sliding off the ledge, one grain at a time.\n\nI opened the door a crack. The sky is the color of a peach and the red dust still hangs low over the ground. Nothing moves: no raiders, no wagons, not even a bird.\n\nThe page “The Desert” in your journal lists the Three Laws of the Waste. Which one should I trust first this morning?",
          choices: [
            {
              id: "dawn-0-wash",
              tone: "tactical",
              text: "Law 2 on the page “The Desert”, the Dry Wash: the packed gravel of the riverbed is the only firm road.",
              silviaMsg: "Law 2 on the page “The Desert”, Hermes: the Dry Wash. The packed gravel of the dry riverbed is the only firm road through the canyons.",
              hermesReply: "The Dry Wash. Yes. The sand will take a week to settle, but gravel packed by a thousand floods does not care about one storm.\n\nThere is a riverbed just below the watchtower. My map calls it Wadi al-Hajar, the river of stones. I will go down to it and keep my eyes open."
            },
            {
              id: "dawn-0-shadow",
              tone: "analytic",
              text: "Law 1 on the page “The Desert”, the Meridian Shadow: wait for noon and read true north from the shortest shadow.",
              silviaMsg: "Law 1 on the page “The Desert”, Hermes: the Meridian Shadow. At true noon the shortest shadow shows true north, and north points home to the observatory.",
              hermesReply: "A fine law, and I will keep it close. Something tells me shadows will matter again before this journey is over.\n\nBut noon is hours away, and the silence will not last. While I wait, I will go down to the riverbed under the watchtower. Wadi al-Hajar, the river of stones: dry now, but it is the other law on that sheet, and it is right under my feet."
            },
            {
              id: "dawn-0-rest",
              tone: "protective",
              text: "Don't rush out, Hermes. Eat something, drink some water, and test the ground before you trust it.",
              silviaMsg: "Don't rush out, Hermes. Eat something, drink some water, and test the ground before you trust it. The page “The Desert” can wait five minutes.",
              hermesReply: "Dry figs and a mouthful of water, as ordered. I feel almost human again.\n\nAnd I tested the ground, I promise: three taps with my stick on every step. The only firm road out of here is the one your page “The Desert” calls the Dry Wash, the old riverbed under the watchtower. Wadi al-Hajar, the river of stones. I am going down."
            }
          ]
        },
        {
          step: 1,
          divider: "The Dry River · Wadi al-Hajar",
          hermesInitial: "I am standing in Wadi al-Hajar now. It is wider than a street, with red walls on both sides and a floor of smooth gray stones, polished by water that left long ago. The silence is even deeper down here.\n\nThe map on the page “Grand Desert Map · North-West” marks the safe road running west, straight to the canyon mouth. But my feet want to turn south, following this dry river into the unknown.\n\nI have no reason for it, Silvia. It is only a hunch, a pull like a quiet hand on my sleeve. Do I trust it, or do we stick strictly to the surveyor's line?",
          sketch: { src: "./assets/chat/sketch_dry_wash.webp", caption: "The dry riverbed, from the ledge below the watchtower." },
          choices: [
            {
              id: "dawn-1-trust",
              tone: "warm",
              text: "Trust it, Hermes. A hunch is just an old memory you cannot read yet. Follow the river south, and tell me what you find.",
              silviaMsg: "Trust it, Hermes. A hunch is just an old memory you cannot read yet. Follow the river south, and tell me what you find.",
              hermesReply: "An old memory I cannot read yet... I like that. It is a kinder name than a foolish old man's whim.\n\nI am following the river south, one stone at a time."
            },
            {
              id: "dawn-1-marker",
              tone: "tactical",
              text: "Go take a look, Hermes, but leave a chalk mark every hundred paces. If it's nothing or looks dangerous, do not touch anything and turn back.",
              silviaMsg: "Go take a look, Hermes, but leave a chalk mark every hundred paces. If it's nothing or looks dangerous, do not touch anything and turn back.",
              hermesReply: "Chalk stripes on the stones, every hundred paces. Done. I will inspect the riverbed, but I will keep my hands in my pockets until you give the word.\n\nI am walking south along the dry river."
            },
            {
              id: "dawn-1-reject",
              tone: "protective",
              isBypass: true,
              text: "No, Hermes. Do not chase hunches in an empty desert. The map says west to the canyon. Keep your canteen full and head straight to the portal.",
              silviaMsg: "No, Hermes. Do not chase hunches in an empty desert. The map says west to the canyon. Keep your canteen full and head straight to the portal.",
              hermesReply: "You are right, Silvia. A surveyor who follows whims in the waste is a surveyor who does not come back. The sun is climbing, and our water is too precious for ghost hunts.\n\nI am turning west, away from the river, following the hard rock shelf straight toward the gorge."
            }
          ]
        },
        {
          step: 2,
          divider: "The Heart of the River",
          hermesInitial: "Silvia! Stop everything. Look at what the river was hiding.\n\nA heap of stones, half buried in silt. They are round river stones, not cut sandstone, and somebody stacked them into a cone by hand. A long time ago, judging by the dust on them. I know this shape, and I cannot tell you how.\n\nAt the foot of the heap there is a flat slab with three round hollows cut into it, three foundations in a row. Four stones of different sizes lie on the first one, the largest at the bottom. A line of old letters on the slab says that the pile must be carried to the third hollow, one stone at a time, never a big stone on a small one.\n\nMy hands are shaking from thirst and my head is foggy. You see this better from where you are. What should we do?",
          sketch: { src: "./assets/chat/sketch_cairn_one.webp", caption: "Half buried in silt: river stones, stacked by an old hand." },
          game: true
        },
        {
          step: 3,
          divider: "The North Portal",
          hermesFinal: "It is done. The last stone settled and the whole base gave a soft click, as if the river itself had exhaled. A hollow opened under the third foundation, and in it lay a flat disc of sandstone, as big as my palm: a sun above a wavy line. The Wash River seal.\n\nI have no idea what it opens. But the Order does not hide things without a reason, so it goes into the front pocket of my satchel, and I will carry it carefully.\n\n{TONE}\n\nI followed the river to its end, and the red walls closed in around me. At the end of the wash the rock splits open into a narrow gate: the North Portal of the Whispering Chasm. The wind is already murmuring inside, so softly that I can almost make out words.\n\nOpen the Grand Desert Map, Silvia, and find the page “The Whispering Chasm” in your journal. This is where the canyon begins.",
          sketch: { src: "./assets/chat/sketch_chasm_mouth.webp", caption: "The North Portal of the Whispering Chasm." }
        }
      ];

      const FIELD_INQUIRIES = [
        {
          id: "inq-shelter",
          title: "Where is this cliffside workshop?",
          category: "The Workshop",
          group: "workshop",
          answer: "I set up camp inside an old stone shelter at Watchtower VI, right against the canyon wall. There is an ancient fireplace, a stone workbench, and old tools left behind. That's where I put this telegraph together from spare brass gears and copper wire."
        },
        {
          id: "inq-map-quadrants",
          title: "Why is the desert map split into four pages?",
          category: "The Grand Map",
          group: "desert",
          answer: "The desert is huge! It was too large to fit on a single page, so I drew it across four journal leaves: Northwest, Northeast, Southwest, and Southeast. Together, they show the solid rocky ground that sandstorms can't wash away."
        },
        {
          id: "inq-raiders-astrolabe",
          title: "What happened to the real Astrolabe?",
          category: "The Stolen Relic",
          group: "astrolabe",
          answer: "Weeks ago, raiders broke into the Alpine Observatory and stole the original Astrolabe. The one I have with me is just a backup copy I made from scrap metal. The raiders headed south into the desert, but their heavy wagons broke down in the storm. They are stuck somewhere ahead, and we need to get the real Astrolabe back."
        },
        {
          id: "inq-desert-oracle",
          title: "Who is the Desert Oracle and where is Tower II?",
          category: "Guardians",
          group: "desert",
          answer: "She is the second guardian of the Order, living at Tower II (The Sandstone Sanctuary) deep in the Great Erg. While I study the stars in the night sky, she understands the desert earth, sun shadows, and celestial alignments. She knows exactly where the thieves are hiding and how to breach their defenses."
        },
        {
          id: "inq-oasis-steles",
          title: "What are the three sandstone steles at the Nomad Ruins?",
          category: "The Nomad Ruins",
          group: "desert",
          answer: "Standing among the ruined walls of the nomad camp at Camp VII are three tall sandstone steles. The middle one holds the same ten words as the page “The Desert Lexicon & Al-Qibla”, every groove packed with sand. The second one has a stone curb at its foot, where the needle's shadow lights the line [R] × 2 = [F] once Al-Qibla is locked. The tallest carries the bronze Al-Qibla sun compass. Two of the raiders stayed behind to watch them, one asleep and one walking a round with a torch."
        },
        {
          id: "inq-al-qibla",
          title: "What is the Al-Qibla heading and why 194° SSW?",
          category: "Navigation",
          group: "desert",
          answer: "Al-Qibla is the sacred direction dial used by nomads to cross trackless dune seas. In the raiders' bivouac, its needle locks on 194° South-Southwest: the heading the BC Ashes carved before they fled with the Astrolabe. A needle has two ends, though: the sun-bird's tail points the reverse way, 14° North-Northeast, through the shifting sands of the Great Erg to Tower II (The Sandstone Sanctuary). Without this calibrated line, an expedition would wander in circles and perish in the Erg."
        },
        {
          id: "inq-four-wells",
          title: "What are the Four Wells of Camp VIII?",
          category: "The Clepsydra",
          group: "desert",
          answer: "Camp VIII is the old water stop on the road toward Tower II. The nomads cut four basins there, a falcon, a jackal, a scarab and a serpent, and left a plate about seekers and shadow-hours. The page “The Oasis Clepsydra” is the account that keeps Hermes lucid. Do not trust what the heat shows him until that page agrees."
        },
        {
          id: "inq-shadow-hours",
          title: "How do shadow-hours work in the Clepsydra?",
          category: "Hydraulics",
          group: "desert",
          answer: "The page “The Oasis Clepsydra” gives four arrival hours, one for each seeker. Added together they are the Clepsydra Key, written in Roman numerals on the plate. When that key is engraved, the basins go out: they were the heat. The real water is the cleft under the falcon."
        },
        {
          id: "inq-falcon-weir",
          title: "What is the Falcon Weir inscription [P] - [A] = 14?",
          category: "The Cipher Ledger",
          group: "astrolabe",
          answer: "Scratched beside the falcon, at the real spring, are two checks and no new letter: [P] − [A] = 14, and under it, smaller, [Q] + [Z] = 19. They confirm letters Silvia can already calculate. The web does not show their values."
        },
        {
          id: "inq-phoenix-sigil",
          title: "What is the Desert Sigil PHOENIX?",
          category: "Sacred Lore",
          group: "desert",
          answer: "The seven circled letters of the Nomad Ruins crossword spell P-H-O-E-N-I-X, the mythical fire-bird that is reborn from its own ashes under the noon sun. Ancient temple records state that the Desert Oracle only opens the stone sanctuary gates to pilgrims who present this sacred sigil."
        },
        {
          id: "inq-dust-navigation",
          title: "How do we find our way through dust and storms?",
          category: "Navigation",
          group: "desert",
          answer: "Never walk over soft sand dunes that shift in the wind. Always follow dry, rocky riverbeds where your footing is solid, check shadows at noon to find north, and look for stone markers buried along the path."
        },
        {
          id: "inq-teletype-wire",
          title: "How does this telegraph work?",
          category: "The Telegraph",
          group: "workshop",
          answer: "The howling gales severed the old copper lines along the high ridge, so I salvaged clock gears, a copper coil, and a battery cell here in the shelter to rig this direct telegraph wire. It sends electrical pulses along the canyon wall straight to your console, entirely sheltered from the storm."
        },
        {
          id: "inq-three-laws",
          title: "What are the rules for surviving the desert?",
          category: "Desert Rules",
          group: "desert",
          answer: "Three simple rules: 1. At noon, your shadow points north. 2. Walk on hard riverbeds, never loose sand dunes. 3. Look for stone piles and buried metal markers to stay on course."
        },
        {
          id: "inq-1998-log",
          title: "What is the Autumn 1998 Field Log?",
          category: "Old Journal",
          group: "astrolabe",
          answer: "Twenty-eight years ago, in 1998, I surveyed this desert. I built the three stone cairns and buried the first 112° copper marker under the third of them, and its twin at the foot of the watchtower trail, so that someone could follow my trail years later. That someone is you, Silvia."
        },
        {
          id: "inq-languages",
          title: "Why are notes written in different languages?",
          category: "Languages",
          group: "workshop",
          answer: "Travelers and merchants from all over the world have crossed this desert for centuries, and the raiders come from different places too. That's why you'll find notes in English, Spanish, French, and Catalan throughout the journal."
        },
        {
          id: "inq-eclipse-order",
          title: "What is The Eclipse Order?",
          category: "The Order",
          group: "constellation",
          answer: "An old fellowship of astronomers, builders and thinkers who guard secrets that travel between worlds. Its sign is the disc that is half white and half dark, and its sacred hour is 22:22, when the constellations reach their highest point. I joined the Order as a young man, and I still serve it."
        },
        {
          id: "inq-three-towers",
          title: "What are the Three Ancient Towers?",
          category: "The Order",
          group: "constellation",
          answer: "The Order raised three towers to watch over its secrets. Tower I is the Alpine Observatory, high in the snow, where I kept the stars. Tower II is the Sandstone Sanctuary in the desert, home of the Oracle. Tower III is the Stage Tower, where the Mirror Speaker guards light, symmetry and music. The raiders believe that when all three are lined up, a forbidden fourth chamber will open."
        },
        {
          id: "inq-true-name",
          title: "Why did you call yourself the Cartographer?",
          category: "Hermes",
          group: "constellation",
          answer: "A long time ago I lost someone I loved at the Southern Bridge, and I buried my name with her. For years I answered only to the Cartographer. Then you spoke the words I had carved into a brass dial, and you gave my name back to me. You can call me Hermes."
        },
        {
          id: "inq-eclipse-script",
          title: "What is the Eclipse Script?",
          category: "The Alphabet",
          group: "constellation",
          answer: "It is the Order's own alphabet: twenty-six glyphs carved in stone and bronze. They look strange, but each one stands for an ordinary letter. The numbers hidden behind the letters are another matter. You must work those out yourself in your Cipher Ledger, and I will never hand them to you."
        },
        {
          id: "inq-distant-light",
          title: "What does \"Distant Light\" mean?",
          category: "The Order",
          group: "constellation",
          answer: "Starlight leaves its star long before it reaches your eye, so what looks far away is already on its way to you. The Order has a saying for it: what is far is not lost, it is simply on its way."
        },
        {
          id: "inq-six-stars",
          title: "Which stars can the Astrolabe point to?",
          category: "The Astrolabe",
          group: "astrolabe",
          answer: "Only six: Aldebaran, Polaris, Vega, Altair, Deneb and Arcturus. They are the master stars of its star web. For the rest of the sky we have to work things out together, using the games in your journal."
        },
        {
          id: "inq-replica-flaws",
          title: "Why is your replica Astrolabe not as good as the real one?",
          category: "The Astrolabe",
          group: "astrolabe",
          answer: "I made it from scrap brass in a hurry. Its parts are loose, its star pointers are not as sharp, and its readings can be off by a few degrees. It is good enough to teach us, but not good enough to open anything."
        },
        {
          id: "inq-fourth-chamber",
          title: "What do the raiders want with the Astrolabe?",
          category: "The Stolen Relic",
          group: "astrolabe",
          answer: "We intercepted their orders. They believe the Astrolabe can find a forbidden fourth chamber when it is lined up with the Three Towers. They think I only ever used it as a telescope, and I will not be the one to tell them otherwise."
        },
        {
          id: "inq-ledger-how",
          title: "How do I use the Cipher Ledger?",
          category: "The Cipher Ledger",
          group: "astrolabe",
          answer: "It starts empty on purpose. Every equation we find is a clue: two letters, joined by a sum or a difference. Put two clues about the same letters side by side and the values begin to fall out. Write what you work out in the Ledger, then test it against the next clue. If you get stuck, look for another equation that shares a letter."
        },
        {
          id: "inq-signal-meter",
          title: "What does the signal meter show?",
          category: "The Telegraph",
          group: "workshop",
          answer: "It shows how clearly the wire carries my voice to you. Solid rock and calm air keep it high; wind and dust push it down. If it drops, wait a little and ask again. The wire always comes back."
        },
        {
          id: "inq-safe-here",
          title: "Are you safe where you are?",
          category: "Hermes",
          group: "workshop",
          answer: "For now. The shelter has thick walls, a fire and enough water to last. The raiders are stuck in the dunes. What worries me most is the storm, not them. Keep solving, Silvia. Knowing you are out there keeps me steady."
        },
        {
          id: "inq-journal-purpose",
          title: "Why does the journal hold maps and puzzles?",
          category: "Old Journal",
          group: "workshop",
          answer: "The raiders can listen to the wire and the radio, but they have never seen the journal. What I cannot say through the air, I put on paper, and only you can read it."
        },
        {
          id: "inq-chasm",
          title: "What is the Whispering Chasm?",
          category: "The Whispering Chasm",
          group: "desert",
          answer: "A deep, narrow canyon that twists back on itself like a knot, and the wind inside it carries every sound, even a whisper. Long ago the desert walkers hid six relics in it, one on each of six cairns, and left four laws for anyone who follows them. Never walk the same ground twice. Never take the quick road that skips the cairns. Find all six, in order, before you leave. And treat every dead end as a trap. The page “The Whispering Chasm” of your journal shows the whole maze from above, so you can see what I cannot."
        },
        {
          id: "inq-cairns",
          title: "What are the Cairns?",
          category: "The Grand Map",
          group: "desert",
          answer: "Five stone markers of the Order stand along the only safe road through the desert. In 1998 I raised three piles of stones to mark my own route, never imagining they would matter again. The first Cairn gave up its seal when I followed a hunch along the dry riverbed, and I still wonder why my hands remembered the place."
        },
        {
          id: "inq-salt-playa",
          title: "What is the Salt Playa?",
          category: "The Salt Playa",
          group: "desert",
          answer: "A dry lake of blinding white salt. Under the crust there are pockets of brine that swallow boots. The old surveyors marked the safe slabs with facets and letters, and the safe way across follows a pattern. Count carefully before you tell me where to step."
        },
        {
          id: "inq-bc-ashes",
          title: "Who are the raiders?",
          category: "The Stolen Relic",
          group: "desert",
          answer: "They call themselves the BC Ashes. At Camp VII their banner opened in the wind as the last riders left: a bird of fire, the same mark that is burned into the oilcloth of their wagon, and on the hearth stone one of them had cut their name with a knife. They are bandits, but they do not steal blindly. They wanted the Astrolabe for what it might open."
        },
        {
          id: "inq-great-silence",
          title: "Why is the desert so quiet after a storm?",
          category: "The Great Silence",
          group: "desert",
          answer: "The old nomads call it the Great Silence. When the wind drops, the air is clean and still, and a voice or a footstep can carry for miles. The page “The Desert” says the desert is the purest archive of the Order: it strips away everything and leaves only the stone. Listen well after a storm. You hear what stays."
        },
        {
          id: "inq-wadi",
          title: "What is Wadi al-Hajar?",
          category: "The Dry River",
          group: "desert",
          answer: "The Dry Canyon Wash on your map, on the page “Grand Desert Map · North-West”. A wadi is a riverbed that only runs after rain, and al-Hajar means of the stones. The winter floods pack its gravel hard, so it is the one safe road through the red canyons."
        },
        {
          id: "inq-satchel",
          title: "What do you carry in your satchel?",
          category: "The Workshop",
          group: "workshop",
          answer: "Not much: dry figs, a water skin, a compass, a stub of pencil and my brass replica of the Astrolabe that never quite works. And a small pocket at the front, kept for whatever the road decides to give me."
        },
        {
          id: "inq-stacking-rule",
          title: "How do the stones of Cairn I work?",
          category: "Cairn I",
          group: "desert",
          answer: "Four stones, three foundations. Move one stone at a time, only the top one of a pile, and never set a big stone on a small one. Think about the smallest stone: it is always free to move, and every move you make should clear room for the next. Don't hurry. A stone put down in the wrong place can always be lifted again."
        },
        {
          id: "inq-seal-one",
          title: "What is the Seal of Cairn I?",
          category: "Cairn I",
          group: "desert",
          answer: "A flat disc of sandstone as big as my palm, with a sun above a wavy line: the sun and the river. It was waiting in a hollow under the stones. I do not know yet what it opens, but the Order never hides anything without a reason."
        },
        {
          id: "inq-river-hunch",
          title: "Why did you follow the river on a hunch?",
          category: "Cairn I",
          group: "desert",
          answer: "I wish I knew. My feet turned south before my mind agreed. When I found the first Cairn, I knew the shape of its stones. Some places are remembered by the hands and not by the head. I will think about that when I have time, and when the answer decides to come."
        },
        {
          id: "inq-monolith-shadows",
          title: "How do I read the shadows on the page “The Sun Monolith & Cairn II”?",
          category: "Cairn II",
          group: "desert",
          answer: "Think of my staff and the Monolith as two people standing side by side in the sun. Whatever the hour, the taller one casts the longer shadow, always in the same proportion. My staff is two paces tall and the Monolith twenty-four: twelve times taller, so at any noon its shadow is twelve times the shadow of my staff. Work out each noon on paper, find that distance among the rings of the dial, and read the letter carved there. I will not do the arithmetic for you; the stone would know."
        },
        {
          id: "inq-walking-sun",
          title: "How does a shadow move during the day?",
          category: "Cairn II",
          group: "desert",
          answer: "A shadow always runs away from the sun. At sunrise the sun is in the east, so shadows stretch long toward the west. As the sun climbs they shrink and swing north, and at true noon they are at their shortest, pointing straight at the north star. In the afternoon they grow again and lean toward the east, until at sunset they are endless. Read the inscription with that in mind: it tells you where the shadow must fall, not what time it is."
        },
        {
          id: "inq-cairn2-niche",
          title: "Who tried to force the niche of Cairn II?",
          category: "Cairn II",
          group: "desert",
          answer: "The iron marks are the raiders'. The BC Ashes carry pry bars on their wagons, and the ash in the cracks is the same grey ash as on their banners. They know the Astrolabe needs the seals, and they tried to take one by force. But the founders built every cairn so that only the patient can open it. Force finds nothing but stone."
        },
        {
          id: "inq-labyrinth-arches",
          title: "How do I find the true road on the page “The Sandstone Labyrinth & Cairn III”?",
          category: "Cairn III",
          group: "desert",
          answer: "Start at the Southern Mouth, never at the cairn: the tablet was written for someone walking in. Trace with a pencil and keep one hand on the wall, the way a blind man walks a corridor; every dead end you leave behind, shade it in, and the true road will stand out on its own. Only the arches that stand on that one road count, and only in the order you pass beneath them. The arches in the side fissures are there to fool the hurried. Eight letters, Silvia, read from the mouth to the cairn."
        },
        {
          id: "inq-torch-rounds",
          title: "How do the raiders' torches move?",
          category: "Cairn III",
          group: "desert",
          answer: "They walk rounds, Silvia, the same squares again and again, like sentries on a wall. Some go back and forth along one corridor; one walks a loop beside their camp. A torch only lights what is in front of it, so the safest place in the labyrinth is right behind one. Hold still in a side passage, let the light go past, then follow it. I have drawn their rounds on your board so you can count the beats between them."
        },
        {
          id: "inq-cairn3-plate",
          title: "What was under the copper plate of Cairn III?",
          category: "Cairn III",
          group: "desert",
          answer: "Two plates, one on top of the other. On top, the copper benchmark I set myself in 1998, pointing 112° to Outer Watchtower VI, without knowing whose stones I was stacking (the page “The Five Geodetic Cairns”). Beneath it, the founders' own copper plate, with eight letter slots and the old groove of 348° cut into the stone. When the eight letters of the true road were spoken it turned on its pin, and the founders' stone was waiting underneath with the Seal of Cairn III and two lines: [W] + [A] = 26 and [N] − [E] = 9."
        },
        {
          id: "inq-seven-echoes",
          title: "How do I turn the echoes on the page “Cairn IV: Sentry of the Canyon” into letters?",
          category: "Cairn IV",
          group: "desert",
          answer: "Take one echo at a time. The pillar tells you which cliff answered: Left pillar, left cliff; Right pillar, right cliff, never the other way. The beats tell you how far: each beat is 5 paces, so multiply the beats by five. Find that ring on the survey plan and read the letter carved on that cliff, at that ring. Seven echoes, seven letters, in the order of the log."
        },
        {
          id: "inq-count-echo",
          title: "How do I count an echo by ear?",
          category: "Cairn IV",
          group: "desert",
          answer: "Do not count the echo; count from the call. The moment a pillar calls, start at zero with the chronometer's ticks and stop when the same voice comes back, softer and further away. The Left pillar sings low and on your left, the Right pillar higher and on your right; a long call comes back long. If two echoes cross, the tape keeps them all: read it after the wind is quiet. I have numbered the beats on it for you."
        },
        {
          id: "inq-tuning-pebble",
          title: "What is the pebble from the Left pillar?",
          category: "Cairn IV",
          group: "desert",
          answer: "A river pebble, smooth as an egg, with a small eight-point star painted in gold on a ground of blue. It was wedged in the throat of the Left pillar, exactly where it turns the night wind into three short calls and two long ones: the code of Aurelia's disc. The bronze reeds are the founders' work. The pebble is not. Someone came here after them, and knew what they were doing."
        },
        {
          id: "inq-midsummer-ray",
          title: "How do I follow the ray on the page “Arch of the Solstice & The Solar Altar”?",
          category: "Cairn V",
          group: "desert",
          answer: "Put your finger under the arch, where the arrow is, and walk straight down. When you meet a bronze mirror, turn a quarter along its slant, the way a ball bounces off a wall at a corner: the slant tells you whether you go left or right. A fallen pillar ends a false path; go back and check your last turn. Every lettered sun-stone your finger crosses is a letter of the sigil, in that order, until the ray reaches the Solar Altar. Eight letters."
        },
        {
          id: "inq-autumn-dawn",
          title: "How do I aim the mirrors for a November dawn?",
          category: "Cairn V",
          group: "desert",
          answer: "Work backwards, Silvia. Start at the altar and ask: from which side can light come in? Follow that line back until it meets a mirror, and ask the same question there. When your backward path reaches the top of the courtyard, it tells you where the ray must enter the arch. The four rays of the dawn enter at four places, further west each time, and each needs a few mirrors turned. With a light, you can set the first one in the dark, before you call the dawn; then you only have to be quick for the others. I have learnt to breathe slowly: now each ray waits a little longer."
        },
        {
          id: "inq-light-code",
          title: "How do I answer the light on Tower II?",
          category: "Cairn V",
          group: "desert",
          answer: "Watch the whole pattern before you answer: short flashes are a blink, long ones a held breath. Then hold the mirror the same way: a quick touch for a short flash, a long press for a long one, in the same order, and send it. If you lose count, watch it again; the light is patient. I have written the last pattern in my log for you."
        },
        {
          id: "inq-light-on-tower",
          title: "Who answered from Tower II?",
          category: "Cairn V",
          group: "desert",
          answer: "I do not know, Silvia. I know what it knew: a code I made for Aurelia, three short and two long, that nobody else ever learnt from me. I know what it said: two lines in the old light-code of the Order, slow and careful, like someone who has done this many times. And I know that it went out all at once, and that there was smoke at dawn. Whoever it was, they are inside Tower II, and the raiders are at its door."
        },
        {
          id: "inq-stele-stanzas",
          title: "How do I read the stanzas on the page “The Polybius Stele”?",
          category: "Tower II",
          group: "desert",
          answer: "Each pair of numbers in a stanza points to one square of the grid at the top of the stele: the first number counts down the rows, the second across the columns. That is the plain reading, for stanzas I, III and V. In stanzas II, IV and VI the mirage swaps them: the first number is the column and the second the row. Write each letter in its box, and the six words make one proverb. The little numbers at the end of each line tell you how many letters to expect."
        },
        {
          id: "inq-stele-knocks",
          title: "How do I read the Servant's knocks?",
          category: "Tower II",
          group: "desert",
          answer: "Count the knocks in each group and write the numbers down in pairs: a short pause separates the two groups of a letter, a longer one separates the letters. Then look them up in the grid on the page “The Polybius Stele”, as you did with the stanzas. And remember which stanza you are in, counting his and yours together: in the even ones the mirage swaps the pair. When it is your turn to answer, knock the first group, press Pause, knock the second, and so on, letter by letter."
        },
        {
          id: "inq-burning-atrium",
          title: "How do I cross the burning atrium?",
          category: "Tower II",
          group: "desert",
          answer: "Do not race the fire across the mats: it spreads one flagstone a turn, and it will catch you. Bare stone never burns, and three turns after a flagstone catches it is ash, and ash cannot burn again. But the Servant cannot wait long: do not stop on the first bare stone, walk straight on. Only later, by the west columns, is there time to wait and let the fire pass in front of you; then walk on its ash toward the hatch. Glowing flagstones catch on the next turn. Now every flagstone also shows in how many turns it will catch."
        },
        {
          id: "inq-servant-well",
          title: "What happened in Tower II?",
          category: "Tower II",
          group: "desert",
          answer: "The raiders came at dusk and asked for the Oracle and her charts, the earth half of the Astrolabe. The Servant refused. They burned the library of the atrium to smoke out whoever was hiding, and he went down into the old well with the charts and shut the hatch over his head. He heard me speak the proverb at the stele and answered in its grid, and you answered him. The Oracle is safe, deeper in the rock than any fire can reach. About who answered my light, he said only this: 'She came from the edge of the sky with a disc in her arms and no name.'"
        },
        {
          id: "inq-oracle-mirrors",
          title: "How do the three mirrors on the page “The Oracle's Horizon” work?",
          category: "Tower II",
          group: "desert",
          answer: "Take one beacon at a time and fold it across each mirror in turn, as if the chart were paper. Mirror I is the upright line on column 4: a beacon three columns to its left lands three columns to its right, on the same row. Mirror II is the horizon of the Sanctuary: in column 6 it lies on Row D, everywhere else on Row F, and a beacon two rows above it lands two rows below it, in the same column. Mirror III, on column 10, works like Mirror I. After the third fold, write down the letter the beacon lands on. Eight beacons, eight letters, in order."
        },
        {
          id: "inq-oracle-disc",
          title: "How do I set the disc of 24 sightings?",
          category: "Tower II",
          group: "desert",
          answer: "Each ring has one small gold star engraved beside one of its letters: Aldebaran on the outer ring, Capella in the middle, Polaris on the inner one. Look at the sky I drew beside the disc, with north at the top, and turn each ring until its star points the same way as the real star. When all three point true, the jewel answers and each ring reads its letters in order from the north. Then comes the weighing. The Oracle sings a riddle that hides one word. Say the word, and she lays it on her balance. A word weighs what its letters weigh together: take the number of each letter from your own Cipher Ledger and add them. The balance never says whether you are over or under; it only settles for the true weight. Three words, three numbers: the first day, the last day and the month."
        },
        {
          id: "inq-oracle-vow",
          title: "Which words does she remember?",
          category: "Tower II",
          group: "desert",
          answer: "Some of the words she remembers belong to the long prophecy of the Order: 'You were never only the seeker.' Those are true, but they were not mine. Mine were the five you sent me from the cliffs, the night the storm began, the words that gave me back my name. Put those five in order, and I will say them to her."
        },
        {
          id: "inq-oracle-aurelia",
          title: "What happened to Aurelia?",
          category: "Tower II",
          group: "desert",
          answer: "She did not die in 1971. A deep dune at the foot of the cliff caught her fall, and days later the Servant found her in the dry wash with the brass disc in her arms and no memory of who she was. The Oracle before her had died in the same earthquake, and the Servant took her for a sign. She has worn the veil ever since: she painted the charts, tuned the pillars, answered my light. When I said the vow she remembered my voice, the fire and the terrace. The rest is still coming back, slowly, from below."
        },
        {
          id: "inq-unsent-letter",
          title: "Who wrote “The Unsent Letter”?",
          category: "Tower III",
          group: "stage",
          answer: "An Oracle of Tower II, centuries ago, to the Mirror Speaker of her time. Aurelia found it in the cedar chest of the Sanctuary, under the oldest charts. It is written the way a mirror sees, from right to left: hold the page up to a mirror and it reads plainly. It asks forgiveness, it tells how the two of them broke the mirror of Tower III into nine pieces so that no one could turn the Astrolabe alone, and it warns about the Ashes. The last line is a riddle about the gate."
        },
        {
          id: "inq-masks-lie",
          title: "How do I find the true masks on the page “The Gate of a Thousand Masks”?",
          category: "Tower III",
          group: "stage",
          answer: "Look at each mask on the page as if a line ran down the middle of its face, through the nose. A true mask is the same on both sides: what is on the left is on the right, at the same height. A mask that lies has something on one side only: a tear, a feather, a crack, a tassel, an eye of a different shape. Six are true and six lie. In the middle of the wall the same twelve masks hang in the same order, plain, each with a letter on its forehead. Trust only what is reflected true: read the letters of the six true masks, left to right, row by row."
        },
        {
          id: "inq-masks-halves",
          title: "How do I give a mask its other half?",
          category: "Tower III",
          group: "stage",
          answer: "Pretend the dotted line is the edge of a mirror. Every point of the gold half has a twin on the other side: as far from the line, at the same height. Start with the outline, from the top of the forehead down to the chin, then the eye, the eyebrow and whatever else that mask carries. You do not need a steady hand, only every line. If you rub out too much, start again: the mask does not mind waiting."
        },
        {
          id: "inq-ash-note",
          title: "Who left the note sealed with ash?",
          category: "Tower III",
          group: "stage",
          answer: "We do not know yet. The note was pinned on the last mask of the gate: 'Let her through.' The seal is a circle of ash with a line across it, a little like the sign of the Order, but not quite. Aurelia says the Ashes are older than the Order, and that they obey one leader, masked, whose name they only whisper. Whoever he is, he wanted you to pass. I do not know whether that should comfort me."
        },
        {
          id: "inq-camera-upside",
          title: "Why is the city upside down on the page “The Camera Obscura”?",
          category: "Tower III",
          group: "stage",
          answer: "A camera obscura is a dark room with a hole no bigger than a coin in one wall. Light from the street goes through the hole and paints the whole city on the opposite wall, but upside down, because light travels in straight lines and crosses at the hole. Aurelia drew the page “The Camera Obscura” the way that wall shows it, so that the sheet and the wall can be held side by side. The city on the sheet is how it stood yesterday. On the wall, today, four things are different."
        },
        {
          id: "inq-camera-house",
          title: "What did we find in the narrow house?",
          category: "Tower III",
          group: "stage",
          answer: "The narrow house by the market had a cold chimney on the page “The Camera Obscura” and a smoking one on the wall. The Ashes had lit a fire in its cellar so that someone would look, and they left Fragment II in the chimney, wrapped in a sooty cloth. The other three changes were only the city living its day: a new flag on the clock tower, a cart in the street and a shutter that someone had closed."
        },
        {
          id: "inq-gallery-pins",
          title: "Why does a whisper cross the gallery?",
          category: "Tower III",
          group: "stage",
          answer: "Because the gallery is an ellipse, the shape Kepler found in the paths of the planets. You draw one with two pins and a loop of string: keep the string tight with a pencil and go round. The two pins are its foci, and an ellipse has a secret: every sound that leaves one focus bounces off the wall and arrives at the other, all at the same moment. So a whisper at one pin is clear at the other, and lost everywhere else. The page “The Whispering Gallery” shows the string, but not where the pins stood."
        },
        {
          id: "inq-gallery-niche",
          title: "What was in the niche of the gallery?",
          category: "Tower III",
          group: "stage",
          answer: "The niche at the west pin opens to a tune of six bells, played from its last note to its first: the gallery is a mirror for sound, and a mirror gives everything back in reverse. The Ashes played it note for note, the right way round, and it stayed shut for them. Inside, on grey velvet, lay Fragment III, with an arch and the edge of a balcony in it, and inside its little door Aurelia had scratched three words: ‘Listen, and answer.’"
        },
{
          id: "inq-orchestra-mirror",
          title: "Why would a song be read backwards?",
          category: "Tower III",
          group: "stage",
          answer: "A pin drum is a song written in iron: each pin lifts a hammer as the drum turns past, from one rim to the other. Turn the reading round and you get the song in the mirror, the last note first. Composers loved the trick. Bach wrote a canon in which one voice plays the line forwards while another plays it from the end, and the two fit. The Order used it as a lock: the old song is on the drum for anyone to hear, and only the one who reads it from the opposite rim plays the door open. The page “The Automaton Orchestra” says which way to read; the rust rings keep the old song."
        },
        {
          id: "inq-orchestra-drawer",
          title: "What was in the drawer of the drum?",
          category: "Tower III",
          group: "stage",
          answer: "When the six bolts slid back, the drum turned once more by itself and a drawer opened in its left end. Fragment IV lay in it: a winged horse in bronze, rearing, and nothing in this tower looks like it. Beside it, a note in the same slanted hand as at the gate, sealed with a circle of ash cut by a line: “You were never only the seeker.” The key with a lute on its bow lay under the lutenist’s stool. Aurelia says the Order’s machines all wind from the same gear, so it goes up the stair with us."
        },
{
          id: "inq-fly-clinometer",
          title: "Why must the plumb-bob hang still?",
          category: "Tower III",
          group: "stage",
          answer: "A plumb-bob is the oldest tool of builders: a weight on a line always points to the centre of the Earth, so the line is the true vertical. Serlio and Sabbatini hung one from the beam of the fly tower over a bronze arc of degrees. When the beam tilts, the arc tilts with it and the line does not, so the mark under the line tells how far the beam leans. A swinging bob tells nothing; a still one tells the truth. The page “The Fly Tower” says which mark lets the safety brake go."
        },
        {
          id: "inq-fly-cradle",
          title: "What was under the iron curtain?",
          category: "Tower III",
          group: "stage",
          answer: "When the west cradle weighed exactly what the bronze plate said, the iron curtain rose into the tower by itself, the way stage scenery has always flown: a counterweight for every load. Under it, in a slot of the stone sill, lay Fragment V on grey velvet: a stair of white stone, and a lamp above it. On the oak of the cradle Aurelia found her own chalk from 1970: three strokes, three strokes, three strokes and a V. She had loaded it the same way, long before the Ashes came."
        },
{
          id: "inq-lantern-angle",
          title: "What is “the northern angle”?",
          category: "Tower III",
          group: "stage",
          answer: "On the page “The Kaleidoscope Lantern” Aurelia wrote that she turned the glass to the northern angle, and a beam of amber light showed her companions the way through the high archway. A lantern in a round gallery can throw its light at any of the eight arches. Only one of them faces north, and the old builders marked it the way sailors marked their wind-roses: a lily for the north, a cross for the east. The stair from the stage always comes up on the side away from the terrace."
        },
        {
          id: "inq-lantern-terrace",
          title: "What did we find on the northern terrace?",
          category: "Tower III",
          group: "stage",
          answer: "When the passage dial took its word, a little drawer in the base of the lantern slid open with Fragment VIII in it: a lamp-post with two globes, in falling snow. Then the door under the lily opened onto a terrace under the stars. Across the gorge a line of torches was climbing toward the ice and the peak of Tower I. Under a stone on the balustrade lay a folded note with the seal of a circle cut by a line: “The last door does not need me. Walk.” Aurelia read it twice and said nothing."
        },
{
          id: "inq-mstage-pieces",
          title: "In what order do the pieces go back?",
          category: "Tower III",
          group: "stage",
          answer: "In the order the rooms gave them to us, Silvia, and the mirror itself keeps count: Gap I at the top right, then round the glass like the hand of a clock, to Gap IX at the top left. Every piece holds a small picture, a part of what the whole glass shows: a moon, a window with a candle, an arch and a balcony, a winged horse, a stair, a fountain, a copper roof, a lamp-post in the snow. The gap that glows names the room. Think of what that room gave you."
        },
        {
          id: "inq-mstage-house",
          title: "What did the whole mirror show?",
          category: "Tower III",
          group: "stage",
          answer: "Not the stage. A great house in the snow, at night, with five arches high on its front and its middle door open and full of light. When Silvia had counted the arches, the glass spoke the name of the house, backwards first, as a mirror would, and then the right way round. And far behind the house, on a mountain road, a small light was climbing. I did not say anything about that light. I am not saying anything now."
        },
{
          id: "inq-shadow-lamps",
          title: "Why does the moon's shadow run so fast?",
          category: "Tower III",
          group: "stage",
          answer: "A shadow grows with the distance between the figure and the screen, measured against the lamp. Our tower stands close to the linen, so its shadow is only a little bigger than the tower. The moon stands back by the lamps, at two fifths of the way, so its shadow is two and a half times its size, and every step it takes is two and a half steps on the linen. The old shadow-masters of Venice used that to make a small moon swallow a whole castle. Put out all the lamps but one, or every figure throws as many shadows as there are flames."
        },
        {
          id: "inq-twin-disc",
          title: "What is the disc from the prompter's box?",
          category: "Tower III",
          group: "stage",
          answer: "In the autumn of 1970 I engraved a brass disc by hand for Aurelia: twenty-four stars, and a promise. The disc in the prompter's box is its twin, cast in bronze, with three small openings where the lamps of that little theatre burn, and “A. · Autumn 1970” scratched on its back. She made it herself, the same autumn, and never told me. It turned once when you said the word of the play. She has not put it down since."
        },
{
          id: "inq-mirrors-paces",
          title: "What is a Venetian pace?",
          category: "Tower III",
          group: "stage",
          answer: "Before metres, every city measured with its own body. In Venice a pace, the passo, was five feet: one full stride, from where a heel leaves the ground to where the same heel lands again. The Order laid out the Hall of Mirrors in those paces and wrote the count on the plan: twenty from the West gate to the inner chamber. A count is a lock with no key, Silvia. Walk more and you are lost; walk exactly that many and you are home."
        },
        {
          id: "inq-pope-e",
          title: "Who is Pope-E?",
          category: "Tower III",
          group: "stage",
          answer: "The chief of the BC Ashes. His raiders only whisper the name, and he signs with a circle of ash cut by a line. Aurelia knew a Pope-E in 1970: he burned the ropes of the Stage Tower, and she watched him from the wings. The one who wears the mask now writes to you, calls you the key, lights lamps ahead of us, and has never hurt anyone. Her Pope-E would be an old man. This one climbs like a boy. I do not know yet what that means, Silvia. I have a feeling you will find out before I do."
        },
        {
          id: "inq-mirrors-glass",
          title: "Who walked ahead of me in the glass?",
          category: "Tower III",
          group: "stage",
          answer: "A man in a dark cloak, seen from behind. He showed in one pane after another, always a little further east, and each time the candle reached him he was gone again; the last time into the bright door by the chamber, the one that is only glass. He never turned round. There was nobody in the corridor at all. At the threshold of the chamber he had left a golden feather, the twin of yours. I do not know who he is. I know he did us no harm."
        },
        {
          id: "inq-dome-twice",
          title: "Why does the beam turn twice as fast as the mirror?",
          category: "Tower I",
          group: "peaks",
          answer: "Because light leaves a mirror at the same angle at which it came. Turn the glass by one degree, and the light arrives one degree steeper and leaves one degree steeper: two degrees in all. Every surveyor of the Order learns it the first week, and forgets it the first night at the instrument. Aurelia says I used to tell her so at breakfast: a mirror gives back twice what you turn it. So turn it gently."
        },
        {
          id: "inq-dome-shelf",
          title: "What was in the chart shelf?",
          category: "Tower I",
          group: "peaks",
          answer: "One thing that matters: the chart case. Tin, with brass caps and a leather strap, scorched along one side. Aurelia carried it out of the fire in 1971, and it has stood behind the burning-glass ever since. The shelf was made to open to light and to nothing else, so that no hand in a hurry could ever open it. The Ashes tried iron, and the marks are on the door. You tried a star."
        },
        {
          id: "inq-chart-studs",
          title: "Why six studs, and why these six stars?",
          category: "Tower I",
          group: "peaks",
          answer: "Because the Astrolabe measures six stars by itself, Silvia, and no more: Polaris, Vega, Deneb, Altair, Arcturus, Aldebaran. The founders set one brass stud in the light table for each, so that any chart of the northern sky could be laid true in the dark. A chart with a pin-hole through each of the six sits on the studs like a coat on its pegs. The names on this one were burnt away, so we know each star as sailors do, by its neighbours."
        },
        {
          id: "inq-chart-night",
          title: "What night does the chart show?",
          category: "Tower I",
          group: "peaks",
          answer: "The evening of the twenty-third of September 1970. I gave Aurelia the disc that night, on the terrace, and she drew the sky before she slept, so that neither of us could say afterwards that it had been cloudy. She ground the ink herself. In the fire of 1971 she went back for the chart case and for nothing else."
        },
        {
          id: "inq-align-plumb",
          title: "Why must the plumb line be set first?",
          category: "Tower I",
          group: "peaks",
          answer: "Because a bearing is an angle on a level plate, Silvia, and a plate is only level when something tells it where down is. The founders hung a bob over the centre of the Astrolabe for that. While it swings, the inner ring rocks on its pivots and every number on the frame is a little wrong, and wrong differently each moment. Still the bob and this tower is set: one line of the three, the one that goes straight down. The other two can only be trusted after it."
        },
        {
          id: "inq-align-mask",
          title: "Why did he move the rings, and never touch us?",
          category: "Tower I",
          group: "peaks",
          answer: "I have asked myself that every hour since. He had the Astrolabe for a season and could have kept it, or thrown it into the gorge. He set it on my pedestal instead, lit a lamp so that we would find it, and waited. He moved one ring at a time, slowly, so that you could see his hand. That is not how a thief behaves, Silvia. That is how an examiner behaves. One of his notes said the fourth door yields to no one but the key. I think he wanted to see the key turn."
        },
        {
          id: "inq-door-name",
          title: "Why does the door open to a name?",
          category: "Tower I",
          group: "peaks",
          answer: "Because a word can be overheard, Silvia, a number can be stolen and a star can be found in any almanac. The founders wanted a door that only the next keeper could open, and they did not know yet who that would be. So they wrote it in the Order's numbers and left the rings blank. For fifty-five years I believed the name was lost. Aurelia says it was never lost. It was only waiting to be born."
        },
        {
          id: "inq-door-book",
          title: "What is the Book of Seekers?",
          category: "Tower I",
          group: "peaks",
          answer: "The founders' register, Silvia. One line for each keeper the Order ever had. There were only ever two: mine, and Aurelia's, in the autumn of 1970, in brown ink gone gold. The third line was ruled the same night and left empty, with a small ◐ at the start of it. Aurelia said a book should always end on a line that is waiting. It waited a long time."
        }
      ];
      window.FIELD_INQUIRIES = FIELD_INQUIRIES;

      if (typeof syncSilviaWaypointBaseline === 'function') syncSilviaWaypointBaseline();
      let wireCurrentStep = 0;
      let wireHistory = [];
      try {
        const savedStep = localStorage.getItem('order_field_wire_step');
        if (savedStep !== null) wireCurrentStep = parseInt(savedStep, 10);
        const savedHistory = localStorage.getItem('order_field_wire_choices');
        if (savedHistory) {
          const parsed = JSON.parse(savedHistory);
          if (Array.isArray(parsed)) wireHistory = parsed;
        }
      } catch (e) {}

      const isChasmDoneForWire = localStorage.getItem('order_whispering_chasm_completed') === 'true';
      const isLexiconDoneForWire = localStorage.getItem('order_desert_lexicon_completed') === 'true';
      const isClepsydraDoneForWire = localStorage.getItem('order_oasis_clepsydra_completed') === 'true';
      const isPlayaDoneForWire = localStorage.getItem('order_salt_playa_completed') === 'true';

      if (isClepsydraDoneForWire) {
        if (wireCurrentStep < 8) wireCurrentStep = 8;
      } else if (isLexiconDoneForWire) {
        if (wireCurrentStep < 6) wireCurrentStep = 6;
      } else if (isChasmDoneForWire && isPlayaDoneForWire) {
        if (wireCurrentStep > 4) wireCurrentStep = 4;   // the south shore, the walk to the ruins and the call at dusk are all step 4
      } else if (isChasmDoneForWire) {
        if (wireCurrentStep > 4) wireCurrentStep = 4;
      } else {
        if (wireCurrentStep > 4) wireCurrentStep = 4;
      }
      // ---- The script of the Field Wire from Station 14 on (docs/DESERT_ODYSSEY_BIBLE.md, "Estándar del chat del Field Wire") ----
      // The conversations of steps 10 to 44 are written in hub/js/wire-script-*.js, one file for each stretch of the expedition,
      // as window.WIRE_SCRIPT[step] = { hermesInitial, hermesFinal, choices: [{ text, silviaMsg, hermesReply, onPick }] }. Texts are
      // short beats (an array of strings; a string is cut into beats at its paragraphs and sentences). Any of them can be a function
      // (WireScript) => beats, so Hermes answers what Silvia chose before, the road she took at the gates and the seals she carries.
      // Each of her choices has its own reply and its own result; the ids and the number of choices of a step never change (the save
      // keeps the index she picked). The telemetry lines and the logic of each step stay here.
      window.WireScript = {
        choice: (step) => { const v = wireHistory[step]; return typeof v === 'number' ? v : null; },
        chose: (step, i) => wireHistory[step] === i,
        seals: () => countCairnSeals(),
        road: () => (window.GatesRoad && window.GatesRoad.tone && window.GatesRoad.tone()) || 'humble',
        flag: (k) => ((window.GatesRoad && window.GatesRoad.flags && window.GatesRoad.flags()) || {})[k],
        hours: () => (window.GatesRoad && window.GatesRoad.hoursWord ? window.GatesRoad.hoursWord() : 'Twelve'),
        dream: (k) => (window.StonesDream ? window.StonesDream.answer(k) : null),
        bridge: () => (window.BridgeSpyglass && window.BridgeSpyglass.done() ? window.BridgeSpyglass.choice() : null),
        hint: (id, n) => { if (window.EclipseHints && window.EclipseHints.grant) window.EclipseHints.grant(id, n); },
        // the option she picked in an event on a march (0/1), or null if it never reached her or went unanswered
        ask: (step, part, index) => { const v = wireAsks()[step + ':' + part + ':' + (index || 0)]; return typeof v === 'number' ? v : null; },
        event: (id) => { const st = marchEvState(); for (const k of Object.keys(st)) { const e = (st[k] || []).find((x) => x.id === id); if (e) return typeof e.pick === 'number' ? e.pick : null; } return null; }
      };
      (function applyWireScript() {
        const script = window.WIRE_SCRIPT || {};
        const put = (obj, key, v) => {
          if (typeof v === 'function') Object.defineProperty(obj, key, { configurable: true, enumerable: true, get: () => v(window.WireScript) });
          else Object.defineProperty(obj, key, { configurable: true, enumerable: true, writable: true, value: v });
        };
        Object.keys(script).forEach((k) => {
          const step = parseInt(k, 10), data = script[k], target = EXPEDITION_THREAD[step];
          if (!target || step < 10) return;
          ['hermesInitial', 'hermesFinal'].forEach((f) => { if (data[f] != null) put(target, f, data[f]); });
          if (data.choices && target.choices && data.choices.length === target.choices.length) {
            data.choices.forEach((c, i) => ['text', 'silviaMsg', 'hermesReply', 'onPick'].forEach((f) => { if (c[f] != null) put(target.choices[i], f, c[f]); }));
          }
        });
      })();
      // The rooms of Tower III from Station 23 on, as the wire walks them (start = the departure step; the way in is start + 1)
      const STAGE_WIRE_ROOMS = [
        { node: 43, station: 23, start: 45, flag: 'order_automaton_orchestra_completed', name: 'The Automaton Orchestra', prev: 'Fragment III Is Set · 3 of 9',
          awaits: 'Open Path III on the Quest Map and help Hermes pin the mirrored song on the cylinder. Keep the page “The Automaton Orchestra” close.' },
        { node: 44, station: 24, start: 49, flag: 'order_fly_tower_completed', name: 'The Fly Tower', prev: 'Fragment IV Is Set · 4 of 9',
          awaits: 'Open Path III on the Quest Map and balance the cradle before the iron curtain comes down. Keep the page “The Fly Tower” close.' },
        { node: 45, station: 25, start: 53, flag: 'order_shadow_theatre_completed', name: 'The Shadow Theatre', prev: 'Fragment V Is Set · 5 of 9',
          awaits: 'Open Path III on the Quest Map and set the scenes of the shadow stage. Keep the pages “The Shadow Theatre” and “The Disc and the Vow” close.' },
        { node: 46, station: 26, start: 57, flag: 'order_hall_of_mirrors_completed', name: 'The Hall of Mirrors', prev: 'Fragment VI Is Set · 6 of 9',
          awaits: 'Open Path III on the Quest Map and walk Hermes through the twenty paces of glass. Keep the page “The Hall of Mirrors” close.' },
        { node: 47, station: 27, start: 61, flag: 'order_kaleidoscope_lantern_completed', name: 'The Kaleidoscope Lantern', prev: 'Fragment VII Is Set · 7 of 9',
          awaits: 'Open Path III on the Quest Map and turn the lantern until the light spells the way. Keep the page “The Kaleidoscope Lantern” close.' },
        { node: 48, station: 28, start: 65, flag: 'order_mirror_stage_completed', name: 'The Stage of the Mirror Speaker', prev: 'Fragment VIII Is Set · 8 of 9',
          awaits: 'Open Path III on the Quest Map and set the nine fragments in the frame. Keep the page “The Stage of the Mirror Speaker” close.' }
      ];
      // The rooms of Tower I (the return), as the wire walks them: the same four steps a room; the door of each waits for its watch
      // (hub/js/peak-watch.js), and the first for the climb up the Chasm Pass (march leg 70)
      const PEAK_WIRE_ROOMS = [
        { node: 49, station: 29, start: 71, flag: 'order_cold_dome_completed', name: 'The Cold Dome', prev: '',
          awaits: 'Open the Peaks on the Quest Map and turn the dome with Hermes. Keep the page “The Cold Dome” close.' },
        { node: 50, station: 30, start: 75, flag: 'order_burnt_chart_completed', name: 'The Burnt Chart', prev: 'The Chart Case Is Found',
          awaits: 'Open the Peaks on the Quest Map and mend the chart on the light table. Keep the page “The Burnt Chart” close.' },
        { node: 51, station: 31, start: 79, flag: 'order_alignment_completed', name: 'The Alignment', prev: 'The Sky of the Vow Is Mended',
          awaits: 'Open the Peaks on the Quest Map and set the three rings of the Astrolabe. Keep the page “The Burnt Chart” open at the Alignment.' },
        { node: 52, station: 0, start: 83, flag: 'order_fourth_door_completed', name: 'The Fourth Door', prev: 'The Astrolabe Is Yours',
          awaits: 'Open the Peaks on the Quest Map, knock on the bronze and turn the six rings. Keep the page “The Fourth Door” close.',
          // the door can be open with the book still unsigned: Hermes's words inside the Vault (step 85) wait for her name
          ready: 'order_vault_signature', readyName: 'The Book of Seekers Awaits',
          readyAwaits: 'The Vault is open. Open the Peaks on the Quest Map and sign the last line of the Book of Seekers.' }
      ];
      const WIRE_LAST_STEP = 86;   // the last step of the expedition thread (the Vault of the Grand Eclipse, Tower I)
      if (wireCurrentStep > WIRE_LAST_STEP) wireCurrentStep = WIRE_LAST_STEP;
      while (wireHistory.length < wireCurrentStep) {
        wireHistory.push(0);
      }

      // Dawn segment progress (see DAWN_THREAD). A save that already cleared the Chasm counts as dawn done, with the Cairn I seal.
      let dawnStep = 0;
      let dawnHistory = [];
      try {
        const savedDawn = localStorage.getItem('order_dawn_step');
        if (savedDawn !== null) dawnStep = Math.max(0, Math.min(DAWN_DONE, parseInt(savedDawn, 10) || 0));
        const savedDawnChoices = localStorage.getItem('order_dawn_choices');
        if (savedDawnChoices) {
          const parsedDawn = JSON.parse(savedDawnChoices);
          if (Array.isArray(parsedDawn)) dawnHistory = parsedDawn;
        }
        const isBypassed = localStorage.getItem('order_cairn1_bypassed') === 'true';
        if (localStorage.getItem('order_cairn1_completed') === 'true' || isBypassed) dawnStep = DAWN_DONE;
        if (savedDawn === null && (isChasmDoneForWire || wireCurrentStep >= 5)) {
          dawnStep = DAWN_DONE;
          if (!isBypassed && localStorage.getItem('order_cairn1_completed') !== 'true') {
            localStorage.setItem('order_cairn1_completed', 'true');
            localStorage.setItem('order_seal_cairn_1', 'true');
          }
        }
        localStorage.setItem('order_dawn_step', String(dawnStep));
        if (dawnStep >= 2 && !isBypassed) localStorage.setItem('order_cairn1_found', 'true');
      } catch (e) {}

      // Persistent Read Inquiries Tracking
      let readInquiriesSet = new Set();
      try {
        const savedInq = localStorage.getItem('order_field_inquiries_read');
        if (savedInq) {
          const arr = JSON.parse(savedInq);
          if (Array.isArray(arr)) readInquiriesSet = new Set(arr);
        }
      } catch (e) {}

      let currentInquiryFilter = 'all';
      let currentInquirySearch = '';

      // Questions whose answers reveal puzzle results unlock when the matching station is complete; the "…Hint"
      // keys are set by the hint ladder (hub/js/hint-ladder.js) at its second note: 6 misses or 20 minutes stuck
      const INQUIRY_UNLOCKS = {
        chasm: { key: 'order_whispering_chasm_completed', label: 'Station 10' },
        playa: { key: 'order_salt_playa_completed', label: 'Station 11' },
        lexicon: { key: 'order_desert_lexicon_completed', label: 'Station 12' },
        clepsydra: { key: 'order_oasis_clepsydra_completed', label: 'Station 13' },
        cairn1found: { key: 'order_cairn1_found', label: 'finding Cairn I' },
        cairn1: { key: 'order_cairn1_completed', label: 'the Cairn I seal' },
        monolithHint: { key: 'order_monolith_hint', label: 'the second hint at the sigil of Cairn II' },
        monolithAwake: { key: 'order_sun_monolith_awake', label: 'waking the Sun Monolith' },
        monolith: { key: 'order_sun_monolith_completed', label: 'Station 14' },
        labyrinthHint: { key: 'order_labyrinth_hint', label: 'the second hint at the sigil of Cairn III' },
        labyrinthTorches: { key: 'order_labyrinth_torch_hint', label: 'the second hint at the torches of the labyrinth' },
        labyrinth: { key: 'order_sandstone_labyrinth_completed', label: 'Station 15' },
        cairn4Hint: { key: 'order_cairn4_hint', label: 'the second hint at the sigil of Cairn IV' },
        cairn4Count: { key: 'order_cairn4_count_hint', label: 'the second hint at the song of Cairn IV' },
        cairn4: { key: 'order_cairn_iv_completed', label: 'Station 16' },
        cairn5Hint: { key: 'order_cairn5_hint', label: 'the second hint at the sigil of Cairn V' },
        cairn5Dawn: { key: 'order_cairn5_dawn_hint', label: 'the second hint at the autumn dawn' },
        cairn5Signal: { key: 'order_cairn5_signal_hint', label: 'the second hint at the night signal' },
        cairn5: { key: 'order_arch_solstice_completed', label: 'Station 17' },
        steleHint: { key: 'order_stele_hint', label: 'the second hint at the proverb of the stele' },
        steleKnocks: { key: 'order_stele_knock_hint', label: 'the second hint at the knocks of the Servant' },
        steleFire: { key: 'order_stele_fire_hint', label: 'the second hint at the burning atrium' },
        stele: { key: 'order_polybius_stele_completed', label: 'Station 18' },
        oracleHint: { key: 'order_oracle_hint', label: 'the second hint at the sigil of the Oracle' },
        oracleDisc: { key: 'order_oracle_disc_hint', label: 'the second hint at the disc' },
        oracleVow: { key: 'order_oracle_vow_hint', label: 'the second hint at the vow' },
        oracle: { key: 'order_oracle_horizon_completed', label: 'Station 19' },
        masksHint: { key: 'order_masks_hint', label: 'the second hint at the word of the gate' },
        masksDraw: { key: 'order_masks_draw_hint', label: 'the second hint at the missing halves' },
        masks: { key: 'order_masks_gate_completed', label: 'Station 20' },
        camera: { key: 'order_camera_obscura_completed', label: 'Station 21' },
        gallery: { key: 'order_whispering_gallery_completed', label: 'Station 22' },
        orchestra: { key: 'order_automaton_orchestra_completed', label: 'Station 23' },
        flytower: { key: 'order_fly_tower_completed', label: 'Station 24' },
        mirrors: { key: 'order_hall_of_mirrors_completed', label: 'Station 26' },
        lantern: { key: 'order_kaleidoscope_lantern_completed', label: 'Station 27' },
        mirrorstage: { key: 'order_mirror_stage_completed', label: 'Station 28' },
        shadow: { key: 'order_shadow_theatre_completed', label: 'Station 25' },
        dome: { key: 'order_cold_dome_completed', label: 'Station 29' },
        chart: { key: 'order_burnt_chart_completed', label: 'Station 30' },
        align: { key: 'order_alignment_completed', label: 'Station 31' },
        door: { key: 'order_fourth_door_completed', label: 'the Fourth Door' }
      };
      const INQUIRY_REQUIREMENTS = {
        'inq-desert-oracle': 'lexicon',
        'inq-chasm': 'cairn1',
        'inq-salt-playa': 'chasm',
        'inq-bc-ashes': 'lexicon',
        'inq-oasis-steles': 'lexicon',
        'inq-al-qibla': 'lexicon',
        'inq-phoenix-sigil': 'lexicon',
        'inq-four-wells': 'lexicon',
        'inq-shadow-hours': 'clepsydra',
        'inq-falcon-weir': 'clepsydra',
        'inq-cairns': 'cairn1',
        'inq-stacking-rule': 'cairn1found',
        'inq-seal-one': 'cairn1',
        'inq-river-hunch': 'cairn1',
        'inq-monolith-shadows': 'monolithHint',
        'inq-walking-sun': 'monolithAwake',
        'inq-cairn2-niche': 'monolith',
        'inq-labyrinth-arches': 'labyrinthHint',
        'inq-torch-rounds': 'labyrinthTorches',
        'inq-cairn3-plate': 'labyrinth',
        'inq-seven-echoes': 'cairn4Hint',
        'inq-count-echo': 'cairn4Count',
        'inq-tuning-pebble': 'cairn4',
        'inq-midsummer-ray': 'cairn5Hint',
        'inq-autumn-dawn': 'cairn5Dawn',
        'inq-light-code': 'cairn5Signal',
        'inq-light-on-tower': 'cairn5',
        'inq-stele-stanzas': 'steleHint',
        'inq-stele-knocks': 'steleKnocks',
        'inq-burning-atrium': 'steleFire',
        'inq-servant-well': 'stele',
        'inq-oracle-mirrors': 'oracleHint',
        'inq-oracle-disc': 'oracleDisc',
        'inq-oracle-vow': 'oracleVow',
        'inq-oracle-aurelia': 'oracle',
        'inq-unsent-letter': 'oracle',
        'inq-masks-lie': 'masksHint',
        'inq-masks-halves': 'masksDraw',
        'inq-ash-note': 'masks',
        'inq-camera-upside': 'masks',
        'inq-camera-house': 'camera',
        'inq-gallery-pins': 'camera',
        'inq-gallery-niche': 'gallery',
        'inq-orchestra-mirror': 'gallery',
        'inq-orchestra-drawer': 'orchestra',
        'inq-fly-clinometer': 'orchestra',
        'inq-fly-cradle': 'flytower',
        'inq-lantern-angle': 'mirrors',
        'inq-lantern-terrace': 'lantern',
        'inq-mstage-pieces': 'lantern',
        'inq-mstage-house': 'mirrorstage',
        'inq-shadow-lamps': 'flytower',
        'inq-twin-disc': 'shadow',
        'inq-mirrors-paces': 'shadow',
        'inq-mirrors-glass': 'mirrors',
        'inq-pope-e': 'flytower',
        'inq-dome-twice': 'mirrorstage',
        'inq-dome-shelf': 'dome',
        'inq-chart-studs': 'dome',
        'inq-chart-night': 'chart',
        'inq-align-plumb': 'chart',
        'inq-align-mask': 'align',
        'inq-door-name': 'align',
        'inq-door-book': 'door'
      };
      FIELD_INQUIRIES.forEach((inq) => { if (INQUIRY_REQUIREMENTS[inq.id]) inq.requires = INQUIRY_REQUIREMENTS[inq.id]; });
      const INQUIRY_GROUPS = [
        { id: 'all', label: 'All Questions' },
        { id: 'desert', label: 'The Desert' },
        { id: 'stage', label: 'The Stage' },
        { id: 'peaks', label: 'The Peaks' },
        { id: 'constellation', label: 'The Constellation' },
        { id: 'astrolabe', label: 'The Astrolabe' },
        { id: 'workshop', label: 'The Workshop' }
      ];
      // «Previously on…» (hub/js/previously.js) leads the list; Hermes's notes from the hint ladder
      // (hub/js/hint-ladder.js) join it once the first is unlocked
      function allInquiries() {
        return (window.EclipsePreviously ? [window.EclipsePreviously.inquiry()] : [])
          .concat(FIELD_INQUIRIES, window.EclipseHints ? window.EclipseHints.inquiries() : []);
      }
      function isInquiryUnlocked(inq) {
        if (typeof inq.unlocked === 'function') return inq.unlocked();
        if (!inq.requires) return true;
        const rule = INQUIRY_UNLOCKS[inq.requires];
        if (!rule) return true;
        return localStorage.getItem(rule.key) === 'true';
      }

      // Physical Journal Callout Highlight Helper: Natural Illuminated Citation + Cipher Equations
      function formatJournalCallouts(text) {
        if (!text) return '';
        const linked = text.replace(/\bSheet\s+([0-9]+[A-Za-z]?)\b/gi, (match, sheet) => {
          const key = sheet.toUpperCase();
          return `<span class="journal-ref-pill" role="button" tabindex="0" data-sheet="${key}" aria-haspopup="dialog" title="Open details for Sheet ${key}"><span class="pill-icon">📖</span> Sheet ${key}</span>`;
        }).replace(/“([^”<]+)”/g, (match, title) => {
          // A page named by its printed title, “The Whispering Chasm”, opens the same card
          const key = Object.keys(JOURNAL_SHEETS).find((k) => JOURNAL_SHEETS[k].title === title);
          return key ? `<span class="journal-ref-pill" role="button" tabindex="0" data-sheet="${key}" aria-haspopup="dialog" title="Open details for the page ${title}"><span class="pill-icon">📖</span> ${title}</span>` : match;
        });
        return linked.replace(/(<[^>]+>)|(\[[A-Z]\]\s*[+\-−×]\s*(?:\[[A-Z]\]|\d+)\s*=\s*(?:\[[A-Z]\]|\d+)|(?<!\[)\b[A-Z]\s*[+\-−×]\s*(?:[A-Z]|\d+)\s*=\s*(?:[A-Z]|\d+)\b)/g, (m, tag, eq) => {
          if (tag) return tag;
          const clean = eq.replace(/"/g, '&quot;');
          return `<span class="ledger-eq-pill" role="button" tabindex="0" data-eq="${clean}" aria-haspopup="dialog" title="Inspect equation in The Cipher Ledger">${eq}</span>`;
        });
      }

      // Journal sheet cards: what each sheet is for, with a preview and a shortcut to its station
      const JOURNAL_SHEETS = {
        '4': { title: 'The Planisphere', note: 'The circle of star words. Find the sixteen celestial guides hidden in it.', thumb: './assets/thumbnails/planisphere_preview.webp', path: 'constellation', node: 6, nodeLabel: 'Station 06 · The Celestial Matrix' },
        '5': { title: 'The Zodiacal Engine', note: 'The crossword whose words open the console of the underground outpost.', thumb: './assets/thumbnails/zodiac_journal_preview.webp', path: 'constellation', node: 7, nodeLabel: 'Station 07 · The Zodiacal Engine' },
        '6': { title: 'Midnight Calibration & Transit', note: 'Calibrate the star heights, then trace the six chords of distant light.', thumb: './assets/thumbnails/midnight_calibration_preview.webp', path: 'constellation', node: 8, nodeLabel: 'Station 08 · Midnight Calibration' },
        '6A': { title: 'The Midnight Calibration', note: 'Calibrate the heights of the guide stars against the astrolabe rig at true midnight.', thumb: './assets/thumbnails/midnight_calibration_preview.webp', path: 'constellation', node: 8, nodeLabel: 'Station 08 · Midnight Calibration' },
        '6B': { title: 'The Midnight Transit', note: 'Trace the six chords of distant light across the shifted skies.', thumb: './assets/thumbnails/midnight_calibration_preview.webp', path: 'constellation', node: 8, nodeLabel: 'Station 08 · Midnight Calibration' },
        '7': { title: 'The Celestial Cipher', note: 'The coordinate dial that hides the old vow of the Order.', path: 'constellation', node: 9, nodeLabel: 'Station 09 · The Celestial Cipher' },
        '7A': { title: 'The Celestial Cipher', note: 'The coordinate dial that hides the old vow of the Order.', path: 'constellation', node: 9, nodeLabel: 'Station 09 · The Celestial Cipher' },
        '7B': { title: 'Field Log: The Desert Frontier', note: "Hermes's survey notes from 1998: the Three Cairns along the canyon wash, the copper benchmark plate beneath Cairn III, and the 112° E bearing to Outer Watchtower VI." },
        '8A': { title: 'The Desert', note: 'Sun, silence and buried stone. The Three Laws of the Waste: the Meridian Shadow, the Dry Wash and the Benchmark Plate.', page: './assets/journal_pages/page_08a_the_desert.webp' },
        '8B': { title: 'Grand Desert Map · North-West', note: 'The first quarter of the Grand Desert Map.', thumb: './assets/maps/desert_quadrant_1_nw.webp', path: 'desert', mapOnly: true, nodeLabel: 'Open the Grand Desert Map' },
        '9A': { title: 'Grand Desert Map · North-East', note: 'The second quarter of the Grand Desert Map.', thumb: './assets/maps/desert_quadrant_2_ne.webp', path: 'desert', mapOnly: true, nodeLabel: 'Open the Grand Desert Map' },
        '9B': { title: 'The Whispering Chasm', note: 'The 25×25 canyon labyrinth and the Law of the Canyon Walkers.', page: './assets/journal_pages/page_09b_whispering_chasm.webp', thumb: './assets/thumbnails/whispering_chasm_preview.webp', path: 'desert', node: 10, nodeLabel: 'Station 10 · The Whispering Chasm' },
        '10A': { title: 'The Salt Playa (Dry Basin)', note: 'A 7×7 field of salt slabs. Read the facets and the letters along a safe path.', page: './assets/journal_pages/page_10a_salt_playa.webp', thumb: './assets/thumbnails/salt_playa_preview.webp', path: 'desert', node: 21, nodeLabel: 'Station 11 · The Salt Playa' },
        '10B': { title: 'Study on the Dry Salt Playa', note: 'The Architect\'s study of the salt: the signs of brine, ridges and sinkholes that form unseen, Fig. I of the crust, and the warning to walk with measured footsteps.', page: './assets/journal_pages/page_10b_salt_playa_study.webp', thumb: './assets/thumbnails/salt_playa_preview.webp', path: 'desert', node: 21, nodeLabel: 'Station 11 · The Salt Playa' },
        '11A': { title: 'The Desert Lexicon & Al-Qibla', note: 'The nomad crossword and the sun compass.', page: './assets/journal_pages/page_11a_desert_lexicon.webp', thumb: './assets/thumbnails/desert_lexicon_preview.webp', path: 'desert', node: 11, nodeLabel: 'Station 12 · The Desert Lexicon' },
        '11B': { title: 'Grand Desert Map · South-West', note: 'The third quarter of the Grand Desert Map.', thumb: './assets/maps/desert_quadrant_3_sw.webp', path: 'desert', mapOnly: true, nodeLabel: 'Open the Grand Desert Map' },
        '12A': { title: 'Grand Desert Map · South-East', note: 'The fourth quarter of the Grand Desert Map.', thumb: './assets/maps/desert_quadrant_4_se.webp', path: 'desert', mapOnly: true, nodeLabel: 'Open the Grand Desert Map' },
        '12B': { title: 'The Oasis Clepsydra', note: 'The logic grid of the four seekers at the Four Wells.', page: './assets/journal_pages/page_12b_oasis_clepsydra.webp', thumb: './assets/thumbnails/oasis_clepsydra_preview.webp', path: 'desert', node: 12, nodeLabel: 'Station 13 · The Oasis Clepsydra' },
        '13A': { title: 'At the Gates of Tower II', note: 'The Sandstone Sanctuary, its Servant, and the demand of the five seals. The great circuit begins north-north-east.', thumb: './assets/thumbnails/tower2_gates_preview.webp', page: './assets/journal_pages/page_13a_gates_tower_ii.webp' },
        '13B': { title: 'The Sun Monolith & Cairn II', note: 'Seven noons, seven shadows, seven rings of the dial: the sigil of Cairn II.', thumb: './assets/thumbnails/sun_monolith_preview.webp', page: './assets/journal_pages/page_13b_sun_monolith.webp', path: 'desert', node: 23, nodeLabel: 'Station 14 · The Sun Monolith' },
        '14A': { title: 'The Five Geodetic Cairns', note: 'The markers of the Order, the words of the Servant, and the survey of Cairn III: 112° to Watchtower VI, 348° to the Sun Monolith.', page: './assets/journal_pages/page_14a_five_cairns.webp', scene: 'dream', sceneLabel: 'Dream the autumn of 1998 again' },
        '16A': { title: 'The Eastern Buttress & Lower Wash', note: 'The right half of the Natural Bridge zoom: the eastern pier, the switchbacks and the boulders of the 1971 quake.', page: './assets/journal_pages/page_16a_eastern_buttress.webp', scene: 'bridge', sceneLabel: 'Take the spyglass again' },
        '16B': { title: 'Arch of the Solstice & The Solar Altar', note: 'The midsummer ray, the Courtyard of Rays and its eight sun-stones: the sigil of Cairn V.', thumb: './assets/thumbnails/solstice_arch_preview.webp', page: './assets/journal_pages/page_16b_solstice_arch.webp', path: 'desert', node: 26, nodeLabel: 'Station 17 · The Arch of the Solstice' },
        '15A': { title: 'Cairn IV: Sentry of the Canyon', note: 'Two singing pillars, three laws of the echo and the survey log of seven echoes: the sigil of the Sentry.', thumb: './assets/thumbnails/cairn_iv_preview.webp', page: './assets/journal_pages/page_15a_cairn_iv.webp', path: 'desert', node: 25, nodeLabel: 'Station 16 · Cairn IV' },
        '15B': { title: 'The Natural Bridge of the Sentinel Mesa', note: 'The stone span, the old cart track and the switchbacks too tight for a loaded wagon (continues on the page “The Eastern Buttress & Lower Wash”).', page: './assets/journal_pages/page_15b_natural_bridge.webp', scene: 'bridge', sceneLabel: 'Take the spyglass again' },
        '14B': { title: 'The Sandstone Labyrinth & Cairn III', note: 'One true road from the Southern Mouth to the cairn, and eight arches upon it: the sigil of Cairn III.', thumb: './assets/thumbnails/sandstone_labyrinth_preview.webp', page: './assets/journal_pages/page_14b_sandstone_labyrinth.webp', path: 'desert', node: 24, nodeLabel: 'Station 15 · The Sandstone Labyrinth' },
        '18A': { title: "The Oracle's Horizon", note: 'Eight beacons sent east across the three mirrors of the horizon: the sigil of the Oracle, and the first truth.', page: './assets/journal_pages/page_18a_oracle_horizon.webp', thumb: './assets/thumbnails/oracle_horizon_preview.webp', path: 'desert', node: 14, nodeLabel: "Station 19 · The Oracle's Horizon" },
        '18B': { title: 'From the Desert to the Stage', note: 'Curtains, columns and the floor of a stage: the passage to the third tower.', page: './assets/journal_pages/page_18b_desert_to_stage.webp' },
        '17A': { title: 'The Polybius Stele', note: "The Servant's trial: the founders' 5 × 5 grid, keyed with PHOENIX, and six stanzas carved in the atrium of Tower II.", page: './assets/journal_pages/page_17a_polybius_stele.webp', thumb: './assets/thumbnails/polybius_stele_preview.webp', path: 'desert', node: 13, nodeLabel: 'Station 18 · The Polybius Stele' },
        '17B': { title: 'The Desert Oracle', note: 'An audience with the Oracle of Tower II, and the Servant Hermes once watched from a ridge in 1998.', page: './assets/journal_pages/page_17b_desert_oracle.webp' },
        '19A': { title: 'The Unsent Letter', note: 'A letter written backwards and never sent. Read it in a mirror.' },
        '19B': { title: 'The Gate of a Thousand Masks', note: 'A thousand faces guard the theatre of the Order, and six of them lie.', path: 'stage', node: 40, nodeLabel: 'Station 20 · The Gate of a Thousand Masks' },
        '20A': { title: 'The Camera Obscura', note: 'A dark room where the whole city appears upside down on the wall.', path: 'stage', node: 41, nodeLabel: 'Station 21 · The Camera Obscura' },
        '20B': { title: 'The Whispering Gallery', note: 'A gallery where a whisper at one end is heard at the other.', path: 'stage', node: 42, nodeLabel: 'Station 22 · The Whispering Gallery' },
        '21A': { title: 'The Alpine Memories', note: 'A leaf of Aurelia’s notebook from Tower I, 1970: the dome that turned, and an edelweiss pressed on the twenty-third day of September.' },
        '21B': { title: 'The Automaton Orchestra', note: 'A brass orchestra that plays only what its cylinder remembers.', path: 'stage', node: 43, nodeLabel: 'Station 23 · The Automaton Orchestra' },
        '22A': { title: 'The Fly Tower', note: 'High above the stage, ropes, pulleys and counterweights hold the scenery.', path: 'stage', node: 44, nodeLabel: 'Station 24 · The Fly Tower' },
        '25A': { title: 'The Kaleidoscope Lantern', note: 'The great lantern of the theatre, its glass waiting to be set.', path: 'stage', node: 47, nodeLabel: 'Station 27 · The Kaleidoscope Lantern' },
        '26A': { title: 'The Stage of the Mirror Speaker', note: 'The last room: the stage where the mirror of Tower III hangs.', path: 'stage', node: 48, nodeLabel: 'Station 28 · The Stage of the Mirror Speaker' },
        '23A': { title: 'The Shadow Theatre', note: 'A silk screen, a row of lamps, and figures that live only as shadows.', path: 'stage', node: 45, nodeLabel: 'Station 25 · The Shadow Theatre' },
        '24A': { title: 'The Hall of Mirrors', note: 'A maze where you see everyone, and nobody is where you see them.', path: 'stage', node: 46, nodeLabel: 'Station 26 · The Hall of Mirrors' }
      };
      let sheetPopover = null;
      let sheetPopoverAnchor = null;

      function closeSheetPopover() {
        if (sheetPopover) sheetPopover.remove();
        sheetPopover = null;
        sheetPopoverAnchor = null;
      }

      let pageViewer = null;
      function closePageViewer() {
        if (!pageViewer) return;
        const back = pageViewer.__back;
        pageViewer.remove(); pageViewer = null;
        if (back && back.focus) try { back.focus(); } catch (e) {}
      }
      function openPageViewer(info, from) {
        closeSheetPopover(); closePageViewer();
        if (sfx && typeof sfx.playPaperRustle === 'function') { try { sfx.playPaperRustle(); } catch (e) {} }
        const v = document.createElement('div');
        v.className = 'journal-page-viewer';
        v.setAttribute('role', 'dialog');
        v.setAttribute('aria-modal', 'true');
        v.setAttribute('aria-label', 'Your journal: the page ' + info.title);
        v.innerHTML = `
          <div class="jpv-bar"><span>📖 Your journal · “${info.title}”</span><button type="button" class="jpv-close" aria-label="Close the page">✕ Close</button></div>
          <div class="jpv-scroll"><img class="jpv-page" src="${info.page}" alt="The printed page ${info.title}"></div>
          <div class="jpv-tip">Scroll to read the whole page. The paper in your hands is the real one.</div>`;
        v.__back = from || null;
        document.body.appendChild(v);
        v.addEventListener('click', (e) => { if (e.target === v || e.target.closest('.jpv-close')) closePageViewer(); });
        pageViewer = v;
        const c = v.querySelector('.jpv-close'); if (c) c.focus();
      }
      // Escape closes the page first and never reaches the game underneath (window capture runs before every document listener)
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && pageViewer) { e.preventDefault(); e.stopImmediatePropagation(); closePageViewer(); }
      }, true);
      window.openJournalPage = (key, from) => { const info = JOURNAL_SHEETS[key]; if (info && info.page) openPageViewer(info, from); };

      function positionSheetPopover(el, anchor) {
        if (!el || !anchor || !anchor.getBoundingClientRect) return;
        const r = anchor.getBoundingClientRect();
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
        let top = r.bottom + 10;
        if (top + h > window.innerHeight - 12) top = Math.max(12, r.top - h - 10);
        el.style.left = left + 'px';
        el.style.top = top + 'px';
      }
      function escapeWireHtml(str) {
        return String(str == null ? '' : str)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }

      function openSheetPopover(pill) {
        closeSheetPopover();
        const key = pill.getAttribute('data-sheet') || '';
        const info = JOURNAL_SHEETS[key] || JOURNAL_SHEETS[key.replace(/[A-Z]$/, '')] || null;
        // inside a game the pill opens the printed page straight away
        if (info && info.page && pill.getAttribute('data-open') === 'page') { openPageViewer(info, pill); return; }
        if (sfx && typeof sfx.playPaperRustle === 'function') { try { sfx.playPaperRustle(); } catch (e) {} }
        // a page that became a scene (the dream of 1998, the spyglass on the bridge) can be lived again once it has been
        const sceneOpen = !info || !info.scene ? null
          : info.scene === 'dream' ? (window.StonesDream && window.StonesDream.done() ? window.openStonesDreamModal : null)
          : info.scene === 'bridge' ? (window.BridgeSpyglass && window.BridgeSpyglass.done() ? window.openBridgeSpyglassModal : null) : null;
        const el = document.createElement('div');
        el.className = 'journal-sheet-popover';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', info ? info.title : 'Your physical journal');
        el.innerHTML = `
          <button type="button" class="jsp-close" aria-label="Close">✕</button>
          <div class="jsp-kicker">📖 Your physical journal</div>
          <div class="jsp-title">${info ? info.title : 'Your physical journal'}</div>
          ${info && info.thumb ? `<img class="jsp-thumb" src="${info.thumb}" alt="Preview of the page ${info.title}" loading="lazy">` : ''}
          <div class="jsp-note">${info ? info.note : 'Open your physical journal.'}</div>
          ${info && info.page ? `<button type="button" class="jsp-go jsp-page">📖 See the printed page</button>` : ''}
          ${sceneOpen ? `<button type="button" class="jsp-go jsp-page jsp-scene">✦ ${info.sceneLabel} ➔</button>` : ''}
          ${info && info.nodeLabel ? `<button type="button" class="jsp-go">🗺️ ${info.nodeLabel} ➔</button>` : ''}
        `;
        document.body.appendChild(el);
        positionSheetPopover(el, pill);

        el.querySelector('.jsp-close').addEventListener('click', closeSheetPopover);
        const pg = el.querySelector('.jsp-page:not(.jsp-scene)');
        if (pg) pg.addEventListener('click', () => openPageViewer(info, pill));
        const sc = el.querySelector('.jsp-scene');
        if (sc) sc.addEventListener('click', () => { closeSheetPopover(); sceneOpen(null, { replay: true }); });
        const go = el.querySelector('.jsp-go:not(.jsp-page)');
        if (go && info) {
          go.addEventListener('click', () => {
            closeSheetPopover();
            if (typeof window.switchMapPath === 'function') window.switchMapPath(info.path, false);
            if (!info.mapOnly && typeof window.selectMapNode === 'function') {
              window.selectMapNode(info.node, true);
            } else if (typeof window.activateHubView === 'function') {
              window.activateHubView('view-trail');
            }
          });
        }
        sheetPopover = el;
        sheetPopoverAnchor = pill;
      }

      function openLedgerEqPopover(pill) {
        closeSheetPopover();
        const eq = pill.getAttribute('data-eq') || pill.textContent.trim();
        const vars = [];
        const reVar = /\[([A-Z])\]|\b([A-Z])\b/g;
        let m;
        while ((m = reVar.exec(eq)) !== null) {
          const ch = m[1] || m[2];
          if (ch && !vars.includes(ch)) vars.push(ch);
        }
        const ledger = window.EclipseLedger;
        let solvedCount = 0;
        const varsHtml = vars.map((ch) => {
          const rawVal = (ledger && typeof ledger.value === 'function') ? ledger.value(ch) : undefined;
          const isSet = (rawVal !== undefined && rawVal !== null && rawVal !== '');
          if (isSet) solvedCount += 1;
          return `<span class="leq-var-pill${isSet ? ' is-set' : ''}">${ch} = ${isSet ? escapeWireHtml(rawVal) : '?'}</span>`;
        }).join('');
        const noteText = vars.length === 0
          ? 'Open The Cipher Ledger to record and balance this clue.'
          : (solvedCount === vars.length
            ? 'All letters in this equation have entries in your Cipher Ledger.'
            : `${solvedCount} of ${vars.length} letters currently entered in your Cipher Ledger.`);
        const el = document.createElement('div');
        el.className = 'journal-sheet-popover ledger-eq-popover';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', 'Cipher Ledger equation ' + eq);
        el.innerHTML = `
          <button type="button" class="jsp-close" aria-label="Close">✕</button>
          <div class="jsp-kicker">🔐 Cipher Ledger · Equation</div>
          <div class="jsp-title" style="font-family:'JetBrains Mono',monospace;">${escapeWireHtml(eq)}</div>
          ${varsHtml ? `<div class="leq-vars">${varsHtml}</div>` : ''}
          <div class="jsp-note">${noteText}</div>
          <button type="button" class="jsp-go jsp-ledger">🔑 Open in Cipher Ledger ➔</button>
        `;
        document.body.appendChild(el);
        positionSheetPopover(el, pill);
        el.querySelector('.jsp-close').addEventListener('click', closeSheetPopover);
        const goLedger = el.querySelector('.jsp-ledger');
        if (goLedger) {
          goLedger.addEventListener('click', () => {
            closeSheetPopover();
            activateHubView('view-cipher');
          });
        }
        sheetPopover = el;
        sheetPopoverAnchor = pill;
      }

      function openForensicInterceptPopover(sealBtn) {
        closeSheetPopover();
        const el = document.createElement('div');
        el.className = 'journal-sheet-popover wire-forensic-popover';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-label', 'Forensic carrier anomaly inspection');
        el.innerHTML = `
          <button type="button" class="jsp-close" aria-label="Close">✕</button>
          <div class="jsp-kicker">⚡ Carrier Anomaly · Intrusion Seal</div>
          <div class="jsp-title">The Mark of Ash (⊖)</div>
          <div class="jsp-note">An inductive tap bled across the canyon carrier on 41.8 kHz. This packet did not originate from Hermes's brass key: an unknown relay bearing the Seal of Ash cut across the wire and vanished before bearing triangulation could lock.</div>
        `;
        document.body.appendChild(el);
        positionSheetPopover(el, sealBtn);
        el.querySelector('.jsp-close').addEventListener('click', closeSheetPopover);
        sheetPopover = el;
        sheetPopoverAnchor = sealBtn;
      }

      // Capture phase: pills or seals inside a bubble/button must open their card, not send the reply
      document.addEventListener('click', (e) => {
        const pill = e.target.closest ? e.target.closest('.journal-ref-pill') : null;
        if (pill && pill.closest('#wire-choices-grid button')) return;   // inside a reply the pill is part of the reply: a tap sends it (on a phone it fills the button)
        if (pill && !pill.hasAttribute('data-sheet') && pill.closest('.station-page-pill')) return;   // a room's own page button (Tower I) opens its page itself
        if (pill) {
          e.preventDefault();
          e.stopPropagation();
          if (sheetPopoverAnchor === pill) closeSheetPopover();
          else openSheetPopover(pill);
          return;
        }
        const eqPill = e.target.closest ? e.target.closest('.ledger-eq-pill') : null;
        if (eqPill) {
          e.preventDefault();
          e.stopPropagation();
          if (sheetPopoverAnchor === eqPill) closeSheetPopover();
          else openLedgerEqPopover(eqPill);
          return;
        }
        const sealBtn = e.target.closest ? e.target.closest('.wire-intercept-seal') : null;
        if (sealBtn) {
          e.preventDefault();
          e.stopPropagation();
          if (sheetPopoverAnchor === sealBtn) closeSheetPopover();
          else openForensicInterceptPopover(sealBtn);
          return;
        }
        if (sheetPopover && !e.target.closest('.journal-sheet-popover')) closeSheetPopover();
      }, true);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeSheetPopover();
        if ((e.key === 'Enter' || e.key === ' ') && e.target.classList) {
          if (e.target.classList.contains('journal-ref-pill')) {
            e.preventDefault();
            e.stopPropagation();
            if (sheetPopoverAnchor === e.target) closeSheetPopover();
            else openSheetPopover(e.target);
          } else if (e.target.classList.contains('ledger-eq-pill')) {
            e.preventDefault();
            e.stopPropagation();
            if (sheetPopoverAnchor === e.target) closeSheetPopover();
            else openLedgerEqPopover(e.target);
          }
        }
      }, true);
      window.addEventListener('scroll', closeSheetPopover, { passive: true });

      // Notification Badge System
      function getMessengerUnreadCount() {
        const customUnread = localStorage.getItem('order_messenger_unread_count');
        if (customUnread !== null) {
          return parseInt(customUnread, 10) || 0;
        }
        const lastRead = localStorage.getItem('order_messenger_last_read_step');
        if (lastRead === null) {
          return 1; // 1 initial incoming transmission from Hermes
        }
        const lastReadStep = parseInt(lastRead, 10);
        return Math.max(0, wireCurrentStep - lastReadStep);
      }

      function updateMessengerBadge() {
        const badge = document.getElementById('messenger-counter-badge');
        if (!badge) return;
        const currentView = document.body.getAttribute('data-active-view');
        if (currentView === 'view-field-wire') {
          markMessengerAsRead();
          return;
        }
        const count = getMessengerUnreadCount();
        if (count > 0) {
          badge.textContent = count > 9 ? '9+' : count.toString();
          badge.style.display = 'flex';
        } else {
          badge.style.display = 'none';
        }
      }

      function markMessengerAsRead() {
        try {
          localStorage.removeItem('order_messenger_unread_count');
          localStorage.setItem('order_messenger_last_read_step', wireCurrentStep.toString());
        } catch (e) {}
        const badge = document.getElementById('messenger-counter-badge');
        if (badge) {
          badge.style.display = 'none';
          badge.textContent = '0';
        }
      }

      function setMessengerUnreadCount(count) {
        try {
          if (count <= 0) {
            markMessengerAsRead();
          } else {
            localStorage.setItem('order_messenger_unread_count', count.toString());
          }
        } catch(e) {}
        updateMessengerBadge();
      }

      // Expose helpers globally
      window.setMessengerUnread = setMessengerUnreadCount;
      window.markMessengerAsRead = markMessengerAsRead;
      window.updateMessengerBadge = updateMessengerBadge;

      const messengerTypingBar = document.getElementById('messenger-typing-bar');

      function getWireTimestamp(offsetMinutes = 0) {
        const d = new Date(Date.now() - offsetMinutes * 60000);
        // CEST until 25 Oct 2026, CET after: ask the browser instead of hard-coding it
        let zone = 'CEST';
        try {
          const part = new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' }).formatToParts(d).find(x => x.type === 'timeZoneName');
          if (part && /^[A-Z]{3,4}$/.test(part.value)) zone = part.value;
        } catch (e) {}
        return d.toTimeString().slice(0, 5) + ' ' + zone;
      }

      // The hour each message reached the Wire, kept with the save: the chat drawn again shows when a message came,
      // not the hour it is now. Messages from before this was kept have no hour on record, and show none rather than a false one.
      const WIRE_TIMES_KEY = 'order_wire_times';
      let wireTimes = null;
      let wireTimesBaseline = (() => { try { return localStorage.getItem(WIRE_TIMES_KEY) === null; } catch (e) { return false; } })();
      function wireTimeOf(text, meta, isLive) {
        try {
          if (!wireTimes) wireTimes = JSON.parse(localStorage.getItem(WIRE_TIMES_KEY) || '{}') || {};
          let h = 5381; const s = String(text || '');
          for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
          const key = (meta && meta.type || 'x') + ':' + (meta && meta.step != null ? meta.step : '') + ':' + h.toString(36);
          if (!(key in wireTimes)) {
            wireTimes[key] = (wireTimesBaseline && !isLive) ? 0 : Math.round(Date.now() / 60000);
            localStorage.setItem(WIRE_TIMES_KEY, JSON.stringify(wireTimes));
          }
          const min = wireTimes[key];
          if (!min) return '';
          const d = new Date(min * 60000), now = new Date();
          const day = d.toDateString() === now.toDateString() ? '' : d.toLocaleDateString('en-GB', { weekday: 'short' }) + ' ';
          return day + getWireTimestamp((now.getTime() - d.getTime()) / 60000);
        } catch (e) { return getWireTimestamp(); }
      }

      function updateHeaderContactName(title) {
        const wrap = document.getElementById('messenger-contact-name-wrap');
        const textEl = document.getElementById('messenger-contact-name');
        const chosen = WIRE_CONTACT_NAME;
        if (!wrap || !textEl) return;
        if (chosen) {
          textEl.textContent = chosen;
          if (chosen.length > 18 || chosen.includes('Distant Light')) {
            textEl.classList.add('long-title');
          } else {
            textEl.classList.remove('long-title');
          }
          wrap.style.display = 'inline-flex';
          const avatar = document.querySelector('.workshop-avatar');
          if (avatar) avatar.setAttribute('title', chosen);
        } else {
          textEl.textContent = '';
          textEl.classList.remove('long-title');
          wrap.style.display = 'none';
        }
      }

      // Canon (Desert Path): Silvia named him Hermes. Fixed forever in the wire chat.
      const WIRE_CONTACT_NAME = 'Hermes';
      function getCartographerTitle() {
        return WIRE_CONTACT_NAME;
      }
      function setCartographerTitle(title) {
        if (!title) return;
        title = WIRE_CONTACT_NAME;
        try { localStorage.setItem('order_cartographer_title', title); } catch(e) {}
        document.querySelectorAll('.chat-bubble-wrap.incoming:not(.chat-typing-wrap) .chat-sender-name').forEach(el => {
          el.textContent = title;
        });
        updateHeaderContactName(title);
      }

      // =========================================================================
      // 🎒 SATCHEL & EXPEDITION RELICS CATALOG & INVENTORY
      // =========================================================================
      const SATCHEL_RELICS = {
        gilded_feather: {
          id: "gilded_feather",
          name: "The Messenger's Gilded Feather",
          category: "Order Relic",
          image: "assets/items/item_gilded_feather.png",
          origin: "Sent with the Physical Journal to Italy · Sep 2026",
          summary: "A vivid royal violet pigeon feather dipped in metallic gold leaf.",
          lore: "The last carrier pigeon of the Order flew it over the Alps with your journal. Its tip was dipped in the gold of the observatory."
        },
        order_wax_seal: {
          id: "order_wax_seal",
          name: "Scarlet Wax Seal of The Order",
          category: "Sacred Token",
          image: "assets/items/item_order_wax_seal.png",
          origin: "Journal Package Binding Seal · Sep 2026",
          summary: "Deep crimson wax medallion stamped with the solar eclipse insignia.",
          lore: "It held your journal shut on its way to you: a half-lit sun inside the degree ring of the Astrolabe."
        },
        flint_tinder: {
          id: "flint_tinder",
          name: "Ancient Flint & Juniper Tinder",
          category: "Expedition Tool",
          image: "assets/items/item_flint_tinder.png",
          origin: "Canyon Wash Bed · Survey of 1998",
          summary: "A hand-forged steel striker, dark flint stone and fragrant dry juniper root.",
          lore: "Hidden under a boulder in the wash in 1998. Twenty-eight years later, its spark kept Hermes alive through the red storm."
        },
        surveyor_compass: {
          id: "surveyor_compass",
          name: "1998 Brass Surveyor's Compass",
          category: "Survey Instrument",
          image: "assets/items/item_brass_compass.png",
          origin: "Watchtower VI Trail · Wash Survey of 1998",
          summary: "A heavy brass pocket compass engraved with celestial degree coordinates.",
          lore: "Left in a stone niche in 1998. Set to the 112° E stamped on his copper plate, it led Hermes blind through the storm to Watchtower VI."
        },
        spyglass_lens: {
          id: "spyglass_lens",
          name: "Scorched Spyglass Lens",
          category: "Raider Artifact",
          image: "assets/items/item_spyglass_lens.png",
          origin: "Northern Bluff Shelf · Dropped by Raiders",
          summary: "A convex tempered optical lens set in a charred brass ring, etched with ash sigils.",
          lore: "Dropped by the raiders' scouts on the bluff above the gorge. The glass is ground for one purpose: to follow the Grand Eclipse."
        },
        tuning_pebble: {
          id: "tuning_pebble",
          name: "The Tuning Pebble",
          category: "Mysterious Token",
          image: "assets/items/item_tuning_pebble.png",
          origin: "Throat of the Left Pillar · Cairn IV",
          summary: "A smooth river pebble with a small gold star painted on a ground of lapis blue.",
          lore: "Wedged in the Left pillar of Cairn IV, it made the wind sing Aurelia's code. The bronze reeds are ancient. The pebble is not."
        },
        signal_mirror: {
          id: "signal_mirror",
          name: "The Signal Mirror",
          category: "Order Relic",
          image: "assets/items/item_signal_mirror.png",
          origin: "Courtyard of Rays · Arch of the Solstice",
          summary: "A small bronze hand mirror with a sun-ray rim and an eclipse engraved at the top.",
          lore: "It lay under the Seal of Cairn V, polished by a recent hand. With it Hermes flashed Aurelia's code at Tower II, and the light answered."
        },
        gilded_star: {
          id: "gilded_star",
          name: "The Gilded Star",
          category: "Gift of the Oracle",
          image: "assets/items/item_gilded_star.webp",
          origin: "The Inner Chamber · Tower II",
          summary: "An eight-pointed star of gold leaf on a small card of lapis blue.",
          lore: "Painted by Aurelia while Hermes told her of the road: lapis, then gold, then a touch of white on every point. “For the navigator who brought him back.”"
        },
        // the two gifts of the farewell at the gates (s13b-gates-extras.js fw_book / fw_specs, GAME_MASTER_GUIDE D-23)
        watch_page: {
          id: "watch_page",
          name: "The Last Line of the Watch",
          category: "Road Gift",
          image: "assets/items/item_watch_page.jpg",
          origin: "The Gates of Tower II · the farewell",
          summary: "A page torn from the Servant's watch-book: one entry in a tiny, patient hand, and a new line under it in Hermes's.",
          lore: "October 1998: “A surveyor on the north ridge at dusk. He did not come down. He will.” Twenty-eight years later Hermes finished the line, and the Servant tore it out for him."
        },
        servant_spectacles: {
          id: "servant_spectacles",
          name: "The Servant's Spectacles",
          category: "Road Gift",
          image: "assets/items/item_servant_spectacles.png",
          origin: "The Gates of Tower II · the farewell",
          summary: "Round wire spectacles with a bent bridge. The left lens is cracked clean across, and shows every light twice.",
          lore: "Found on the bare stone of the burning atrium, given back at the well, and given away at the gates. “In a theatre, surveyor, look twice at everything.”"
        },
        servant_key: {
          id: "servant_key",
          name: "The Servant's Key",
          category: "Order Relic",
          image: "assets/items/item_servant_key.png",
          origin: "The Well of the Atrium · Tower II",
          summary: "A heavy bronze key whose bow holds the founders' grid: five squares by five.",
          lore: "The Servant pressed it, still warm, into Hermes's hand. It opens the inner stair down to the Oracle."
        },
        seal_cairn_1: {
          id: "seal_cairn_1",
          name: "The Seal of Cairn I · Wash River",
          category: "Sacred Seal",
          image: "assets/items/item_seal_cairn_1.png",
          origin: "Wadi al-Hajar · Under Foundation of Cairn I",
          summary: "A carved sandstone medallion rimmed in weathered bronze, bearing four stacked river stones over bronze waves beneath a radiant sun.",
          lore: "Buried under the third stone of Cairn I, in the dry riverbed. The first of the five keys of the Great Circuit."
        },
        seal_cairn_2: {
          id: "seal_cairn_2",
          name: "The Seal of Cairn II · Sun Monolith",
          category: "Sacred Seal",
          image: "assets/items/item_seal_cairn_2.png",
          origin: "The Ridge of the Sun · Station 14",
          summary: "A notched reddish-sandstone seal rimmed in bronze, carved with the Sun Monolith, its diagonal shadow line and a hammered bronze sun.",
          lore: "It slid out of Cairn II once the sun had walked its day across the ridge and woken the four shadows. The second key."
        },
        seal_cairn_3: {
          id: "seal_cairn_3",
          name: "The Seal of Cairn III · Sandstone Labyrinth",
          category: "Sacred Seal",
          image: "assets/items/item_seal_cairn_3.png",
          origin: "The foot of Cairn III · Station 15",
          summary: "A sandstone disc cut with a square spiral that ends in a single dot.",
          lore: "The spiral on its face is the true road of the labyrinth, read from the outside in. Hermes lifted it in the dark, with the raiders' torches near."
        },
        founders_lamp: {
          id: "founders_lamp",
          name: "The Founders' Lamp",
          category: "Expedition Supply",
          image: "assets/items/item_founders_lamp.png",
          origin: "A niche in the Sandstone Labyrinth · Station 15",
          summary: "A small bronze oil lamp with a lid shaped like a shell and a long curled handle.",
          lore: "The founders left lamps in their labyrinth for whoever came after. This one still held oil, thick as honey."
        },
        raiders_survey: {
          id: "raiders_survey",
          name: "The Raiders' Copy of the Survey",
          category: "Evidence",
          image: "assets/items/item_raiders_survey.png",
          origin: "The sand by the Southern Mouth · Station 15",
          summary: "A folded copy of the founders' survey, tied with string round an iron bar, the five cairns ringed in soot.",
          lore: "Dropped by the BC Ashes at the Southern Mouth: the founders' survey, all five cairns ringed in soot. It explains how they knew. Not who copied it for them."
        },
        seal_cairn_4: {
          id: "seal_cairn_4",
          name: "The Seal of Cairn IV · Sentry of the Canyon",
          category: "Sacred Seal",
          image: "assets/items/item_seal_cairn_4.png",
          origin: "The singing pillars · Station 16",
          summary: "A sandstone disc carved with a bridge, two pillars and three arcs of sound above them.",
          lore: "The pillars of Cairn IV turn the night wind into a song, and this seal is the song written down. The fourth key."
        },
        seal_cairn_5: {
          id: "seal_cairn_5",
          name: "The Seal of Cairn V · Arch of the Solstice",
          category: "Sacred Seal",
          image: "assets/items/item_seal_cairn_5.png",
          origin: "The Solar Altar · Station 17",
          summary: "A sandstone disc carved with an arch and eight rays that meet under it.",
          lore: "The last of the five, from under the Solar Altar. With it the Cairns are answered, and the Oracle's door can be asked to open."
        },
        mirror_fragment_1: {
          id: "mirror_fragment_1",
          name: "Fragment I of the Mirror · The Gate of Masks",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_1.png",
          origin: "Behind the wall of masks · Tower III · Station 20",
          summary: "A shard of silvered glass holding a crescent moon that is not in the sky.",
          lore: "Hidden behind the wall of masks, for the one who named the true mask. Its edge is clean: someone looks after it. One of nine."
        },
        mirror_fragment_2: {
          id: "mirror_fragment_2",
          name: "Fragment II of the Mirror · The Camera Obscura",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_2.png",
          origin: "The dark room · Tower III · Station 21",
          summary: "A shard of silvered glass holding a small dark window with a single lit candle.",
          lore: "Found in the hearth of the narrow house the Camera Obscura revealed, wrapped in ash cloth. Inside the glass, a small window still keeps its flame. Two of nine."
        },
        mirror_fragment_3: {
          id: "mirror_fragment_3",
          name: "Fragment III of the Mirror · The Whispering Gallery",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_3.png",
          origin: "The Whispering Gallery · Tower III · Station 22",
          summary: "A shard of silvered glass showing a stone arch and the edge of a balcony.",
          lore: "It answered the tune played backwards. The gallery gives back every word; the mirror, every face. Three of nine."
        },
        mirror_fragment_4: {
          id: "mirror_fragment_4",
          name: "Fragment IV of the Mirror · The Automaton Orchestra",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_4.png",
          origin: "The Automaton Orchestra · Tower III · Station 23",
          summary: "A shard of silvered glass with a winged horse in it, in bronze, rearing.",
          lore: "When the orchestra had played the song in the mirror, the drum turned once more by itself and a drawer opened in its end. It lay inside, beside a note sealed with ash. Four of nine."
        },
        lutenist_key: {
          id: "lutenist_key",
          name: "The Lutenist’s Key",
          category: "Clockwork",
          image: "assets/items/item_lutenist_key.png",
          origin: "The Automaton Orchestra · Tower III · Station 23",
          summary: "The brass winding key of the clockwork players, with a lute on its bow.",
          lore: "It lay under the lutenist’s stool, dropped long ago. Aurelia says the Order’s machines all wind from the same gear. She closed Hermes’s hand round it: keep it, we will need it higher up."
        },
        mirror_fragment_5: {
          id: "mirror_fragment_5",
          name: "Fragment V of the Mirror · The Fly Tower",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_5.png",
          origin: "The Fly Tower · Tower III · Station 24",
          summary: "A tall shard of silvered glass with a stair of white stone in it, and a lamp above the stair.",
          lore: "It lay in a slot of the sill under the iron curtain, wrapped in grey velvet, and the slot opened only when the curtain rose. Five of nine."
        },
        brass_plumb_bob: {
          id: "brass_plumb_bob",
          name: "The Brass Plumb-Bob",
          category: "Instrument of the Order",
          image: "assets/items/item_brass_plumb_bob.png",
          origin: "The clinometer of the Fly Tower · Tower III · Station 24",
          summary: "A heavy brass bob on a waxed line, turned like a spinning top, with the eclipse of the Order engraved on its belly.",
          lore: "It hung from the star of the clinometer and found the true vertical while the knives worked above. Hermes unhooked it when the curtain had risen: a tower that has lost its line will need one."
        },
        mirror_fragment_8: {
          id: "mirror_fragment_8",
          name: "Fragment VIII of the Mirror · The Kaleidoscope Lantern",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_8.png",
          origin: "The Kaleidoscope Lantern · Tower III · Station 27",
          summary: "A shard of old silvered glass. In it, a lamp-post with two globes, in falling snow.",
          lore: "It lay in a little drawer in the base of the Kaleidoscope Lantern, which opened when the passage dial took its word. The lantern had kept it since 1970. Eight of nine."
        },
        aurelia_iron_pin: {
          id: "aurelia_iron_pin",
          name: "Aurelia’s Iron Pin",
          category: "Order Relic",
          image: "assets/items/item_aurelia_iron_pin.png",
          origin: "The gear train of the Kaleidoscope Lantern · Tower III · Station 27",
          summary: "A hand-forged iron pin with a ring for a head, a little bent, grey with the dust of fifty-six years.",
          lore: "In 1970 Aurelia dropped it into the gear train of the lantern so that no stranger could turn the glass. Hermes saw it there in 1998 and left it. Silvia freed it, and Aurelia put it into Hermes’s hand without a word."
        },
        mirror_fragment_9: {
          id: "mirror_fragment_9",
          name: "Fragment IX of the Mirror · The Stage of the Mirror Speaker",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_9.png",
          origin: "The Stage of the Mirror Speaker · Tower III · Station 28",
          summary: "The last ninth of the mirror of Tower III: a great door under the middle arch, open, with light inside.",
          lore: "When the eight pieces were in the frame, a woman in grey who was only ever in the side mirror bent down, and when she stood up a ninth piece lay on the velvet. Silvia laid it last. Nine of nine: the mirror is whole."
        },
        meridian_dial: {
          id: "meridian_dial",
          name: "The Meridian Dial",
          category: "Instrument of the Order",
          image: "assets/items/item_meridian_dial.png",
          origin: "The crest of the great frame · Tower III · Station 28",
          summary: "The brass sun from the crest of the mirror frame. On its back, a small dial with a single needle, set at 354°.",
          lore: "When the glass spoke, the brass sun on the crest of the frame turned and came loose in Aurelia’s hand. On its back, a dial with one needle, almost due north. It remembers a bearing, and waits to be held up somewhere it matters."
        },
        mirror_fragment_6: {
          id: "mirror_fragment_6",
          name: "Fragment VI of the Mirror · The Shadow Theatre",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_6.png",
          origin: "The Shadow Theatre · Tower III · Station 25",
          summary: "A long shard of silvered glass with a fountain in it, and snow on its rim.",
          lore: "It lay in the prompter's box on a fold of old linen, under a bronze disc that turned only when the shadows of the play had spoken their word. Six of nine."
        },
        twin_disc: {
          id: "twin_disc",
          name: "The Twin Disc",
          category: "Relic",
          image: "assets/items/item_twin_disc.png",
          origin: "The prompter's box of the Shadow Theatre · Tower III · Station 25",
          summary: "A disc of bronze with twenty-four spokes and three small openings. On its back, scratched small: “A. · Autumn 1970”.",
          lore: "Hermes engraved the first disc by hand for Aurelia in 1970. She cast this one in bronze, its twin, and pierced it where the lamps of the little theatre burn. She never told him."
        },
        scout_spyglass: {
          id: "scout_spyglass",
          name: "The Scout’s Brass Spyglass",
          category: "Bonus Relic",
          image: "assets/items/item_scout_spyglass.svg",
          origin: "The Rooftop Pursuit · Tower III · Station 21",
          summary: "A notched brass pocket spyglass snatched from the hooded scout atop the smoking roofs.",
          lore: "Snatched from the hooded scout fleeing the skylight of the narrow house. Its brass focus ring still smells of pine smoke and wet slate."
        },
        runaway_half_mask: {
          id: "runaway_half_mask",
          name: "The Runaway’s Brass Half-Mask",
          category: "Bonus Relic",
          image: "assets/items/item_runaway_half_mask.svg",
          origin: "The Backstage Chase · Tower III · Station 25",
          summary: "A brass half-mask dropped by the masked runner at the footlights of the old stage.",
          lore: "Dropped by the masked runner at the footlights, under the three Venetian lamps. Its brass lining smells of the same pine smoke as the scout’s spyglass."
        },
        courier_sled_bell: {
          id: "courier_sled_bell",
          name: "The Courier’s Silver Sled-Bell",
          category: "Bonus Relic",
          image: "assets/items/item_courier_sled_bell.svg",
          origin: "The Frozen Descent · Tower I · Station 29",
          summary: "A small silver bell torn from the courier’s sled at the shepherds’ hut, at the foot of the mountain.",
          lore: "Torn from the courier’s sled at the shepherds’ hut. Shake it and it rings with the same note as the bells of the observatory door."
        },
        mirror_fragment_7: {
          id: "mirror_fragment_7",
          name: "Fragment VII of the Mirror · The Hall of Mirrors",
          category: "Mirror Fragment",
          image: "assets/items/item_mirror_fragment_7.png",
          origin: "The Hall of Mirrors · Tower III · Station 26",
          summary: "A shard of silvered glass with a roof of green copper in it, under snow.",
          lore: "It stood on a stone pedestal in the inner chamber, twenty paces from the West gate, in front of a mirror that had nobody in it. Seven of nine."
        },
        feather_twin: {
          id: "feather_twin",
          name: "The Twin of the Golden Feather",
          category: "Relic",
          image: "assets/items/item_feather_twin.png",
          origin: "The threshold of the inner chamber · Station 26",
          summary: "A golden feather, the twin of the one in the satchel since the first day.",
          lore: "It lay across the threshold of the chamber, where the man in the glass had walked ahead of Hermes without ever turning round."
        },
        chart_case: {
          id: "chart_case",
          name: "The Chart Case",
          category: "Order Relic",
          image: "assets/items/item_chart_case.png",
          origin: "The chart shelf of the Alpine Observatory · Tower I · Station 29",
          summary: "A cylindrical case of tin with brass caps and a leather strap, scorched along one side.",
          lore: "Aurelia carried it out of the fire in 1971, with the charts of the Order inside. It stood in the shelf behind the burning-glass for fifty-five years, until Silvia carried one thread of starlight across the dome to open it."
        },
        vow_chart: {
          id: "vow_chart",
          name: "The Vow Chart",
          category: "Chart of the Order",
          image: "assets/items/item_vow_chart.png",
          origin: "The chart room · Tower I · Station 30",
          summary: "A round star chart on vellum, burnt into eight pieces and mended on the light table.",
          lore: "The star chart Aurelia carried out of the fire in 1971: the sky of the night of 23 September 1970. In the margin, in her hand: “II looks to us at 41°. He never checks my sums. A.”"
        },
        astrolabe: {
          id: "astrolabe",
          name: "The Astrolabe",
          category: "Instrument of the Order",
          image: "assets/items/item_astrolabe.png",
          origin: "The roof terrace of the Alpine Observatory · Tower I · Station 31",
          summary: "The stolen instrument of the Order: three brass rings over a frame cut in degrees, a sighting rule and a plumb line. It measures six stars by itself.",
          lore: "Taken from the observatory in September of 2026 and carried across the desert ahead of Hermes. On the roof terrace of Tower I Silvia set its three rings true at one moment, against a hand that kept moving them, and lifted it from the stone. Its rule had already swung by itself, and pointed down into the gorge."
        },
        ash_mask: {
          id: "ash_mask",
          name: "The Mask of Ash",
          category: "Trace of the Ashes",
          image: "assets/items/item_ash_mask.png",
          origin: "The empty pedestal · the roof terrace of Tower I · Station 31",
          summary: "A calm mask of blackened silver, with closed eyes and no mouth. The seal of the Ashes, a circle cut by a line, is engraved small on its brow.",
          lore: "Pope-E never spoke on the terrace and never came closer. When the three lines met he took the mask off, set it down on the stone where the Astrolabe had stood, and went down the gorge stair with his lantern, without turning round."
        },
        joined_discs: {
          id: "joined_discs",
          name: "The Joined Discs",
          category: "Relic",
          image: "assets/items/item_joined_discs.png",
          origin: "The outer ring of the Astrolabe · the roof terrace of Tower I · Station 31",
          summary: "Two discs of bronze, one lying on the other, each with twenty-four rays and three small openings. Where they overlap, the openings meet and the light comes through all three.",
          lore: "The disc Hermes engraved by hand in 1970, and the twin Aurelia cast in bronze and never told him about. On the terrace of Tower I she laid hers over his without a word, and the outer ring read true. They have not been apart since."
        },
        water_skins: {
          id: "water_skins",
          name: "The Four Water Skins",
          category: "Expedition Supply",
          image: "assets/items/item_water_skins.png",
          origin: "The cleft under the falcon · Camp VIII",
          summary: "Four oiled goatskin flasks bound with rawhide thongs and turned brass stoppers.",
          lore: "The four wells were a mirage. Under the stone falcon a cleft wept cold water, and Hermes filled all four. They make the Great Erg crossable."
        },
        falcon_weight: {
          id: "falcon_weight",
          name: "The Falcon Weight",
          category: "Nomad Relic",
          image: "assets/items/item_falcon_weight.png",
          origin: "The cache in the cleft · Camp VIII",
          summary: "A heavy cast-brass clepsydra counterweight with chased feathers and deep verdigris patina.",
          lore: "The last brass piece of the nomads' water clock, left in the cleft when the water sank. A falcon with folded wings and a notch on its crown."
        },
        red_cord: {
          id: "red_cord",
          name: "The Servant's Red Cord",
          category: "Road Gift",
          image: "assets/items/item_red_cord.png",
          origin: "The Gates of Tower II",
          summary: "A faded crimson cord of braided wool, knotted twelve times and threaded with engraved brass beads.",
          lore: "Untied from the Servant's staff and knotted round Hermes's wrist. “Red for the road. It will not stop the sun; it will remind you who waits.”"
        },
        servant_coin: {
          id: "servant_coin",
          name: "The Servant's Coin",
          category: "Secret of the Order",
          image: "assets/items/item_servant_coin.png",
          origin: "The Gates of Tower II",
          summary: "A heavy struck-bronze coin cut with the half-lit eclipse emblem and a central keyhole aperture.",
          lore: "Given only to the one who caught the old man's lie. The keepers must lie once to every visitor, and almost nobody notices."
        },
        ibis_figure: {
          id: "ibis_figure",
          name: "The Brass Ibis",
          category: "Nomad Relic",
          image: "assets/items/item_ibis_figure.png",
          origin: "Under the Ibis slab · Sun Monolith",
          summary: "A miniature cast-brass ibis with pen-nib beak on a stepped dark plinth engraved with water ripples.",
          lore: "The Ibis slab at the Monolith was never a trap: it was a lock, and this was its key. Its twin is a falcon."
        },
        statue_seal: {
          id: "statue_seal",
          name: "The Seal of the Two Keepers",
          category: "Sacred Seal",
          image: "assets/items/item_statue_seal.png",
          origin: "The statues of Tower II · The Sandstone Sanctuary",
          summary: "A carved sandstone disc medallion with bas-relief falcon and ibis facing under a radiant sun glyph.",
          lore: "A sixth seal, paid to the two stone keepers with a falcon and an ibis of brass. It opens nothing new. It honours the ones who paid attention."
        },
        get lamp_oil() {
          const isHalf = (function() {
            try {
              if (window.GatesRoad && window.GatesRoad.flags) {
                return window.GatesRoad.flags().nightOil === 'shared';
              }
              const raw = localStorage.getItem('order_gates_flags');
              if (raw) {
                const f = JSON.parse(raw);
                return f && f.nightOil === 'shared';
              }
            } catch (e) {}
            return false;
          })();

          if (isHalf) {
            return {
              id: "lamp_oil",
              name: "The Lamp Oil",
              category: "Expedition Supply",
              image: "assets/items/item_lamp_oil_half.png",
              origin: "The Erg dunes · shared with the night traveller",
              summary: "An unstoppered brass ampulla of lamp oil, opened and poured to half its measure.",
              lore: "Hermes broke the seal on the dunes to light a stranger's way to the well. Half is left, and the stranger paid in secrets: the morning shadow of the Monolith."
            };
          }

          return {
            id: "lamp_oil",
            name: "The Lamp Oil",
            category: "Expedition Supply",
            image: "assets/items/item_lamp_oil.png",
            origin: "The nomads' cache · Camp VIII",
            summary: "A hammered brass ampulla of refined lamp oil, wrapped in crimson cord and sealed with dripping wax.",
            lore: "Found beside the falcon weight, nearly full. The only light for the night roads: feed a fire with it, wager it, or share it in the dark."
          };
        }
      };

      function getSatchelExpeditionItem() {
        try {
          const raw = localStorage.getItem('order_satchel_expedition_item');
          if (raw) return JSON.parse(raw);
        } catch(e) {}
        return {
          id: "surveyor_compass",
          name: "1998 Brass Surveyor's Compass",
          icon: "🧭",
          desc: "Precision surveyor compass left in 1998 beside the copper benchmark at the foot of the Watchtower VI trail."
        };
      }

      function setSatchelExpeditionItem(item) {
        if (!item) return;
        try {
          localStorage.setItem('order_satchel_expedition_item', JSON.stringify(item));
        } catch(e) {}
        addRelicToInventory(item.id);
        if (typeof window.renderSatchel === 'function') window.renderSatchel(0);
        if (typeof window.updateSatchelVisibility === 'function') window.updateSatchelVisibility();
      }
      window.getSatchelExpeditionItem = getSatchelExpeditionItem;
      window.setSatchelExpeditionItem = setSatchelExpeditionItem;

      function getOwnedRelicIds() {
        let list = ['gilded_feather', 'order_wax_seal', 'surveyor_compass'];
        try {
          const raw = localStorage.getItem('order_inventory_relics');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) {
              parsed.forEach(id => { if (!list.includes(id)) list.push(id); });
            }
          }
        } catch(e) {}
        const expItem = getSatchelExpeditionItem();
        if (expItem && expItem.id && !list.includes(expItem.id)) {
          list.push(expItem.id);
        }
        if (!list.includes('surveyor_compass')) {
          list.push('surveyor_compass');
        }
        if (localStorage.getItem('order_seal_cairn_1') === 'true' || localStorage.getItem('order_cairn1_completed') === 'true') {
          if (!list.includes('seal_cairn_1')) list.push('seal_cairn_1');
        }
        // the Seals of Cairns II to V and the Fragments of the Mirror are in the satchel as soon as they are won (their flags are the truth)
        [2, 3, 4, 5].forEach((n) => { if (localStorage.getItem('order_seal_cairn_' + n) === 'true' && !list.includes('seal_cairn_' + n)) list.push('seal_cairn_' + n); });
        [['order_masks_gate_completed', 'mirror_fragment_1'], ['order_camera_obscura_completed', 'mirror_fragment_2'], ['order_whispering_gallery_completed', 'mirror_fragment_3'], ['order_automaton_orchestra_completed', 'mirror_fragment_4'], ['order_automaton_orchestra_completed', 'lutenist_key'], ['order_fly_tower_completed', 'mirror_fragment_5'], ['order_fly_tower_completed', 'brass_plumb_bob'], ['order_kaleidoscope_lantern_completed', 'mirror_fragment_8'], ['order_kaleidoscope_lantern_completed', 'aurelia_iron_pin'], ['order_mirror_stage_completed', 'mirror_fragment_9'], ['order_mirror_stage_completed', 'meridian_dial'], ['order_shadow_theatre_completed', 'mirror_fragment_6'], ['order_shadow_theatre_completed', 'twin_disc'], ['order_hall_of_mirrors_completed', 'mirror_fragment_7'], ['order_hall_of_mirrors_completed', 'feather_twin'], ['order_cold_dome_completed', 'chart_case'], ['order_burnt_chart_completed', 'vow_chart'], ['order_alignment_completed', 'astrolabe'], ['order_alignment_completed', 'ash_mask'], ['order_alignment_completed', 'joined_discs'], ['order_s21_pursuit_completed', 'scout_spyglass'], ['order_s25_chase_completed', 'runaway_half_mask'], ['order_s29_descent_completed', 'courier_sled_bell']]
          .forEach(([flag, id]) => { if (localStorage.getItem(flag) === 'true' && !list.includes(id)) list.push(id); });
        if (localStorage.getItem('order_cairn_iv_completed') === 'true' && !list.includes('tuning_pebble')) list.push('tuning_pebble');
        // the Signal Mirror lies under the Seal of Cairn V: it is hers from the dawn on
        if ((localStorage.getItem('order_arch_solstice_completed') === 'true' || localStorage.getItem('order_cairn5_dawn_done') === 'true') && !list.includes('signal_mirror')) list.push('signal_mirror');
        if (localStorage.getItem('order_polybius_stele_completed') === 'true' && !list.includes('servant_key')) list.push('servant_key');
        if (localStorage.getItem('order_oracle_horizon_completed') === 'true' && !list.includes('gilded_star')) list.push('gilded_star');
        if (localStorage.getItem('order_oasis_clepsydra_completed') === 'true') {
          if (!list.includes('water_skins')) list.push('water_skins');
          if (!list.includes('falcon_weight')) list.push('falcon_weight');
        }
        // The night on the Erg spends this flask. It is in the satchel only while Hermes still has oil.
        syncLampOil(list);
        // a relic used for good is gone (relic-use.js keeps the list)
        const spent = (window.RelicUse && window.RelicUse.spent()) || [];
        if (spent.length) list = list.filter((id) => spent.indexOf(id) < 0);
        // in the order the expedition found them (anything unknown keeps its place at the end)
        const rank = (id) => { const k = INVENTORY_ORDER.indexOf(id); return k < 0 ? 999 : k; };
        return list.map((id, i) => [id, i]).sort((a, b) => (rank(a[0]) - rank(b[0])) || (a[1] - b[1])).map((x) => x[0]);
      }
      const INVENTORY_ORDER = ['gilded_feather', 'order_wax_seal', 'surveyor_compass', 'flint_tinder', 'spyglass_lens', 'seal_cairn_1', 'water_skins', 'falcon_weight', 'lamp_oil',
        'red_cord', 'servant_coin', 'statue_seal', 'ibis_figure', 'seal_cairn_2', 'seal_cairn_3', 'founders_lamp', 'raiders_survey', 'tuning_pebble', 'seal_cairn_4', 'signal_mirror', 'seal_cairn_5',
        'servant_key', 'gilded_star', 'watch_page', 'servant_spectacles', 'mirror_fragment_1', 'mirror_fragment_2', 'scout_spyglass', 'mirror_fragment_3', 'mirror_fragment_4', 'lutenist_key', 'mirror_fragment_5', 'brass_plumb_bob', 'mirror_fragment_8', 'aurelia_iron_pin', 'mirror_fragment_9', 'meridian_dial', 'mirror_fragment_6', 'twin_disc', 'runaway_half_mask', 'mirror_fragment_7', 'feather_twin', 'chart_case', 'courier_sled_bell', 'vow_chart', 'astrolabe', 'ash_mask', 'joined_discs'];

      // Hermes finds the flask in the nomads' cache at Camp VIII and says so on the Field Wire (step 7). A save that is
      // already past that step has it too. It stays until the oil is spent on the road (the fire, the duel, the night).
      const LAMP_OIL_KEY = 'order_lamp_oil_found';
      function syncLampOil(list) {
        const wireStep = parseInt(localStorage.getItem('order_field_wire_step') || '0', 10) || 0;
        const found = localStorage.getItem(LAMP_OIL_KEY) === 'true' || wireStep >= 8;
        const own = found && !!(window.GatesRoad && window.GatesRoad.hasLantern()) && !(window.RelicUse && window.RelicUse.isSpent('lamp_oil'));
        ['order_inventory_relics', 'seeker_silvia_inventory_relics', 'seeker_carles_inventory_relics'].forEach((key) => {
          const raw = localStorage.getItem(key);
          if (raw === null && key !== 'order_inventory_relics') return;
          let cur = [];
          try { cur = JSON.parse(raw || '[]'); } catch (e) { return; }
          if (!Array.isArray(cur)) return;
          const has = cur.indexOf('lamp_oil') >= 0;
          if (own === has) return;
          try {
            localStorage.setItem(key, JSON.stringify(own ? cur.concat('lamp_oil') : cur.filter((id) => id !== 'lamp_oil')));
          } catch (e) {}
        });
        if (!list) return;
        const at = list.indexOf('lamp_oil');
        if (own && at < 0) list.push('lamp_oil');
        if (!own && at >= 0) list.splice(at, 1);
      }

      const UNSEEN_RELICS_KEY = 'eclipse_cloud_inv_unseen';
      function getUnseenRelics() {
        try {
          const p = JSON.parse(localStorage.getItem(UNSEEN_RELICS_KEY) || '[]');
          return Array.isArray(p) ? p : [];
        } catch (e) { return []; }
      }
      function setUnseenRelics(arr) {
        try { localStorage.setItem(UNSEEN_RELICS_KEY, JSON.stringify(arr)); } catch (e) {}
        updateInventoryNewDot();
      }
      function markRelicSeen(id) {
        if (!id) return;
        const cur = getUnseenRelics();
        if (!cur.includes(id)) return;
        setUnseenRelics(cur.filter((x) => x !== id));
      }
      function updateInventoryNewDot() {
        const dot = document.getElementById('bsi-new-dot');
        if (!dot) return;
        const owned = getOwnedRelicIds();
        const hasNew = getUnseenRelics().some((id) => owned.includes(id));
        dot.style.display = hasNew ? 'inline-block' : 'none';
      }

      function addRelicToInventory(relicId) {
        if (!relicId) return;
        const list = getOwnedRelicIds();
        if (!list.includes(relicId)) {
          list.push(relicId);
          try {
            localStorage.setItem('order_inventory_relics', JSON.stringify(list));
          } catch(e) {}
          const unseen = getUnseenRelics();
          if (!unseen.includes(relicId)) {
            unseen.push(relicId);
            setUnseenRelics(unseen);
          }
        }
        updateInventoryBadge();
      }

      function removeRelicFromInventory(relicId) {
        if (!relicId) return;
        ['order_inventory_relics', 'seeker_silvia_inventory_relics', 'seeker_carles_inventory_relics'].forEach((key) => {
          let list = null;
          try { list = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { list = null; }
          if (Array.isArray(list) && list.includes(relicId)) {
            try {
              localStorage.setItem(key, JSON.stringify(list.filter((x) => x !== relicId)));
            } catch (e) {}
          }
        });
        markRelicSeen(relicId);
        updateInventoryBadge();
      }
      window.dropRelic = removeRelicFromInventory;
      window.removeRelicFromInventory = removeRelicFromInventory;

      function updateInventoryBadge() {
        const badge = document.getElementById('bsi-badge');
        if (!badge) return;
        const list = getOwnedRelicIds();
        badge.textContent = list.length.toString();
        updateInventoryNewDot();
      }
      window.syncLampOil = function () {
        updateInventoryBadge();
        if (typeof window.renderSatchel === 'function') window.renderSatchel(0);
      };

      let activeItemAcquiredCallback = null;

      function openItemAcquiredModal(item, onCollect) {
        const modal = document.getElementById('modal-item-acquired');
        if (!modal) return;
        activeItemAcquiredCallback = onCollect || null;

        const img = document.getElementById('iac-art-img');
        const cat = document.getElementById('iac-category');
        const title = document.getElementById('iac-title');
        const origin = document.getElementById('iac-origin');
        const lore = document.getElementById('iac-lore');

        const relic = SATCHEL_RELICS[item.id] || item;
        if (img) img.src = relic.image || ('assets/items/item_' + relic.id + '.jpg');
        if (cat) cat.textContent = relic.category || 'EXPEDITION ARTIFACT';
        if (title) title.textContent = relic.name;
        if (origin) origin.textContent = relic.origin || 'Wadi al-Hajar Frontier';
        if (lore) lore.textContent = relic.lore || relic.desc || '';

        modal.style.display = 'flex';
        if (sfx && sfx.playCelestialChime) sfx.playCelestialChime();
      }

      function closeItemAcquiredModal() {
        const modal = document.getElementById('modal-item-acquired');
        if (!modal) return;
        modal.style.display = 'none';
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (typeof activeItemAcquiredCallback === 'function') {
          const cb = activeItemAcquiredCallback;
          activeItemAcquiredCallback = null;
          cb();
        }
      }

      function showItemRelinquishedAnimation(opts, onDone) {
        opts = opts || {};
        const modal = document.getElementById('modal-item-relinquished');
        const relicId = opts.id || 'lamp_oil';
        const relic = SATCHEL_RELICS[relicId] || opts;

        // Drop from inventory immediately so satchel reflects it in real time
        if (typeof dropRelic === 'function') dropRelic(relicId);
        if (typeof syncLampOil === 'function') syncLampOil();
        updateInventoryBadge();
        if (typeof renderSatchelInventory === 'function') renderSatchelInventory();

        if (!modal) {
          if (typeof onDone === 'function') onDone();
          return;
        }

        const img = document.getElementById('ir-art-img');
        const tag = document.getElementById('ir-header-label');
        const cat = document.getElementById('ir-category');
        const title = document.getElementById('ir-title');
        const origin = document.getElementById('ir-origin');
        const lore = document.getElementById('ir-lore');
        const btn = document.getElementById('ir-btn-continue');

        if (img) {
          img.src = opts.image || relic.image || ('assets/items/item_' + relicId + '.png');
          img.classList.remove('dissolving');
          void img.offsetWidth;
          img.classList.add('dissolving');
        }
        if (tag) tag.textContent = opts.tag || 'SUPPLY RELINQUISHED';
        if (cat) cat.textContent = opts.category || relic.category || 'EXPEDITION SUPPLY';
        if (title) title.textContent = opts.name || opts.title || relic.name;
        if (origin) origin.textContent = opts.origin || relic.origin || 'The Erg Dunes · 02:40 Deep Night';
        if (lore) lore.textContent = opts.desc || opts.lore || 'Hermes poured every drop into the nomad’s lamp. The flask is empty, and the satchel holds no more oil.';

        modal.style.display = 'flex';
        modal.classList.add('show');
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();

        let closed = false;
        const close = () => {
          if (closed) return;
          closed = true;
          modal.classList.remove('show');
          setTimeout(() => { modal.style.display = 'none'; }, 350);
          if (typeof onDone === 'function') onDone();
        };

        if (btn) btn.onclick = close;
        modal.onclick = (e) => { if (e.target === modal) close(); };

        setTimeout(close, 4200);
      }
      window.showItemRelinquishedAnimation = showItemRelinquishedAnimation;

      let selectedInventoryItemId = 'gilded_feather';
      let currentInventoryFilter = 'all';
      let isInspectZoomed = false;
      let isInspectFlipped = false;
      let satchelInteractionsWired = false;

      const RELIC_EXTRAS = {
        gilded_feather: {
          filterGroup: 'relic',
          nodeId: 2,
          inscription: "Gold leaf from the terrace of the Alpine Observatory.",
          hermesNote: () => localStorage.getItem('order_masks_gate_completed') === 'true'
            ? "The tiny feather on the Living Mirror of Tower III wears the same gold. Someone has been to the Alps, Silvia."
            : "My last pigeon crossed the Alps in a gale for you. Keep it close: gold remembers where it was laid."
        },
        order_wax_seal: {
          filterGroup: 'seal',
          nodeId: 1,
          inscription: "The ◐ of the Order, ringed by 24 marks.",
          hermesNote: () => "The Order never writes twice, Silvia. I broke the die after this seal, so no hand but yours could open that journal."
        },
        surveyor_compass: {
          filterGroup: 'tool',
          nodeId: 8,
          inscription: "Inside the lid: “WADI AL-HAJAR · OCT 1998 · 112° E TO WATCHTOWER VI”",
          hermesNote: () => /"compass":true/.test(localStorage.getItem('order_desert_farewell') || '')
            ? "It reads true now. Aurelia set it two degrees east at the gates of Tower II, with her thumbnail, and laughed at me."
            : localStorage.getItem('order_sandstone_labyrinth_completed') === 'true'
            ? "Twenty-eight years in a rock shelf, and not a hair of rust. It found me the watchtower, then the twin plate under Cairn III."
            : "I still feel that cold copper plate under my fingers. Keep the needle steady: 112° East brings us home."
        },
        flint_tinder: {
          filterGroup: 'tool',
          nodeId: 8,
          inscription: "Stamped on the striker: 1998 BENCHMARK CACHE.",
          hermesNote: () => "That spark saved my fingers in Watchtower VI while the storm tore at the shutters."
        },
        spyglass_lens: {
          filterGroup: 'tool',
          nodeId: 8,
          inscription: "A scorched brass ring, a smudge of ash along the edge.",
          hermesNote: () => "Whoever ground this glass knows the sky as well as I do. Careful: the edge is still sharp."
        },
        seal_cairn_1: {
          filterGroup: 'seal',
          nodeId: 22,
          inscription: "Four river stones over running water · I",
          hermesNote: () => localStorage.getItem('order_gates_scene_completed') === 'true'
            ? "At the gates of Tower II the Servant set it in the first socket of the arch. Four more were waiting."
            : "I found it under the silt at dawn. My hand knew those stacked stones before my memory did."
        },
        water_skins: {
          filterGroup: 'tool',
          nodeId: 12,
          inscription: "Goatskin, rawhide, brass spouts. Still cold to the touch.",
          hermesNote: () => localStorage.getItem('order_sun_monolith_completed') === 'true'
            ? "Half spent on the dunes, and every drop left still tastes of mountain rock."
            : "Four full skins: all the wealth we carry across the Great Erg."
        },
        falcon_weight: {
          filterGroup: 'relic',
          nodeId: 12,
          inscription: "Tally marks on the base, and an empty place for a twin.",
          hermesNote: () => {
            const owned = getOwnedRelicIds();
            if (owned.includes('statue_seal')) return "So the falcon and the ibis were the keys of the stone keepers all along.";
            if (owned.includes('ibis_figure')) return "Its notches match the Brass Ibis. Both birds belong to the statues of Tower II!";
            return "Heavier than brass ought to be. It looks as if it waits for a second bird.";
          }
        },
        lamp_oil: {
          filterGroup: 'tool',
          nodeId: 12,
          inscription: "Meridian lines and star arcs around a brass belly.",
          hermesNote: () => {
            const shared = (window.GatesRoad && window.GatesRoad.flags && window.GatesRoad.flags().nightOil === 'shared') ||
              (function () { try { return JSON.parse(localStorage.getItem('order_gates_flags') || '{}').nightOil === 'shared'; } catch (e) { return false; } })();
            return shared
              ? "Half a flask, given at 02:40 to a man walking blind. His shadow clue repaid it twice."
              : "Nearly full. On a moonless road, every drop is an hour of sight.";
          }
        },
        red_cord: {
          filterGroup: 'relic',
          nodeId: 27,
          inscription: "Twelve knots, a staff apart · brass beads marked with sun and moon.",
          hermesNote: () => /"cord":true/.test(localStorage.getItem('order_desert_farewell') || '')
            ? "Thirteen knots now. The Servant tied the last one at the gates: “one for the road you have not walked.”"
            : "“Red for the road,” he said. Twelve knots a staff apart: the best measuring line in the satchel."
        },
        servant_coin: {
          filterGroup: 'relic',
          nodeId: 27,
          inscription: "Half light, half shadow, and a keyhole at the heart.",
          hermesNote: () => /"coin":true/.test(localStorage.getItem('order_desert_farewell') || '')
            ? "He prised it out of the slab and gave it back at the gates. “Never spent, only lent. One more door will ask for it.”"
            : "If fire ever rises over his tower, show this coin to whoever finds the Servant."
        },
        ibis_figure: {
          filterGroup: 'relic',
          nodeId: 23,
          inscription: "A beak like a scribe’s reed pen · three water ripples on the base.",
          hermesNote: () => getOwnedRelicIds().includes('statue_seal')
            ? "Ibis and falcon together: the stone keepers' riddle, answered."
            : "Both desert birds in one satchel. I wonder what the two stone keepers will say."
        },
        statue_seal: {
          filterGroup: 'seal',
          nodeId: 27,
          inscription: "Falcon and ibis face to face under a sun.",
          hermesNote: () => "The five cairns open the road. This one is for the ones who noticed the small things on the steps."
        },
        seal_cairn_2: {
          filterGroup: 'seal',
          nodeId: 23,
          inscription: "A monolith and its noon shadow under a bronze sun · II",
          hermesNote: () => localStorage.getItem('order_sun_monolith_completed') === 'true'
            ? "Iron scrapes on the lid: the BC Ashes tried to force it without waking the shadows, and failed."
            : "Cut to fit the second socket of the arch of Tower II."
        },
        seal_cairn_3: {
          filterGroup: 'seal',
          nodeId: 24,
          inscription: "A square spiral to a single dot · 348° NNW on the back.",
          hermesNote: () => "It lay under my own copper plate of 1998, and I never knew. The founders aimed it at 348° long before me."
        },
        tuning_pebble: {
          filterGroup: 'relic',
          nodeId: 25,
          inscription: "Lapis blue under beeswax, a gold star of eight points · ··· ——",
          hermesNote: () => localStorage.getItem('order_oracle_horizon_completed') === 'true'
            ? "Aurelia painted it with her own brush and tuned Cairn IV to sing our code. She was ahead of me all along."
            : "The paint is fresh, Silvia. Only one hand I ever knew ground lapis like this."
        },
        seal_cairn_4: {
          filterGroup: 'seal',
          nodeId: 25,
          inscription: "An arch, two singing pillars, three arcs of sound · IV",
          hermesNote: () => "Won by listening. SUN, ECHO, STONE: that is how the Order measures the world."
        },
        signal_mirror: {
          filterGroup: 'tool',
          nodeId: 26,
          inscription: "A rim of sun rays, the ◐ of the Order at the top.",
          hermesNote: () => "Someone polished it for me, Silvia. And someone on Tower II knew our code."
        },
        seal_cairn_5: {
          filterGroup: 'seal',
          nodeId: 26,
          inscription: "An arch, and eight rays meeting beneath it · V",
          hermesNote: () => "The fifth seal, Silvia. With all five, the Oracle's doors cannot stay shut."
        },
        servant_key: {
          filterGroup: 'relic',
          nodeId: 13,
          inscription: "A bow cut in a grid of five squares by five.",
          hermesNote: () => "Still warm from the fire at the well. Only someone who can read its grid deserves the door it opens."
        },
        gilded_star: {
          filterGroup: 'relic',
          nodeId: 14,
          inscription: "Gold leaf on lapis, a breath of white on every point.",
          hermesNote: () => "She painted the tips holding her breath. Keep it beside your compass, Silvia: it is yours."
        },
        watch_page: {
          filterGroup: 'relic',
          nodeId: 14,
          inscription: "October 1998, in the Servant's hand · one line under it, in mine.",
          hermesNote: () => {
            let line = '';
            try { line = { plain: 'He came down.', late: 'He came down. It took him twenty-eight years.', two: 'He came down, and he was not alone.' }[(JSON.parse(localStorage.getItem('order_desert_farewell') || '{}') || {}).book] || ''; } catch (e) {}
            return (line ? "“" + line + "” You chose it, I wrote it. " : '') + "Lay it beside my own note of that autumn, the page called “The Desert Oracle”: two men on two ridges, each writing the other down.";
          }
        },
        servant_spectacles: {
          filterGroup: 'tool',
          nodeId: 14,
          inscription: "Round wire frames · a crack across the left lens, edge to edge.",
          hermesNote: () => "Hold the cracked lens to a candle and the flame splits in two, a hair apart. He said to look twice at everything in a theatre. I mean to."
        },
        mirror_fragment_1: {
          filterGroup: 'relic',
          nodeId: 40,
          inscription: "Scratched on the back: a half-lit face.",
          hermesNote: () => "Not a speck of tarnish after all these years. This mirror tells the truth only to those who doubt the gold."
        },
        mirror_fragment_2: {
          filterGroup: 'relic',
          nodeId: 41,
          inscription: "The ghost of a city of slender towers, upside down.",
          hermesNote: () => "Tilt it to the candle and the city is still there, smoke and all."
        },
        mirror_fragment_3: {
          filterGroup: 'relic',
          nodeId: 42,
          inscription: "Curved lines along the edge · it hums when sung to backwards.",
          hermesNote: () => "Three of nine, Silvia. Each whisper brings the Mirror of Tower III closer to waking."
        },
        mirror_fragment_4: {
          filterGroup: 'relic',
          nodeId: 43,
          inscription: "A winged horse in bronze · it rang once when the last bolt slid back.",
          hermesNote: () => "Four of nine, Silvia. The mirror is almost half itself again."
        },
        lutenist_key: {
          filterGroup: 'relic',
          nodeId: 43,
          inscription: "A lute on its bow · the square end fits a clockwork arbor.",
          hermesNote: () => "Aurelia says every machine of the Order winds from the same gear. I keep it in the pocket with the pencils."
        },
        mirror_fragment_5: {
          filterGroup: 'relic',
          nodeId: 44,
          inscription: "A stair of white stone under a lamp · it was waiting under the iron curtain.",
          hermesNote: () => "Five of nine, Silvia. More than half the mirror is ours now."
        },
        brass_plumb_bob: {
          filterGroup: 'relic',
          nodeId: 44,
          inscription: "The eclipse of the Order on its belly · it always finds the floor.",
          hermesNote: () => "Hold the line still and it will tell you which way is down, even in the dark. We will need that again."
        },
        mirror_fragment_8: {
          filterGroup: 'relic',
          nodeId: 47,
          inscription: "A lamp-post with two globes, in falling snow · it waited in the base of the lantern.",
          hermesNote: () => "Eight of nine, Silvia. One more, and the mirror of Tower III is whole."
        },
        aurelia_iron_pin: {
          filterGroup: 'relic',
          nodeId: 47,
          inscription: "Forged by hand · it held the glass on the northern angle for fifty-six years.",
          hermesNote: () => "She locked the lantern with it, and the observatory had a lock just like it once. I am keeping it for the way home."
        },
        mirror_fragment_9: {
          filterGroup: 'relic',
          nodeId: 48,
          inscription: "A door under the middle arch, open, with light · laid last, by her hand.",
          hermesNote: () => "Nine of nine, Silvia. I never thought I would see that mirror whole again."
        },
        meridian_dial: {
          filterGroup: 'relic',
          nodeId: 48,
          inscription: "The brass sun of the crest · its needle stays at 354°.",
          hermesNote: () => "Almost due north, and not quite. Somebody set that needle on purpose. Keep it close."
        },
        mirror_fragment_6: {
          filterGroup: 'relic',
          nodeId: 45,
          inscription: "A fountain with snow on its rim · it was waiting under the disc of the prompter's box.",
          hermesNote: () => "Six of nine, Silvia. Two thirds of a mirror, and it is starting to look like somewhere."
        },
        twin_disc: {
          filterGroup: 'relic',
          nodeId: 45,
          inscription: "“A. · Autumn 1970” · twenty-four spokes, three openings.",
          hermesNote: () => "I engraved one disc in my life, and I gave it away. I did not know it had a sister."
        },
        mirror_fragment_7: {
          filterGroup: 'relic',
          nodeId: 46,
          inscription: "A green copper roof under snow · it waited twenty paces from the gate.",
          hermesNote: () => "Seven of nine, Silvia. Only two more pieces, and the mirror of Tower III will be whole."
        },
        feather_twin: {
          filterGroup: 'relic',
          nodeId: 46,
          inscription: "Gold, light as breath · laid across a threshold, the quill towards the chamber.",
          hermesNote: () => "Lay it beside your own feather: they are one pair. Somebody wanted us to have both."
        },
        chart_case: {
          filterGroup: 'relic',
          nodeId: 49,
          inscription: "Tin, brass caps, a strap mended twice · one side black from the fire of 1971.",
          hermesNote: () => "She will not let me carry it, Silvia. I do not blame her. I have not dared to ask what is still inside."
        },
        vow_chart: {
          filterGroup: 'relic',
          nodeId: 50,
          inscription: "Vellum, brown ink she ground herself · eight pieces, joined along their burns.",
          hermesNote: () => "I never checked her sums, Silvia, not in fifty-five years. On the terrace I finally did. She was right each time."
        },
        astrolabe: {
          filterGroup: 'relic',
          nodeId: 51,
          inscription: "Three brass rings, a frame cut in degrees, a rule on its pin · the plumb line wound round the crane.",
          hermesNote: () => "It is in your hands, Silvia. I dug it out of the ashes and mended it for ten years; Pope-E kept it one season. It was waiting for you all along."
        },
        ash_mask: {
          filterGroup: 'relic',
          nodeId: 51,
          inscription: "Blackened silver, closed eyes, no mouth · the circle cut by a line, small on the brow.",
          hermesNote: () => "He set it down face up, Silvia, as you would set down a cup you had finished with. I have looked inside it more than once."
        },
        joined_discs: {
          filterGroup: 'relic',
          nodeId: 51,
          inscription: "Bronze on bronze · twenty-four rays each · three openings, and light in all three.",
          hermesNote: () => "Her disc, over mine. I never knew she had cast one, Silvia. Fifty-five years, and she still had a secret for me."
        }
      };

      function getRelicExtra(id) {
        return RELIC_EXTRAS[id] || {
          filterGroup: 'relic',
          nodeId: null,
          inscription: 'Authentic Order artifact cataloged during the 2026 expedition.',
          hermesNote: () => 'Keep this safely stowed in the expedition satchel — every thread connects before the Vault opens.'
        };
      }

      function renderInventorySets(owned) {
        const setKeepers = document.getElementById('si-set-keepers');
        const keepersCount = document.getElementById('si-set-keepers-count');
        const keepersSub = document.getElementById('si-set-keepers-sub');
        const hasFalcon = owned.includes('falcon_weight');
        const hasIbis = owned.includes('ibis_figure');
        const hasStatue = owned.includes('statue_seal');
        const kpN = (hasFalcon ? 1 : 0) + (hasIbis ? 1 : 0);
        if (keepersCount) keepersCount.textContent = hasStatue ? 'COMPLETE' : `${kpN} / 2`;
        if (setKeepers) setKeepers.classList.toggle('is-complete', kpN === 2 || hasStatue);
        if (keepersSub) {
          keepersSub.textContent = hasStatue
            ? '✦ Two Keepers Seal earned with Falcon & Ibis'
            : kpN === 2
              ? '✦ Pair complete! Ready for the Tower II statues'
              : hasFalcon
                ? 'Falcon Weight stowed · seeks the Brass Ibis'
                : 'Falcon Weight & Brass Ibis unlock the 6th seal';
        }

        const setMirror = document.getElementById('si-set-mirror');
        const mirrorCount = document.getElementById('si-set-mirror-count');
        const mirrorOwned = ['mirror_fragment_1', 'mirror_fragment_2', 'mirror_fragment_3', 'mirror_fragment_4', 'mirror_fragment_5', 'mirror_fragment_8', 'mirror_fragment_9', 'mirror_fragment_6', 'mirror_fragment_7'].filter((id) => owned.includes(id)).length;
        if (setMirror) {
          const showMirror = mirrorOwned > 0 || localStorage.getItem('order_oracle_horizon_completed') === 'true';
          setMirror.style.display = showMirror ? '' : 'none';
          setMirror.classList.toggle('is-complete', mirrorOwned >= 9);
        }
        if (mirrorCount) mirrorCount.textContent = `${mirrorOwned} / 9`;
      }

      function applyInventoryFilterUI() {
        document.querySelectorAll('#si-filter-tabs .si-filter-btn').forEach((btn) => {
          const active = btn.dataset.filter === currentInventoryFilter;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        document.querySelectorAll('#si-items-grid .si-mc-slot.is-filled').forEach((slot) => {
          const id = slot.dataset.id;
          const group = getRelicExtra(id).filterGroup;
          const dim = currentInventoryFilter !== 'all' && group !== currentInventoryFilter;
          slot.classList.toggle('is-dimmed', dim);
        });
      }

      function syncInspectArtStates() {
        const wrap = document.getElementById('si-inspect-art-wrap');
        const btnZ = document.getElementById('btn-si-zoom');
        const btnF = document.getElementById('btn-si-flip');
        const faceBadge = document.getElementById('si-face-badge');
        const revBox = document.getElementById('si-reverse-box');

        if (wrap) {
          wrap.classList.toggle('is-zoomed', isInspectZoomed);
          wrap.classList.toggle('is-flipped', isInspectFlipped);
        }
        if (btnZ) {
          btnZ.classList.toggle('active', isInspectZoomed);
          btnZ.setAttribute('aria-pressed', isInspectZoomed ? 'true' : 'false');
        }
        if (btnF) {
          btnF.classList.toggle('active', isInspectFlipped);
          btnF.setAttribute('aria-pressed', isInspectFlipped ? 'true' : 'false');
        }
        if (faceBadge) faceBadge.hidden = !isInspectFlipped;
        if (revBox) revBox.hidden = !isInspectFlipped;
      }

      function initSatchelInteractions() {
        if (satchelInteractionsWired) return;
        satchelInteractionsWired = true;

        // 3D Tilt & Specular Glint over inspection circle
        const wrap = document.getElementById('si-inspect-art-wrap');
        if (wrap) {
          wrap.addEventListener('pointermove', (e) => {
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            const r = wrap.getBoundingClientRect();
            if (!r.width || !r.height) return;
            const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
            const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
            wrap.style.setProperty('--rx', `${(-ny * 14).toFixed(2)}deg`);
            wrap.style.setProperty('--ry', `${(nx * 16).toFixed(2)}deg`);
            wrap.style.setProperty('--gx', `${((nx + 1) * 50).toFixed(1)}%`);
            wrap.style.setProperty('--gy', `${((ny + 1) * 50).toFixed(1)}%`);
          });
          wrap.addEventListener('pointerleave', () => {
            wrap.style.setProperty('--rx', '0deg');
            wrap.style.setProperty('--ry', '0deg');
            wrap.style.setProperty('--gx', '50%');
            wrap.style.setProperty('--gy', '50%');
          });
        }

        // Category Filter Tabs
        document.querySelectorAll('#si-filter-tabs .si-filter-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            currentInventoryFilter = btn.dataset.filter || 'all';
            if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
            applyInventoryFilterUI();
          });
        });

        // Examine (Zoom Loupe)
        const btnZoom = document.getElementById('btn-si-zoom');
        if (btnZoom) {
          btnZoom.addEventListener('click', () => {
            isInspectZoomed = !isInspectZoomed;
            if (sfx && sfx.playZoomLoupe) sfx.playZoomLoupe(isInspectZoomed);
            syncInspectArtStates();
          });
        }

        // Flip (Reverse Inscription)
        const btnFlip = document.getElementById('btn-si-flip');
        if (btnFlip) {
          btnFlip.addEventListener('click', () => {
            isInspectFlipped = !isInspectFlipped;
            if (sfx && sfx.playFlipRelic) sfx.playFlipRelic();
            syncInspectArtStates();
          });
        }

        // Hover set highlights
        const highlightSet = (ids, on) => {
          document.querySelectorAll('#si-items-grid .si-mc-slot.is-filled').forEach((s) => {
            if (ids.includes(s.dataset.id)) s.classList.toggle('is-set-highlight', on);
          });
        };
        const setKeepers = document.getElementById('si-set-keepers');
        if (setKeepers) {
          const keeperIds = ['falcon_weight', 'ibis_figure', 'statue_seal'];
          setKeepers.addEventListener('pointerenter', () => highlightSet(keeperIds, true));
          setKeepers.addEventListener('pointerleave', () => highlightSet(keeperIds, false));
        }

        // Modal keyboard navigation + global 'i' hotkey
        document.addEventListener('keydown', (e) => {
          const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
          if (tag === 'input' || tag === 'textarea' || tag === 'select' || (document.activeElement && document.activeElement.isContentEditable)) return;

          const modal = document.getElementById('modal-satchel-inventory');
          const isOpen = modal && modal.style.display !== 'none';

          if (!isOpen) {
            if ((e.key === 'i' || e.key === 'I') && !e.metaKey && !e.ctrlKey && !e.altKey) {
              const btnInv = document.getElementById('btn-open-inventory');
              const anyOtherModal = Array.from(document.querySelectorAll('[role="dialog"][aria-modal="true"]'))
                .some((d) => d.id !== 'modal-satchel-inventory' && getComputedStyle(d).display !== 'none');
              if (btnInv && btnInv.style.display !== 'none' && !anyOtherModal) {
                e.preventDefault();
                openSatchelInventoryModal();
              }
            }
            return;
          }

          if (e.key === 'i' || e.key === 'I') {
            e.preventDefault();
            closeSatchelInventoryModal();
            return;
          }
          if (e.key === 'f' || e.key === 'F') {
            e.preventDefault();
            if (btnFlip) btnFlip.click();
            return;
          }
          if (e.key === 'z' || e.key === 'Z') {
            e.preventDefault();
            if (btnZoom) btnZoom.click();
            return;
          }
          if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;

          const owned = getOwnedRelicIds();
          if (!owned.length) return;
          let idx = Math.max(0, owned.indexOf(selectedInventoryItemId));
          if (e.key === 'ArrowRight') idx = (idx + 1) % owned.length;
          else if (e.key === 'ArrowLeft') idx = (idx - 1 + owned.length) % owned.length;
          else if (e.key === 'ArrowDown') idx = idx + 4 < owned.length ? idx + 4 : idx;
          else if (e.key === 'ArrowUp') idx = idx - 4 >= 0 ? idx - 4 : idx;

          e.preventDefault();
          const targetId = owned[idx];
          inspectInventoryItem(targetId, { playFoley: true });
          const slotEl = document.querySelector(`#si-items-grid .si-mc-slot[data-id="${targetId}"]`);
          if (slotEl) slotEl.focus({ preventScroll: true });
        });
      }

      let inventoryScrollLocked = false;
      let inventoryScrollLockY = 0;
      function lockInventoryScroll(on) {
        const root = document.documentElement, body = document.body;
        if (!root || !body) return;
        if (on) {
          if (inventoryScrollLocked) return;
          inventoryScrollLocked = true;
          inventoryScrollLockY = window.scrollY || window.pageYOffset || 0;
          root.style.overflow = 'hidden';
          body.style.overflow = 'hidden';
          body.style.position = 'fixed';
          body.style.top = '-' + inventoryScrollLockY + 'px';
          body.style.left = '0';
          body.style.right = '0';
          body.style.width = '100%';
        } else {
          if (!inventoryScrollLocked) return;
          inventoryScrollLocked = false;
          root.style.overflow = '';
          body.style.overflow = '';
          body.style.position = '';
          body.style.top = '';
          body.style.left = '';
          body.style.right = '';
          body.style.width = '';
          window.scrollTo(0, inventoryScrollLockY || 0);
        }
      }
      function stopInventoryScroll(e) {
        const bodyEl = document.querySelector('#modal-satchel-inventory .satchel-inventory-body');
        if (bodyEl && bodyEl.contains(e.target) && bodyEl.scrollHeight > bodyEl.clientHeight + 1) {
          if (e.type === 'wheel') {
            const atTop = bodyEl.scrollTop <= 0 && e.deltaY < 0;
            const atBottom = bodyEl.scrollTop + bodyEl.clientHeight >= bodyEl.scrollHeight - 1 && e.deltaY > 0;
            if (atTop || atBottom) e.preventDefault();
          }
          e.stopPropagation();
          return;
        }
        e.preventDefault();
        e.stopPropagation();
      }

      function openSatchelInventoryModal(selectId) {
        const modal = document.getElementById('modal-satchel-inventory');
        if (!modal) return;
        initSatchelInteractions();
        currentInventoryFilter = 'all';
        isInspectZoomed = false;
        isInspectFlipped = false;
        if (selectId) selectedInventoryItemId = selectId;
        renderSatchelInventory();
        modal.style.display = 'flex';
        lockInventoryScroll(true);
        modal.addEventListener('wheel', stopInventoryScroll, { passive: false });
        modal.addEventListener('touchmove', stopInventoryScroll, { passive: false });
        const closeBtn = document.getElementById('btn-close-inventory');
        if (closeBtn) closeBtn.focus({ preventScroll: true });
        if (sfx && sfx.playSatchelOpen) sfx.playSatchelOpen();
        else if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
      }

      function closeSatchelInventoryModal() {
        const modal = document.getElementById('modal-satchel-inventory');
        if (!modal) return;
        modal.removeEventListener('wheel', stopInventoryScroll);
        modal.removeEventListener('touchmove', stopInventoryScroll);
        modal.style.display = 'none';
        lockInventoryScroll(false);
        if (sfx && sfx.playSatchelClose) sfx.playSatchelClose();
        else if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
      }

      function inspectInventoryItem(id, opts) {
        opts = opts || {};
        if (selectedInventoryItemId !== id) {
          isInspectFlipped = false;
          isInspectZoomed = false;
        }
        selectedInventoryItemId = id;
        const relic = SATCHEL_RELICS[id];
        if (!relic) return;

        const img = document.getElementById('si-inspect-img');
        const cat = document.getElementById('si-inspect-category');
        const title = document.getElementById('si-inspect-title');
        const origin = document.getElementById('si-inspect-origin');
        const desc = document.getElementById('si-inspect-desc');
        const revText = document.getElementById('si-reverse-text');
        const hermesEl = document.getElementById('si-hermes-note');

        const isSharedOil = id === 'lamp_oil' && (
          (window.GatesRoad && window.GatesRoad.flags && window.GatesRoad.flags().nightOil === 'shared') ||
          (function () { try { return JSON.parse(localStorage.getItem('order_gates_flags') || '{}').nightOil === 'shared'; } catch (e) { return false; } })()
        );

        if (img) img.src = relic.image;
        if (cat) cat.textContent = relic.category;
        if (title) title.textContent = relic.name;
        if (origin) origin.textContent = relic.origin;
        if (desc) desc.textContent = relic.lore;

        const extra = getRelicExtra(id);
        if (revText) revText.textContent = extra.inscription;
        if (hermesEl) hermesEl.textContent = typeof extra.hermesNote === 'function' ? extra.hermesNote() : String(extra.hermesNote || '');

        syncInspectArtStates();

        if (!opts.silent) {
          markRelicSeen(id);
        }

        document.querySelectorAll('#si-items-grid .si-mc-slot').forEach(slot => {
          const isMatch = slot.dataset.id === id;
          slot.classList.toggle('active', isMatch);
          if (isMatch && !opts.silent) {
            const pip = slot.querySelector('.si-new-pip');
            if (pip) pip.remove();
          }
        });

        if (opts.playFoley && sfx && sfx.playRelicFoley) {
          sfx.playRelicFoley(id, isSharedOil);
        }
      }

      function renderSatchelInventory() {
        const grid = document.getElementById('si-items-grid');
        const countPill = document.getElementById('si-count-pill');
        if (!grid) return;
        grid.innerHTML = '';

        const owned = getOwnedRelicIds();
        const unseen = getUnseenRelics();
        const TOTAL_SLOTS = Math.max(24, Math.ceil(owned.length / 4) * 4);   // base 4x6 satchel, grows if expedition exceeds 24
        if (countPill) countPill.textContent = `${owned.length} / ${TOTAL_SLOTS} SLOTS`;

        if (!owned.includes(selectedInventoryItemId) && owned.length > 0) {
          selectedInventoryItemId = owned[0];
        }

        for (let i = 0; i < TOTAL_SLOTS; i++) {
          const isFilled = i < owned.length && SATCHEL_RELICS[owned[i]];
          const slot = document.createElement(isFilled ? 'button' : 'div');
          slot.className = 'si-mc-slot';

          if (isFilled) {
            const id = owned[i];
            const relic = SATCHEL_RELICS[id];
            slot.type = 'button';
            slot.classList.add('is-filled');
            if (id === selectedInventoryItemId) slot.classList.add('active');
            slot.dataset.id = id;
            slot.title = `${relic.name} · ${relic.category}`;
            slot.setAttribute('aria-label', relic.name);
            slot.innerHTML = `<img src="${relic.image}" alt="${relic.name}" class="si-mc-thumb">` +
              (unseen.includes(id) && id !== selectedInventoryItemId ? '<span class="si-new-pip" aria-hidden="true">NEW</span>' : '');
            slot.addEventListener('click', () => inspectInventoryItem(id, { playFoley: true }));
          } else {
            slot.classList.add('is-empty');
            slot.title = 'Empty Slot';
            slot.setAttribute('aria-label', 'Empty slot');
            slot.innerHTML = `<span class="si-mc-empty-mark"></span>`;
          }

          grid.appendChild(slot);
        }

        renderInventorySets(owned);
        applyInventoryFilterUI();

        if (selectedInventoryItemId && SATCHEL_RELICS[selectedInventoryItemId]) {
          inspectInventoryItem(selectedInventoryItemId, { silent: true });
        }
      }

      window.openItemAcquiredModal = openItemAcquiredModal;
      window.closeItemAcquiredModal = closeItemAcquiredModal;
      window.openSatchelInventoryModal = openSatchelInventoryModal;
      window.closeSatchelInventoryModal = closeSatchelInventoryModal;
      window.addRelicToInventory = addRelicToInventory;
      window.getOwnedRelicIds = getOwnedRelicIds;
      window.getRelicCard = (id) => SATCHEL_RELICS[id] || null;
      window.getSelectedRelicId = () => selectedInventoryItemId;
      window.updateInventoryBadge = updateInventoryBadge;
      window.SATCHEL_RELICS = SATCHEL_RELICS;
      initSatchelInteractions();

      function getHermesFinalForWatchtower() {
        const item = getSatchelExpeditionItem();
        let fireDetails = "I found dry cedar wood in the corner and lit a spark in the fireplace. The hearth is glowing warm, casting light across an old wooden table.";
        if (item) {
          if (item.id === 'flint_tinder') {
            fireDetails = "Using that dry juniper root and the 1998 flint we recovered from the canyon bed, I struck a spark in the fireplace. The hearth is roaring warm, filling the room with the fragrant scent of cedar and juniper smoke.";
          } else if (item.id === 'surveyor_compass') {
            fireDetails = "I found dry cedar wood in the corner and lit a spark in the fireplace. On the wooden table, I set down that brass surveyor's compass from 1998—its needle is humming with the ancient magnetic lines of the desert.";
          } else if (item.id === 'spyglass_lens') {
            fireDetails = "I found dry cedar wood in the corner and lit a spark in the fireplace. Under the glow of the flames, I examined the raider's scorched lens from the bluff—its optical curvature is ground specifically to track our stars!";
          }
        }
        return `Silvia... the door is barred shut! The wind is howling outside, but inside these thick stone walls, the air is completely calm.\n\n${fireDetails}\n\nWe did it, Silvia. We crossed the threshold into the desert together. The storm outside is tearing at the rock face, and neither traveler nor beast can move until it breaks. Rest now by the fire. When the sandstorm calms down, we will meet at dawn to survey Wadi al-Hajar.`;
      }

      function isStormOver() {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('test_storm_lock') === '1') return false;
        return true;
      }
      window.skipStormWait = function () {
        localStorage.setItem('order_storm_tester_bypassed', 'true');
        removeShelterStormWaitBox();
        beginDawnStep(Math.max(1, dawnStep));
      };

      let shelterTimerInterval = null;

      function renderShelterStormWaitBox() {
        removeShelterStormWaitBox();
        const box = document.createElement('div');
        box.className = 'shelter-storm-wait-box';
        box.id = 'shelter-storm-wait-box';
        const isTester = (typeof isCarlesTester === 'function' && isCarlesTester()) || (typeof window.isAdminTester === 'function' && window.isAdminTester());
        const adminBtnHtml = isTester
          ? `<div style="margin-top:14px; text-align:center;"><button type="button" id="btn-admin-skip-storm" style="padding:6px 14px; background:rgba(251,191,36,0.18); border:1px solid #fbbf24; border-radius:4px; color:#fde68a; font-family:'Cinzel',serif; font-size:0.7rem; letter-spacing:0.08em; cursor:pointer; text-transform:uppercase;">⚡ Carles Tester: Skip Storm Wait ➔</button></div>`
          : '';
        box.innerHTML = `
          <div class="ssw-header">
            <span class="ssw-icon">⏳</span>
            <span class="ssw-title">WATCHTOWER VI · THE GREAT SILENCE BEFORE THE DESERT</span>
          </div>
          <p class="ssw-desc">
            ${getCartographerTitle()} is safely sheltered inside Watchtower VI by the hearth fire while the remaining red sandstorm winds subside across the outer canyons. The open waste to Wadi al-Hajar is impassable until the gale clears completely.
          </p>
          <div class="ssw-timer-row">
            <span class="ssw-timer-label">STORM SUBSIDES IN:</span>
            <div class="ssw-countdown" id="shelter-storm-countdown">
              <span class="ssw-cd-segment"><strong id="ssw-cd-days">00</strong><small>d</small></span>
              <span class="ssw-cd-sep">:</span>
              <span class="ssw-cd-segment"><strong id="ssw-cd-hours">00</strong><small>h</small></span>
              <span class="ssw-cd-sep">:</span>
              <span class="ssw-cd-segment"><strong id="ssw-cd-mins">00</strong><small>m</small></span>
              <span class="ssw-cd-sep">:</span>
              <span class="ssw-cd-segment"><strong id="ssw-cd-secs">00</strong><small>s</small></span>
            </div>
          </div>
          <div class="ssw-subtext">Wadi al-Hajar & The Dry Riverbed unlock Sunday, October 18 at 14:00 CEST.</div>
          ${adminBtnHtml}
        `;
        const adminBtn = box.querySelector('#btn-admin-skip-storm');
        if (adminBtn) {
          adminBtn.addEventListener('click', () => {
            localStorage.setItem('order_storm_tester_bypassed', 'true');
            if (shelterTimerInterval) clearInterval(shelterTimerInterval);
            removeShelterStormWaitBox();
            beginDawnStep(Math.max(1, dawnStep));
          });
        }
        box.dataset.chapter = String(wireChapterIdx);
        wireMessagesStream.appendChild(box);
        wireScrollEnd(wireMessagesStream);

        function updateShelterCountdown() {
          const target = typeof window.getStormTargetTime === 'function' ? window.getStormTargetTime() : (window.SUNDAY_OCT_18_2026_2PM || 1792324800000);
          const diff = Math.max(0, target - Date.now());

          if (diff <= 0) {
            clearInterval(shelterTimerInterval);
            removeShelterStormWaitBox();
            if (sfx && typeof sfx.playCelestialChime === 'function') sfx.playCelestialChime();
            appendWireMessage('SYSTEM TELEMETRY', '✦ THE CATACLYSMIC SANDSTORM HAS SUBSIDED · WADI AL-HAJAR UNLOCKED ✦', true, false, null, null, { type: 'dawn', step: 1 });
            if (typeof window.SandstormLockdown === 'object' && window.SandstormLockdown.deactivate) {
              window.SandstormLockdown.deactivate();
            }
            beginDawnStep(Math.max(1, dawnStep));
            return;
          }

          const totalSecs = Math.floor(diff / 1000);
          const d = Math.floor(totalSecs / 86400);
          const h = Math.floor((totalSecs % 86400) / 3600);
          const m = Math.floor((totalSecs % 3600) / 60);
          const s = totalSecs % 60;

          const dEl = document.getElementById('ssw-cd-days');
          const hEl = document.getElementById('ssw-cd-hours');
          const mEl = document.getElementById('ssw-cd-mins');
          const sEl = document.getElementById('ssw-cd-secs');

          if (dEl) dEl.textContent = String(d).padStart(2, '0');
          if (hEl) hEl.textContent = String(h).padStart(2, '0');
          if (mEl) mEl.textContent = String(m).padStart(2, '0');
          if (sEl) sEl.textContent = String(s).padStart(2, '0');
        }

        updateShelterCountdown();
        if (shelterTimerInterval) clearInterval(shelterTimerInterval);
        shelterTimerInterval = setInterval(updateShelterCountdown, 1000);
      }

      function removeShelterStormWaitBox() {
        if (shelterTimerInterval) {
          clearInterval(shelterTimerInterval);
          shelterTimerInterval = null;
        }
        const existing = document.getElementById('shelter-storm-wait-box');
        if (existing) existing.remove();
      }

      // Typing indicator: a bubble inside the conversation, with a little telegraph key
      function showTyping(show = true) {
        document.querySelectorAll('.chat-typing-wrap').forEach((el) => el.remove());
        if (messengerTypingBar) messengerTypingBar.style.display = 'none';
        const stream = currentWireTab === 'inquiries' ? wireInquiriesStream : wireMessagesStream;
        const coilOn = !!(show && stream && document.body.getAttribute('data-active-view') === 'view-field-wire' && !window.__wireFast);
        if (sfx && typeof sfx.playCoilHum === 'function') { try { sfx.playCoilHum(coilOn); } catch (e) {} }
        if (!show || !stream) return;
        const wrap = document.createElement('div');
        wrap.className = 'chat-bubble-wrap incoming chat-typing-wrap';
        wrap.dataset.chapter = String(wireChapterIdx);
        wrap.innerHTML = `
          <div class="chat-sender-name">${getCartographerTitle()}</div>
          <div class="chat-bubble">
            <span class="typing-key" aria-hidden="true">📟</span>
            <span class="typing-dots"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></span>
            <span class="typing-label">operating the telegraph coils</span>
          </div>
        `;
        stream.appendChild(wrap);
        wireScrollEnd(stream);
      }

      function noteNewMessage() {}

      // Telegraph sounds on/off (remembered)
      const btnWireSound = document.getElementById('btn-wire-sound');
      function applyChatSoundState() {
        const on = !window.hubChatMuted;
        if (btnWireSound) {
          btnWireSound.setAttribute('aria-pressed', on ? 'true' : 'false');
          btnWireSound.setAttribute('title', on ? 'Telegraph sounds: on' : 'Telegraph sounds: off');
          const icon = btnWireSound.querySelector('span');
          if (icon) icon.textContent = on ? '🔊' : '🔇';
        }
      }
      // The chat's own sound switch is gone (the speaker of the Hub, in the corner, mutes everything): the chat is never muted, and an old “off” is forgotten
      window.hubChatMuted = false;
      try { localStorage.removeItem('order_chat_sound'); } catch (e) {}
      applyChatSoundState();
      if (btnWireSound) {
        btnWireSound.addEventListener('click', () => {
          window.hubChatMuted = !window.hubChatMuted;
          try { localStorage.setItem('order_chat_sound', window.hubChatMuted ? 'off' : 'on'); } catch (e) {}
          applyChatSoundState();
          if (!window.hubChatMuted && sfx) sfx.playMechanicalClick();
        });
      }

      // Divider between camps in the expedition thread
      // The look of the chat follows the story: where Hermes is and what time of day it is for him (dawn, noon, dusk, night, the fire of
      // Tower II in flames, the lamp of Tower III). Only a colour and a light; the chapters before the Monolith keep the dawn.
      function wireMoodFor(step) {
        if (step < 5) return 'dawn';
        if (step <= 8) return 'noon';
        const t = { 9: 'night', 10: 'night', 11: 'dusk', 12: 'dusk', 13: 'dawn', 14: 'noon', 15: 'night', 16: 'dawn', 17: 'dusk', 18: 'night', 19: 'dawn', 20: 'dawn', 21: 'dusk', 22: 'night', 23: 'noon', 24: 'dusk',
          25: 'noon', 26: 'noon', 27: 'fire', 28: 'fire', 29: 'dawn', 30: 'dawn', 31: 'noon', 32: 'noon', 33: 'dawn', 34: 'night' };
        if (t[step]) return t[step];
        // Tower III: every room lends the chat its own light (hub/css/stage-frame.css)
        if (step >= 45 && step <= 68) return ['velvet', 'ropes', 'linen', 'glass', 'prism', 'limelight'][Math.floor((step - 45) / 4)];
        if (step >= 69 && step <= 84) return 'night';   // Tower I: snow and stars
        return 'lamp';
      }
      function applyWireMood() {
        const win = document.querySelector('.messenger-app-window');
        if (!win) return;
        const mood = wireMoodFor(wireCurrentStep);
        // Tower III dresses the whole window as its own house: velvet and silver (hub/css/stage-theme.css)
        win.classList.toggle('is-stage-wire', wireCurrentStep >= 34 && wireCurrentStep <= 68);
        if (win.dataset.mood !== mood) {
          const fx = document.getElementById('wire-mood-fx');
          if (fx && !window.__wireFast && win.dataset.mood) {   // the light changes slowly: a fade out and in
            fx.classList.add('is-shifting');
            setTimeout(() => { win.dataset.mood = mood; fx.classList.remove('is-shifting'); updateWireLiveTelemetryUI(); }, 650);
          } else {
            win.dataset.mood = mood;
          }
        }
        if (typeof updateWireLiveTelemetryUI === 'function') updateWireLiveTelemetryUI();
      }
      // The expedition is told in chapters, one for each place Hermes goes to (a mission and its debrief). The chat shows the
      // chapter we are in; the earlier ones are one click away. A divider is always drawn; one that starts a chapter is bigger.
      const WIRE_CHAPTER_ZERO = 'The Red Storm · The Salt Road and the Four Wells';
      // Desert Path in three chapters, Stage Path in two (the Operator's division, 15 Nov 2026). The key is the first wire step of the chapter.
      const WIRE_CHAPTERS = { 9: 'The Five Cairns · Seals of the Sun', 25: 'Tower II in Flames · The Oracle', 33: 'The Mirror Sanctuary · Tower III', 41: 'The Whispering Gallery',
        49: 'The Machinery of the Stage', 57: 'The Hall of Glass', 65: 'The Mirror Speaker', 69: 'Back to the Peaks · Tower I', 83: 'The Fourth Door · The Vault' };
      let wireChapterList = [{ name: WIRE_CHAPTER_ZERO }], wireChapterIdx = 0, wireFirstChapter = 0, wireMilestoneFilter = 'all';
      function resetWireChapters() { wireChapterList = [{ name: WIRE_CHAPTER_ZERO }]; wireChapterIdx = 0; wireFirstChapter = 0; }
      // The card that closes a chapter: what Hermes brought back, how it ended, and what Silvia chose. It opens the next chapter (so it is
      // the first thing she sees there), before the divider. Keyed by the index of the chapter it closes.
      const WIRE_CHAPTER_CARDS = {
        0: { prize: 'The Al-Qibla bearing · the water of Camp VIII', note: 'The storm, the salt and a mirage of four wells: the real spring was under the falcon.' },
        1: { prize: 'The Seals of Cairns II, III, IV and V', note: 'Seven noons, eight arches, a singing bridge and a ray of midsummer, and then the smoke.', relics: ['seal_cairn_2', 'seal_cairn_3', 'seal_cairn_4', 'seal_cairn_5'] },
        2: { prize: 'The first truth: the WHEN', note: 'The Oracle was Aurelia, alive since 1971.', relics: ['servant_key', 'gilded_star'] },
        3: { prize: 'Fragments I and II of the mirror', note: 'The wall of masks and the city on the dark wall.', relics: ['mirror_fragment_1', 'mirror_fragment_2'] },
        4: { prize: 'Fragments III and IV of the mirror', note: 'A tune heard backwards in the gallery, and three musicians who played it on their pins.', relics: ['mirror_fragment_3', 'mirror_fragment_4', 'lutenist_key'] },
        5: { prize: 'Fragments V and VI · the Twin Disc', note: 'An iron curtain raised against the clock, and a vow the shadows spoke: ALWAYS.', relics: ['mirror_fragment_5', 'brass_plumb_bob', 'mirror_fragment_6', 'twin_disc'] },
        6: { prize: 'Fragments VII and VIII of the mirror', note: 'Twenty paces through the glass behind a man who never turned, and a lantern turned north.', relics: ['mirror_fragment_7', 'feather_twin', 'mirror_fragment_8', 'aurelia_iron_pin'] },
        7: { prize: 'The mirror whole · the WHERE', note: 'Nine pieces set in the order they were won, and the house in the glass.', relics: ['mirror_fragment_9', 'meridian_dial'] },
        8: { prize: 'The Astrolabe', note: 'A cold dome lit by one star, a sky mended on the light table, three lines that met, and a mask set down.', relics: ['chart_case', 'vow_chart', 'astrolabe', 'ash_mask'] }
      };
      // The ceremony (hub/js/wire-ceremony.js) that closes a chapter waits at the end of it, for the new chapters from Tower II on.
      const WIRE_CLOSED_KEY = 'order_wire_chapters_closed';
      function wireClosedList() { try { const l = JSON.parse(localStorage.getItem(WIRE_CLOSED_KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
      function wireChapterClosed(step) { return wireClosedList().indexOf(step) >= 0; }
      // the tester's rewind: what was decided from `step` on is forgotten (her answers in the chat, the chapters she closed, the events on the road)
      function wireForgetFrom(step) {
        try { localStorage.setItem(WIRE_CLOSED_KEY, JSON.stringify(wireClosedList().filter((x) => x <= step))); } catch (e) {}
        try { localStorage.setItem(WIRE_RESTS_KEY, JSON.stringify(wireRestList().filter((x) => x < step))); } catch (e) {}
        try { const a = wireAsks(); Object.keys(a).forEach((k) => { if (parseInt(k, 10) >= step) delete a[k]; }); localStorage.setItem(WIRE_ASKS_KEY, JSON.stringify(a)); } catch (e) {}
        try { const m = marchEvState(); Object.keys(m).forEach((k) => { if (parseInt(k, 10) >= step) delete m[k]; }); marchEvSave(m); } catch (e) {}
      }
      // The rests between two talks with no station between them (see wireRestHold): which ones she has waited through
      const WIRE_RESTS = {
        12: { title: 'Night under the Sun Monolith · Hermes Sleeps', desc: 'He is asleep at the foot of the Monolith, with the Seal of Cairn II under his head. He will wire you at first light, before he walks down to the Sandstone Labyrinth.', button: '☾ Wait for first light ➔' },
        20: { title: 'Between the Singing Pillars · Hermes Rests Through the Heat', desc: 'He is asleep in the shade of the pillars of Cairn IV, with the brass box under his head. He will wire you at dusk, before he sets out for the Arch of the Solstice.', button: '☀ Wait for dusk ➔' }
      };
      const WIRE_RESTS_KEY = 'order_wire_rests';
      function wireRestList() { try { const l = JSON.parse(localStorage.getItem(WIRE_RESTS_KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
      function wireRested(step) { return wireRestList().indexOf(step) >= 0; }
      function wireRest(step) { const l = wireRestList(); if (l.indexOf(step) < 0) { l.push(step); try { localStorage.setItem(WIRE_RESTS_KEY, JSON.stringify(l)); } catch (e) {} } }
      function wireCloseChapter(step) { const l = wireClosedList(); if (l.indexOf(step) < 0) { l.push(step); try { localStorage.setItem(WIRE_CLOSED_KEY, JSON.stringify(l)); } catch (e) {} } }
      // what the chapter that ends before `step` holds: her choices in it (one for each station) and the relics it gave
      function wireCeremonyContext(step) {
        const starts = [0].concat(Object.keys(WIRE_CHAPTERS).map(Number)).sort((x, y) => x - y), at = starts.indexOf(step), from = starts[at - 1] || 0, picks = [];
        for (let st = from; st < step; st++) {
          const c = EXPEDITION_THREAD[st] && EXPEDITION_THREAD[st].choices, i = wireHistory[st];
          if (c && typeof i === 'number' && c[i] && st >= 10) picks.push(String(c[i].text).replace(/<[^>]*>/g, '').replace(/[“”]/g, '').replace(/\s+/g, ' ').trim().slice(0, 90));
        }
        const card = WIRE_CHAPTER_CARDS[at - 1] || {};
        return { picks: picks.slice(-4), relics: (card.relics || []).filter((id) => getOwnedRelicIds().includes(id)) };
      }
      const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
      function wireChapterCard(prevIdx) {
        const prev = wireChapterList[prevIdx], data = prev && WIRE_CHAPTER_CARDS[prevIdx];
        if (!prev || !data) return null;
        const from = prev.step || 0, nextStart = (wireChapterList[prevIdx + 1] || {}).step || (from + 4), picks = [];
        for (let st = Math.max(from, 10); st < nextStart; st++) {
          const c = EXPEDITION_THREAD[st] && EXPEDITION_THREAD[st].choices, i = wireHistory[st];
          if (c && typeof i === 'number' && c[i]) {
            let t = String(c[i].text).replace(/<[^>]*>/g, '').replace(/[“”]/g, '').replace(/\s+/g, ' ').trim();
            if (t.length > 84) t = t.slice(0, 84).replace(/\s+\S*$/, '') + '…';
            picks.push(t);
          }
        }
        const card = document.createElement('div');
        card.className = 'wire-chapter-card';
        if (picks.length > 4) picks.splice(0, picks.length - 4);
        const num = ROMAN[prevIdx + 1] || String(prevIdx + 1);
        card.innerHTML = '<svg class="wcc-seal" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" stroke-width="0.6" stroke-dasharray="1.2 2.6"/>' +
          '<circle cx="50" cy="50" r="31" fill="none" stroke="currentColor" stroke-width="1"/><path d="M50 19 A31 31 0 0 1 50 81 Z" fill="currentColor" opacity="0.28"/><text x="50" y="57" text-anchor="middle" font-size="19" font-family="Cinzel, serif" fill="currentColor">' + num + '</text></svg>' +
          '<div class="wcc-body"><div class="wcc-kicker">CHAPTER ' + num + ' · COMPLETE</div><div class="wcc-title"></div><div class="wcc-prize"></div><div class="wcc-note"></div>' + (picks.length ? '<div class="wcc-choices-title">Your choices</div><ul class="wcc-choices"></ul>' : '') + '</div>';
        card.querySelector('.wcc-title').textContent = prev.name;
        card.querySelector('.wcc-prize').textContent = '✦ ' + data.prize;
        card.querySelector('.wcc-note').textContent = data.note;
        const ul = card.querySelector('.wcc-choices');
        if (ul) picks.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
        return card;
      }
      function appendWireDivider(text, step) {
        if (!wireMessagesStream) return;
        const pill = document.createElement('div');
        pill.className = 'messenger-date-pill';
        pill.textContent = text;
        let carded = false;
        if (step != null && WIRE_CHAPTERS[step]) {
          wireChapterList.push({ name: WIRE_CHAPTERS[step], step });
          wireChapterIdx = wireChapterList.length - 1;
          const card = wireChapterIdx >= 1 ? wireChapterCard(wireChapterIdx - 1) : null;
          if (card) {
            card.dataset.chapter = String(wireChapterIdx);
            wireMessagesStream.appendChild(card);
            carded = true;
            if (!wireMessagesStream.classList.contains('is-restoring')) {
              card.classList.add('is-new');
              if (sfx && typeof sfx.playWaxSealStamp === 'function') { try { sfx.playWaxSealStamp(); } catch (e) {} }
            }
          }
          pill.classList.add('wire-chapter-start');
          pill.dataset.kicker = 'CHAPTER ' + (ROMAN[wireChapterIdx + 1] || (wireChapterIdx + 1)) + ' · ' + WIRE_CHAPTERS[step];
          if (!wireMessagesStream.classList.contains('is-restoring')) wireFirstChapter = wireChapterIdx;   // a chapter that opens now is the one on screen
        }
        pill.dataset.chapter = String(wireChapterIdx);
        if (wireRead && wireRead[wireChapterIdx] == null && !wireMessagesStream.classList.contains('is-restoring')) wireRead[wireChapterIdx] = 0;   // a chapter that opens now: its messages are unread until she sees them
        wireMessagesStream.appendChild(pill);
        if (!wireMessagesStream.classList.contains('is-restoring')) applyWireChapters();
        return carded;
      }
      // whatever lands in the stream belongs to the chapter in course
      if (wireMessagesStream && window.MutationObserver) {
        new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => {
          if (n.nodeType !== 1 || n.dataset.chapter != null || n.id === 'wire-earlier-card') return;
          n.dataset.chapter = String(wireChapterIdx);
          if (wireChapterIdx < wireFirstChapter && !window.__wireAllChapters) n.hidden = true;
        }))).observe(wireMessagesStream, { childList: true });
      }
      function applyWireChapters() {
        const strip = document.getElementById('wire-chapter-strip');
        if (!wireMessagesStream) return;
        const all = !!window.__wireAllChapters, first = all ? 0 : Math.min(wireFirstChapter, wireChapterIdx);
        Array.prototype.forEach.call(wireMessagesStream.children, (n) => {
          if (n.id === 'wire-earlier-card') return;
          n.hidden = n.dataset.chapter != null && parseInt(n.dataset.chapter, 10) < first;
        });
        const old = document.getElementById('wire-earlier-card');
        if (old) old.remove();
        const cur = wireChapterList[wireChapterIdx] || wireChapterList[0];
        if (first > 0) {
          const prev = wireChapterList[first - 1], card = document.createElement('button');
          card.type = 'button'; card.id = 'wire-earlier-card'; card.className = 'wire-earlier-card';
          card.innerHTML = '↑ Earlier chapter' + (wireNew[first - 1] != null ? ' · <b class="wire-new-dot">● new</b>' : '') + '<small>' + prev.name + '</small>';
          card.addEventListener('click', () => showEarlierWireChapter());
          wireMessagesStream.insertBefore(card, wireMessagesStream.firstChild);
        }
        if (strip) {
          strip.hidden = currentWireTab === 'inquiries';
          const num = document.getElementById('wcs-num'), tot = document.getElementById('wcs-total'), nm = document.getElementById('wcs-name'), btn = document.getElementById('btn-wire-earlier');
          if (num) num.textContent = String(first + 1);
          if (tot) tot.textContent = String(wireChapterIdx + 1);
          if (nm) nm.textContent = (wireChapterList[first] || cur).name;
          const tag = document.getElementById('wcs-new');
          if (tag) tag.hidden = wireNew[first] == null;
          const earlierNew = Object.keys(wireNew).some((k) => parseInt(k, 10) < first);
          if (btn) { btn.hidden = first <= 0; btn.onclick = () => showEarlierWireChapter(); btn.classList.toggle('has-new', earlierNew); btn.textContent = earlierNew ? '↑ Earlier chapters · ● new' : '↑ Earlier chapters'; }
        }
        if (typeof renderWireChapterPopover === 'function') renderWireChapterPopover();
        if (typeof applyWireMilestoneFilter === 'function') applyWireMilestoneFilter();
        if (typeof updateWireBackPresentBtn === 'function') updateWireBackPresentBtn();
      }
      function showEarlierWireChapter() {
        if (wireFirstChapter <= 0) return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        wireFirstChapter = Math.min(wireFirstChapter, wireChapterIdx) - 1;
        applyWireChapters();
        wireJumpTo(wireMessagesStream.querySelector('.wire-chapter-start:not([hidden])') || wireMessagesStream.firstElementChild);
      }
      // What she has read: for each chapter, how many of Hermes's messages she has seen with the chat open. A chapter with more
      // messages than that gets a “NEW” tag in the strip and a “New messages” line where the unread ones begin. The first time
      // (no record yet) everything already there counts as read.
      const WIRE_READ_KEY = 'order_wire_read2';   // (the chapters were re-divided on 15 Nov 2026: the old counts mean nothing now)
      let wireRead = null, wireNew = {};
      try { wireRead = JSON.parse(localStorage.getItem(WIRE_READ_KEY) || 'null'); } catch (e) { wireRead = null; }
      const wireIncoming = (ch) => (wireMessagesStream ? wireMessagesStream.querySelectorAll('.chat-bubble-wrap.incoming:not(.chat-typing-wrap)[data-chapter="' + ch + '"]') : []);
      function wireWatching() { return document.body.getAttribute('data-active-view') === 'view-field-wire' && currentWireTab === 'expedition' && !document.hidden; }
      function saveWireRead() { try { localStorage.setItem(WIRE_READ_KEY, JSON.stringify(wireRead)); } catch (e) {} }
      // chapters on screen are read; called as messages arrive and when the chat is opened or comes back to the front
      function markWireSeen() {
        if (!wireWatching() || !wireRead || (wireMessagesStream && wireMessagesStream.classList.contains('is-restoring'))) return;   // not while the history is being drawn
        let changed = false;
        for (let i = Math.min(wireFirstChapter, wireChapterIdx); i <= wireChapterIdx; i++) {
          const n = wireIncoming(i).length;
          if ((wireRead[i] || 0) !== n) { wireRead[i] = n; changed = true; }
        }
        if (changed) saveWireRead();
      }
      // at the end of a history render: what is new since she last looked
      function wireFindUnread() {
        const old = document.getElementById('wire-new-marker');
        if (old) old.remove();
        wireNew = {};
        const counts = [];
        for (let i = 0; i <= wireChapterIdx; i++) counts.push(wireIncoming(i).length);
        if (!wireRead) wireRead = {};
        let learnt = false;
        counts.forEach((n, i) => {
          if (wireRead[i] == null) { wireRead[i] = n; learnt = true; }   // a chapter nobody has recorded yet (the first time, or before this existed): all of it counts as read
          else if (n > wireRead[i]) wireNew[i] = wireRead[i];
        });
        if (learnt) saveWireRead();
        const cur = wireNew[wireChapterIdx];
        if ((cur > 0 || (cur === 0 && wireNewsJump)) && !window.__wireAllChapters) {   // part of this chapter was read (or she was sent here to read it): a line where the new messages begin
          const first = wireIncoming(wireChapterIdx)[cur];
          if (first) {
            const mk = document.createElement('div');
            mk.id = 'wire-new-marker'; mk.className = 'wire-new-marker'; mk.dataset.chapter = String(wireChapterIdx);
            mk.innerHTML = '<span>New messages</span>';
            wireMessagesStream.insertBefore(mk, first);
          }
        }
      }
      document.addEventListener('visibilitychange', () => { if (!document.hidden) markWireSeen(); });
      window.__wireShowAllChapters = () => { window.__wireAllChapters = true; applyWireChapters(); };
      window.__wireTest = { beats: (t) => wireBeats(t), play: (t, step) => new Promise((res) => playHermesBeats(t, { type: 'expedition', step: step || 11 }, res)) };   // for scripts/audit/web_smoke.py

      // No room before its Wire (the Operator, 13-12-2026): when she presses to enter a room of Tower III (from Station 23) or of
      // Tower I that she has not won yet, and the Wire still has words for her (messages she has not seen, Hermes still speaking,
      // or the step that sends her in not reached), the Field Wire opens instead, at the first unread message. Never a trap: a room
      // won (a replay), Carles the tester, a Wire with nothing new, or a third knock on the same door at the same step goes straight
      // in. Every way into a room passes through hub/js/game-loader.js, which asks here. Under automation it stays out of the way
      // unless window.__eclipseWireGateOn is set (scripts/audit/web_smoke.py).
      let wireNewsJump = false;
      const wireGateKnocks = {};
      function wireGateWhy(node) {
        if (navigator.webdriver && !window.__eclipseWireGateOn) return '';
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return '';
        const room = STAGE_WIRE_ROOMS.concat(PEAK_WIRE_ROOMS).find((r) => r.node === +node);
        if (!room || localStorage.getItem(room.flag) === 'true') return '';
        const step = parseInt(localStorage.getItem('order_field_wire_step') || '0', 10) || 0;
        const knock = node + ':' + step;
        if ((wireGateKnocks[knock] || 0) >= 2) return '';
        if (step < room.start + 1) return 'step';
        if (wireBeatsPlaying || getMessengerUnreadCount() > 0) return 'unread';
        if (wireRead && wireMessagesStream && wireIncoming(wireChapterIdx).length > (wireRead[wireChapterIdx] || 0)) return 'unread';
        return '';
      }
      window.EclipseWireGate = {
        why: wireGateWhy,
        // true when the Wire was opened instead of the room
        stop(node) {
          const why = wireGateWhy(node);
          if (!why) return false;
          const knock = node + ':' + (parseInt(localStorage.getItem('order_field_wire_step') || '0', 10) || 0);
          wireGateKnocks[knock] = (wireGateKnocks[knock] || 0) + 1;
          wireNewsJump = true;
          try { window.activateHubView('view-field-wire'); } finally { wireNewsJump = false; }
          if (typeof window.showDesertToast === 'function') window.showDesertToast('Hermes has news before you go in.');
          return true;
        }
      };

      // The Wire is one screen tall and its conversation scrolls inside it (the Operator's choice of 17 Nov 2026, replacing the page
      // scroll): the Hub's menu is one small flick of the page away, and the reply deck folds into a thin bar while she reads back.
      const wireStream = () => (currentWireTab === 'inquiries' ? wireInquiriesStream : wireMessagesStream) || wireMessagesStream;
      function wireScrollEnd(stream, smooth = true) {
        const st = stream || wireStream();
        if (st) st.scrollTo({ top: st.scrollHeight, behavior: smooth && !window.__wireFast ? 'smooth' : 'auto' });
      }
      const wireDistEnd = (st) => { st = st || wireStream(); return st ? st.scrollHeight - st.scrollTop - st.clientHeight : 0; };
      const wireNearEnd = () => wireDistEnd() < 320;
      const wireJumpTo = (el, behavior = 'auto') => {
        const st = el && el.closest('.messenger-chat-body');
        if (st) st.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top - st.getBoundingClientRect().top + st.scrollTop - 16), behavior });
      };
      // on entering the Wire, the page settles so that the window fills the screen (the Hub's menu just above it)
      function wireFitWindow() {
        const win = document.querySelector('#view-field-wire .messenger-app-window');
        if (!win || !win.getClientRects().length) return;
        const r = win.getBoundingClientRect();
        window.scrollTo({ top: Math.max(0, r.bottom + window.scrollY - window.innerHeight + 8), behavior: 'instant' });
      }
      window.wireFitWindow = wireFitWindow;

      // ---- Improvements 1 & 3: Live Field Telemetry HUD, Signal Diagnostic Popover, Chapter Index, Milestone Filter & Back to Present ----
      const WIRE_MOOD_LABELS = { dawn: 'First Light', noon: 'High Desert Sun', dusk: 'Canyon Dusk', night: 'Starlight Watch', fire: 'Watchfire & Smoke', lamp: 'Sanctuary Oil Lamp' };
      function getWireLiveTelemetry() {
        const mood = wireMoodFor(wireCurrentStep);
        const moodLabel = WIRE_MOOD_LABELS[mood] || 'Desert Light';
        const isChasmDone = localStorage.getItem('order_whispering_chasm_completed') === 'true';
        const isPlayaDone = localStorage.getItem('order_salt_playa_completed') === 'true';
        const isLexiconDone = localStorage.getItem('order_desert_lexicon_completed') === 'true';
        const isClepsydraDone = localStorage.getItem('order_oasis_clepsydra_completed') === 'true';
        let location = 'Outer Watchtower VI · Storm Shelter';
        let icon = '📍';
        let bearing = '112° E';
        if (wireCurrentStep < 3) { location = 'Canyon Bluff · Red Sandstorm'; icon = '🌪️'; }
        else if (wireCurrentStep === 4 && dawnStep < DAWN_DONE) { location = 'Wadi al-Hajar · River Stones'; icon = '🪨'; }
        else if (wireCurrentStep === 4 && !isChasmDone) {
          location = isChasmMarchOver() ? 'The North Portal · Canyon Mouth' : 'Wadi al-Hajar → North Portal';
          icon = isChasmMarchOver() ? '📍' : '🥾'; bearing = 'South Gorge';
        } else if (wireCurrentStep === 4 && isChasmDone && !isPlayaDone) {
          location = playaMarch.over() ? 'North Edge · The Salt Playa' : 'Oasis Gate · Waiting First Light';
          icon = playaMarch.over() ? '🧂' : '⛺'; bearing = 'South Across Salt';
        } else if (wireCurrentStep === 4 && isPlayaDone && !isLexiconDone) {
          location = lexiconMarch.over() ? 'Camp VII · The Nomad Ruins' : 'Dunes → Nomad Ruins';
          icon = lexiconMarch.over() ? '📜' : '🥾'; bearing = 'South Dunes';
        } else if (wireCurrentStep >= 5 && wireCurrentStep <= 6 && !isClepsydraDone) {
          location = clepsydraMarch.started() && !clepsydraMarch.over() ? 'Great Erg → Camp VIII' : 'Camp VII · Al-Qibla Stele';
          icon = clepsydraMarch.started() && !clepsydraMarch.over() ? '🥾' : '🧭'; bearing = '14° NNE';
        } else if (wireCurrentStep >= 7 && wireCurrentStep <= 8) {
          location = wireCurrentStep === 8 && !gatesMarch.over() ? 'Camp VIII → Gates of Tower II' : 'Camp VIII · The Four Wells';
          icon = wireCurrentStep === 8 && !gatesMarch.over() ? '🥾' : '💧'; bearing = '14° NNE';
        } else if (wireCurrentStep >= 9 && wireCurrentStep <= 10) {
          location = wireCurrentStep === 10 && !monolithMarch.over() ? 'Great Erg → Sun Monolith' : (wireCurrentStep === 10 ? 'Ridge of the Sun · Cairn II' : 'Tower II · The Gates');
          icon = wireCurrentStep === 10 && !monolithMarch.over() ? '🥾' : '☀️'; bearing = 'NNE';
        } else if (wireCurrentStep >= 11 && wireCurrentStep <= 14) {
          location = wireCurrentStep <= 12 ? 'Foot of the Sun Monolith' : (labyrinthMarch.over() ? 'Sandstone Labyrinth · Cairn III' : 'Arches → Sandstone Labyrinth');
          icon = wireCurrentStep <= 12 ? '⛺' : (labyrinthMarch.over() ? '📍' : '🥾'); bearing = '168° SSE';
        } else if (wireCurrentStep >= 15 && wireCurrentStep <= 18) {
          location = wireCurrentStep <= 16 ? 'Rocks above the Hardpan' : (cairnFourMarch.over() ? 'Singing Pillars · Cairn IV' : (cairnFourMarch.progress() < 0.45 ? 'Across the Hardpan' : (cairnFourMarch.progress() < 0.6 ? 'The Natural Bridge' : 'Rocks above the Gorge')));
          icon = wireCurrentStep <= 16 ? '💤' : (cairnFourMarch.over() ? '🌬️' : '🥾'); bearing = 'South-West';
        } else if (wireCurrentStep >= 19 && wireCurrentStep <= 22) {
          location = wireCurrentStep <= 20 ? 'Shade of the Singing Pillars' : (solsticeMarch.over() ? 'Arch of the Solstice · Cairn V' : 'East → Courtyard of Rays');
          icon = wireCurrentStep <= 20 ? '☀️' : (solsticeMarch.over() ? '🔆' : '🥾'); bearing = 'Solstice Axis';
        } else if (wireCurrentStep >= 23 && wireCurrentStep <= 26) {
          location = wireCurrentStep <= 24 ? 'Arch of the Solstice · Smoke' : (steleMarch.over() ? 'Tower II Atrium · Flames' : 'Dry Bed → Tower II');
          icon = steleMarch.over() ? '🔥' : '🥾'; bearing = 'Smoke Column';
        } else if (wireCurrentStep >= 27 && wireCurrentStep <= 32) {
          location = wireCurrentStep <= 28 ? 'Tower II · Well of the Atrium' : 'Tower II · Inner Chamber';
          icon = wireCurrentStep <= 28 ? '🗝️' : '🕯️'; bearing = 'Inner Stair';
        } else if (wireCurrentStep >= 33 && wireCurrentStep <= 36) {
          location = masksMarch.over() ? 'Tower III · Gate of Masks' : 'Plateau → Tower III';
          icon = masksMarch.over() ? '🎭' : '🥾'; bearing = 'East Plateau';
        } else if (wireCurrentStep >= 37 && wireCurrentStep <= 40) {
          location = 'Tower III · Camera Obscura'; icon = '🕯️'; bearing = 'Narrow House';
        } else if (wireCurrentStep >= 41 && wireCurrentStep <= 44) {
          location = 'Tower III · Whispering Gallery'; icon = '🎶'; bearing = 'West Focus';
        } else if (wireCurrentStep >= 70) {
          // Tower I, the return: the climb up the Chasm Pass (70), then the dome (71–78), the terrace (79–82), the gorge and the Vault (83–86)
          const climbing = wireCurrentStep === 70 && !peaksMarch.over();
          location = climbing ? 'Chasm Pass → Tower I' : wireCurrentStep <= 78 ? 'Tower I · The Cold Dome' : wireCurrentStep <= 82 ? 'Tower I · The Roof Terrace' : wireCurrentStep <= 84 ? 'The Gorge · Under the First Arch' : 'The Vault of the Grand Eclipse';
          icon = climbing ? '🥾' : wireCurrentStep <= 78 ? '🔭' : wireCurrentStep <= 82 ? '🏮' : wireCurrentStep <= 84 ? '🪨' : '◐'; bearing = climbing ? 'North 354°' : 'Polaris';
        } else if (wireCurrentStep >= 45) {
          const PLACES = [['Tower III · Automaton Orchestra', '🎻', 'Under the Stage'], ['Tower III · Fly Tower', '🪢', 'The Fly Gallery'], ['Tower III · Shadow Theatre', '🏮', 'The Shadow Stage'],
            ['Tower III · Hall of Mirrors', '🪞', 'Twenty Paces East'], ['Tower III · Kaleidoscope Lantern', '🔮', 'The Northern Angle'], ['Tower III · The Great Stage', '🎭', 'The Frame']];
          const pl = PLACES[Math.min(5, Math.floor((wireCurrentStep - 45) / 4))];
          location = pl[0]; icon = pl[1]; bearing = pl[2];
        }
        const oilFlag = (window.GatesRoad && window.GatesRoad.flags && window.GatesRoad.flags().nightOil) || '';
        const oilDesc = oilFlag === 'given' ? 'Oil: Given' : oilFlag === 'shared' ? 'Oil: Half' : (localStorage.getItem('order_oasis_clepsydra_completed') === 'true' ? 'Oil: Full' : 'Water Skins');
        const frags = ['order_masks_gate_completed', 'order_camera_obscura_completed', 'order_whispering_gallery_completed', 'order_automaton_orchestra_completed', 'order_fly_tower_completed',
          'order_shadow_theatre_completed', 'order_hall_of_mirrors_completed', 'order_kaleidoscope_lantern_completed', 'order_mirror_stage_completed'].filter((k) => localStorage.getItem(k) === 'true').length;
        const pctEl = document.querySelector('.signal-val');
        const signalPct = pctEl ? pctEl.textContent : '24%';
        const freq = wireCurrentStep < 4 ? '14.2 MHz · Dust Fade' : (mood === 'fire' ? '14.2 MHz · Thermal Drift' : '14.2 MHz · Locked');
        return {
          pill: `${icon} ${location}`,
          location, bearing, moodLabel, signalPct, freq,
          satchel: `Seals ${countCairnSeals()}/5 · Mirror ${frags}/9 · ${oilDesc}`
        };
      }
      function updateWireLiveTelemetryUI() {
        const t = getWireLiveTelemetry();
        const badge = document.getElementById('messenger-live-telemetry');
        if (badge) {
          badge.textContent = t.pill;
          badge.setAttribute('title', `${t.location} · Bearing ${t.bearing} · ${t.moodLabel}`);
        }
        const pop = document.getElementById('wire-signal-popover');
        if (pop && !pop.hidden) renderWireSignalPopover(t);
      }
      function renderWireSignalPopover(t) {
        const pop = document.getElementById('wire-signal-popover');
        if (!pop) return;
        const info = t || getWireLiveTelemetry();
        pop.innerHTML = `
          <div class="wsp-grid">
            <div class="wsp-stat"><div class="wsp-kicker">CARRIER &amp; LINK</div><div class="wsp-val">${info.signalPct} · ${info.freq}</div></div>
            <div class="wsp-stat"><div class="wsp-kicker">FIELD POSITION</div><div class="wsp-val">${info.location} (${info.bearing})</div></div>
            <div class="wsp-stat"><div class="wsp-kicker">ATMOSPHERE</div><div class="wsp-val">${info.moodLabel}</div></div>
            <div class="wsp-stat"><div class="wsp-kicker">HERMES'S SATCHEL</div><div class="wsp-val">${info.satchel}</div></div>
          </div>`;
      }
      function renderWireChapterPopover() {
        const pop = document.getElementById('wire-chapter-popover');
        if (!pop) return;
        const activeFirst = window.__wireAllChapters ? 0 : Math.min(wireFirstChapter, wireChapterIdx);
        pop.innerHTML = '<div class="wcp-list">' + wireChapterList.map((ch, idx) => {
          const num = ROMAN[idx + 1] || String(idx + 1);
          const sub = (WIRE_CHAPTER_CARDS[idx] && WIRE_CHAPTER_CARDS[idx].prize) || 'Ongoing transmission';
          const isCur = idx === activeFirst;
          return `<button type="button" class="wcp-item${isCur ? ' is-active' : ''}" data-chapter-idx="${idx}">` +
            `<span class="wcp-item-kicker">CHAPTER ${num}${wireNew[idx] != null ? ' · NEW' : ''}</span>` +
            `<span class="wcp-item-title">${ch.name}</span>` +
            `<span class="wcp-item-sub">${sub}</span></button>`;
        }).join('') + '</div>';
        // the All / Clues / Relics filters live in the index (the chapter strip stays one slim line)
        const wireFilterBarEl = window.__wireFilterBar || (window.__wireFilterBar = document.getElementById('wire-milestone-filters'));
        if (wireFilterBarEl) {
          const head = document.createElement('div');
          head.className = 'wcp-filters';
          head.innerHTML = '<span class="wcp-filters-label">Highlight</span>';
          head.appendChild(wireFilterBarEl);
          pop.insertBefore(head, pop.firstChild);
        }
      }
      function closeWireHeadPopovers() {
        const sigPop = document.getElementById('wire-signal-popover'), sigBtn = document.getElementById('btn-wire-signal-meter');
        const chPop = document.getElementById('wire-chapter-popover'), chBtn = document.getElementById('btn-wire-chapter-picker');
        if (sigPop) sigPop.hidden = true;
        if (sigBtn) sigBtn.setAttribute('aria-expanded', 'false');
        if (chPop) chPop.hidden = true;
        if (chBtn) chBtn.setAttribute('aria-expanded', 'false');
      }
      function applyWireMilestoneFilter() {
        if (!wireMessagesStream) return;
        const bar = window.__wireFilterBar || document.getElementById('wire-milestone-filters');
        const pick = document.getElementById('btn-wire-chapter-picker');
        if (pick) { pick.classList.toggle('has-filter', wireMilestoneFilter !== 'all'); pick.textContent = '▾ Index' + (wireMilestoneFilter === 'clues' ? ' · Clues' : wireMilestoneFilter === 'relics' ? ' · Relics' : ''); }
        if (bar) bar.querySelectorAll('.wmf-btn').forEach((b) => {
          const on = b.getAttribute('data-wire-filter') === wireMilestoneFilter;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        Array.prototype.forEach.call(wireMessagesStream.children, (el) => {
          if (wireMilestoneFilter === 'all') { el.classList.remove('is-filter-dimmed', 'is-filter-match'); return; }
          if (el.classList.contains('messenger-date-pill') || el.id === 'wire-earlier-card' || el.id === 'wire-new-marker' || el.classList.contains('chat-protocol-banner')) {
            el.classList.remove('is-filter-dimmed', 'is-filter-match');
            return;
          }
          let hit = false;
          if (wireMilestoneFilter === 'clues') {
            hit = !!el.querySelector('.journal-ref-pill') || el.classList.contains('system-event') || /\[[A-Z]\]\s*[+\-−×]/.test(el.textContent || '');
          } else if (wireMilestoneFilter === 'relics') {
            hit = el.classList.contains('wire-relic-chip') || el.classList.contains('wire-chapter-card') || el.classList.contains('wire-intercept') ||
              !!el.querySelector('.chat-sketch-bubble') || /\b(satchel|seal of cairn|fragment|falcon weight|lamp oil|tuning pebble|signal mirror|gilded star|servant'?s key)\b/i.test(el.textContent || '');
          }
          el.classList.toggle('is-filter-match', hit);
          el.classList.toggle('is-filter-dimmed', !hit);
        });
      }
      // The reply deck folds into one thin bar while she reads back up the conversation (and opens again at the end, or with its
      // button): who is waiting, Hermes's last line and where the march stands. It replaces the old “Back to Present” button.
      let wireFolded = false;
      let wireFoldProgress = 0;
      let wireOpenDeckH = 0;
      let wireBarRenderedAt = 0;
      let wireReturningUntil = 0;
      let wireLastReturnDist = Infinity;
      const wireDeck = () => document.querySelector('#view-field-wire .messenger-reply-deck');
      const wireReducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      function renderWireFoldBar() {
        const deck = wireDeck();
        if (!deck) return;
        let bar = deck.querySelector('.wire-fold-bar');
        if (!bar) {
          bar = document.createElement('button');
          bar.type = 'button';
          bar.className = 'wire-fold-bar';
          bar.innerHTML = '<span class="wfb-dot" aria-hidden="true"></span><span class="wfb-state"></span><span class="wfb-line"></span>'
            + '<span class="wfb-trip"><span class="wfb-trip-text"></span><span class="wfb-track"><i></i></span></span><span class="wfb-go"></span>';
          bar.addEventListener('click', () => wireBackToPresent());
          deck.appendChild(bar);
        }
        const visible = (el) => !!(el && el.style.display !== 'none' && !el.hidden);   // the folded deck hides its panels with CSS, so only their own state counts
        const q = (sel) => deck.querySelector(sel);
        let state, go, line = '';
        if (currentWireTab === 'inquiries') {
          const n = deck.querySelectorAll('#wire-inquiries-panel button:not(:disabled)').length;
          state = n ? `Ask Hermes · ${n} question${n === 1 ? '' : 's'}` : 'Ask Hermes';
          go = '↓ Ask';
        } else {
          const typing = visible(document.getElementById('messenger-typing-bar'));
          const n = visible(q('#wire-prompt-box')) ? deck.querySelectorAll('#wire-choices-grid button:not(:disabled)').length : 0;
          state = typing ? 'Hermes is writing…' : n ? `Hermes is waiting · ${n} repl${n === 1 ? 'y' : 'ies'}`
            : visible(q('#wire-completed-bar')) ? ((q('.messenger-waypoint-title') || {}).textContent || 'The latest').replace(/^✦\s*|\s*✦$/g, '') : 'The latest';
          go = n ? '↓ Answer' : '↓ Latest';
          const bubbles = wireMessagesStream ? wireMessagesStream.querySelectorAll('.chat-bubble-wrap.incoming .chat-bubble-text') : [];
          const last = bubbles.length ? bubbles[bubbles.length - 1] : null;
          const ps = last ? last.querySelectorAll('p') : [];
          line = ((ps.length ? ps[ps.length - 1] : last) || {}).textContent || '';
        }
        const eta = q('.wmt-eta'), pct = q('.wmt-pct');
        const p = pct ? parseInt(pct.textContent, 10) : NaN;
        const showTrip = currentWireTab === 'expedition' && visible(q('#wire-completed-bar')) && !isNaN(p);
        bar.querySelector('.wfb-state').textContent = state;
        bar.querySelector('.wfb-line').textContent = line.trim() ? '“' + line.trim() + '”' : '';
        bar.querySelector('.wfb-trip').hidden = !showTrip;
        if (showTrip) {
          bar.querySelector('.wfb-trip-text').textContent = '🧭 ' + p + '% · ' + (eta ? eta.textContent.replace(/^\S+\s*ARRIVAL AT\s*/i, '').replace(/ IN /i, ' · ').replace(/\b[A-Z][A-Z']*\b/g, (w) => (/^[IVX]+$/.test(w) ? w : w[0] + w.slice(1).toLowerCase())).replace(/(\d+) H (\d+) MIN/i, '$1 h $2 min') : '');
          bar.querySelector('.wfb-track i').style.width = p + '%';
        }
        bar.querySelector('.wfb-go').textContent = go;
        bar.setAttribute('aria-label', state + ' · ' + go.replace('↓ ', '') + ': back to the end of the conversation');
      }
      function measureWireOpenDeckH(deck) {
        if (!deck) return 180;
        if (wireFoldProgress === 0 && !deck.classList.contains('is-folded') && deck.offsetHeight > 66) {
          wireOpenDeckH = deck.offsetHeight;
          return wireOpenDeckH;
        }
        if (wireOpenDeckH > 72) return wireOpenDeckH;
        const prevMax = deck.style.maxHeight;
        const wasFolded = deck.classList.contains('is-folded');
        const wasFolding = deck.classList.contains('is-folding');
        deck.classList.remove('is-folded', 'is-folding');
        deck.style.maxHeight = 'none';
        const h = deck.offsetHeight;
        deck.style.maxHeight = prevMax;
        if (wasFolded) deck.classList.add('is-folded');
        if (wasFolding) deck.classList.add('is-folding');
        if (h > 66) wireOpenDeckH = h;
        return Math.max(88, wireOpenDeckH || h || 180);
      }
      function setWireFoldProgress(rawP) {
        const deck = wireDeck();
        if (!deck) return;
        const p = rawP <= 0.015 ? 0 : rawP >= 0.985 ? 1 : rawP;
        const prev = wireFoldProgress;
        wireFoldProgress = p;
        wireFolded = p === 1;
        deck.style.setProperty('--wire-fold', p.toFixed(3));
        if (p >= 0.35 && (prev < 0.35 || Date.now() - wireBarRenderedAt > 600)) {
          renderWireFoldBar();
          wireBarRenderedAt = Date.now();
        }
        if (p === 0) {
          deck.classList.remove('is-folding', 'is-folded');
          deck.style.maxHeight = '';
        } else if (p < 1) {
          const openH = measureWireOpenDeckH(deck);
          const barH = 66;
          deck.classList.add('is-folding');
          deck.classList.remove('is-folded');
          deck.style.maxHeight = `${Math.round(openH - (openH - barH) * p)}px`;
        } else {
          deck.classList.remove('is-folding');
          deck.classList.add('is-folded');
          deck.style.maxHeight = '';
        }
      }
      function setWireFold(on) {
        setWireFoldProgress(on ? 1 : 0);
      }
      function updateWireBackPresentBtn() {
        const inWire = document.body.getAttribute('data-active-view') === 'view-field-wire';
        const deck = wireDeck();
        if (!deck || !inWire) return;
        const st = wireStream();
        if (!st || st.scrollHeight <= st.clientHeight + 2) {
          wireReturningUntil = 0;
          if (wireFoldProgress > 0) setWireFoldProgress(0);
          if (!deck.classList.contains('is-folded') && deck.offsetHeight > 66) wireOpenDeckH = deck.offsetHeight;
          return;
        }
        const d = wireDistEnd(st);
        if (Date.now() < wireReturningUntil) {
          if (d <= 6) {
            wireReturningUntil = 0;
          } else if (d > wireLastReturnDist + 10) {
            // User scrolled back up during smooth return: release lock immediately
            wireReturningUntil = 0;
          } else {
            wireLastReturnDist = Math.min(wireLastReturnDist, d);
            return;
          }
        }
        if (wireReducedMotion()) {
          if (!wireFolded && d > deck.offsetHeight + 40) setWireFold(true);
          else if (wireFolded && d < 6) { setWireFold(false); wireScrollEnd(null, false); }
          else if (wireFolded) renderWireFoldBar();
          return;
        }
        const openH = measureWireOpenDeckH(deck);
        if (d <= 3 && wireFoldProgress > 0) {
          setWireFoldProgress(0);
          st.scrollTop = st.scrollHeight;
          return;
        }
        const curH = deck.offsetHeight || openH;
        const shrunkPx = wireFoldProgress > 0 ? Math.max(0, openH - curH) : 0;
        const effectiveDist = Math.max(0, d + shrunkPx);
        const DEADZONE = 10;
        const span = Math.max(180, Math.round(Math.max(80, openH - 66) * 1.45));
        const p = effectiveDist <= DEADZONE ? 0 : Math.min(1, (effectiveDist - DEADZONE) / span);
        setWireFoldProgress(p);
      }
      function wireBackToPresent() {
        if (sfx && sfx.playTelemetryLock) sfx.playTelemetryLock();
        if (currentWireTab === 'expedition' && wireFirstChapter < wireChapterIdx && !window.__wireAllChapters) {
          wireFirstChapter = wireChapterIdx;
          applyWireChapters();
        }
        const st = wireStream();
        wireLastReturnDist = st ? wireDistEnd(st) : Infinity;
        wireReturningUntil = Date.now() + 900;
        setWireFold(false);
        wireScrollEnd(null, true);
      }
      window.wireBackToPresent = wireBackToPresent;
      function initWireToolbarInteractions() {
        const sigBtn = document.getElementById('btn-wire-signal-meter'), sigPop = document.getElementById('wire-signal-popover');
        const chBtn = document.getElementById('btn-wire-chapter-picker'), chPop = document.getElementById('wire-chapter-popover');
        const filterBar = document.getElementById('wire-milestone-filters'), backBtn = document.getElementById('btn-wire-back-present');
        if (sigBtn && sigPop) {
          sigBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = sigPop.hidden;
            closeWireHeadPopovers();
            if (open) {
              if (sfx && sfx.playTelemetryLock) sfx.playTelemetryLock();
              renderWireSignalPopover();
              sigPop.hidden = false;
              sigBtn.setAttribute('aria-expanded', 'true');
            }
          });
        }
        if (chBtn && chPop) {
          chBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = chPop.hidden;
            closeWireHeadPopovers();
            if (open) {
              if (sfx && sfx.playTelemetryLock) sfx.playTelemetryLock();
              renderWireChapterPopover();
              chPop.hidden = false;
              chBtn.setAttribute('aria-expanded', 'true');
            }
          });
          chPop.addEventListener('click', (e) => {
            const item = e.target.closest('.wcp-item');
            if (!item) return;
            const idx = parseInt(item.getAttribute('data-chapter-idx'), 10);
            if (!isNaN(idx)) {
              if (sfx && sfx.playTelemetryLock) sfx.playTelemetryLock();
              window.__wireAllChapters = false;
              wireFirstChapter = idx;
              closeWireHeadPopovers();
              applyWireChapters();
              const target = idx === 0 ? wireMessagesStream.firstElementChild : wireMessagesStream.querySelector(`.wire-chapter-start[data-chapter="${idx}"]:not([hidden])`);
              wireJumpTo(target || wireMessagesStream.firstElementChild, 'smooth');
            }
          });
        }
        if (filterBar) {
          filterBar.addEventListener('click', (e) => {
            const b = e.target.closest('.wmf-btn');
            if (!b) return;
            if (sfx && sfx.playTelemetryLock) sfx.playTelemetryLock();
            wireMilestoneFilter = b.getAttribute('data-wire-filter') || 'all';
            applyWireMilestoneFilter();
          });
        }
        if (backBtn) backBtn.addEventListener('click', () => wireBackToPresent());
        document.addEventListener('click', (e) => {
          if (!e.target.closest('.wire-fixed-head')) closeWireHeadPopovers();
        });
        document.addEventListener('keydown', (e) => {
          if (document.body.getAttribute('data-active-view') !== 'view-field-wire') return;
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          const anyModalOpen = sheetPopover || pageViewer || Array.prototype.some.call(
            document.querySelectorAll('[aria-modal="true"], .journal-sheet-popover'),
            (el) => {
              if (!el.isConnected || !el.getClientRects().length) return false;
              const s = getComputedStyle(el);
              return s.display !== 'none' && s.visibility !== 'hidden' && parseFloat(s.opacity) !== 0;
            }
          );
          if (window.__eclipseGameOpen || anyModalOpen) return;
          const t = e.target;
          if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
          if (e.key === ' ' || e.code === 'Space') {
            if (t && t.closest && t.closest('button, a, [role="button"]')) return;
            if (typeof window.__finishActiveWireTyping === 'function') {
              e.preventDefault();
              window.__finishActiveWireTyping();
            }
            return;
          }
          if (!e.repeat && (e.key === '1' || e.key === '2' || e.key === '3') && currentWireTab === 'expedition') {
            const box = document.getElementById('wire-choices-grid');
            if (!box) return;
            const btns = Array.prototype.filter.call(
              box.querySelectorAll('button:not(:disabled)'),
              (b) => b.getClientRects().length > 0
            );
            const targetBtn = btns[parseInt(e.key, 10) - 1];
            if (targetBtn) {
              e.preventDefault();
              targetBtn.click();
            }
          }
        });
        let backRaf = 0;
        [wireMessagesStream, wireInquiriesStream].forEach((st) => st && st.addEventListener('scroll', () => {
          if (!backRaf) backRaf = requestAnimationFrame(() => { backRaf = 0; updateWireBackPresentBtn(); });
        }, { passive: true }));
      }
      const WIRE_STEP_DIVIDERS = { 5: 'Camp VII · The Nomad Ruins', 7: 'Camp VIII · The Four Wells', 9: 'Tower II · The Gates', 11: 'The Ridge of the Sun · Cairn II', 13: 'First Light · The Arches of the West Wind', 15: 'The Sandstone Labyrinth · Cairn III', 17: 'The Next Evening · The Edge of the Hardpan', 19: 'The Southern Mouth of the Gorge · Cairn IV', 21: 'That Evening · Leaving the Singing Pillars', 23: 'The Arch of the Solstice · Cairn V', 25: 'Under the Arch · Smoke over Tower II', 27: 'Tower II · The Well of the Atrium', 29: 'Tower II · The Inner Stair', 31: 'Tower II · The Inner Chamber', 33: 'Tower II · The Morning of Departure', 35: 'Tower III · The Gate of a Thousand Masks', 37: 'Tower III · The Dark Room', 39: 'Tower III · The Narrow House', 41: 'Tower III · The Whispering Gallery', 43: 'Tower III · The Little Door of the Gallery',
        45: 'Tower III · The Automaton Orchestra', 47: 'Tower III · The Drawer of the Cylinder', 49: 'Tower III · The Fly Tower', 51: 'Tower III · The Curtain Rises',
        53: 'Tower III · The Shadow Theatre', 55: 'Tower III · The Vow', 57: 'Tower III · The Hall of Mirrors', 59: 'Tower III · The Inner Chamber',
        61: 'Tower III · The Kaleidoscope Lantern', 63: 'Tower III · The Terrace Under the Stars', 65: 'Tower III · The Great Stage', 67: 'Tower III · The Mirror Made Whole',
        69: 'Tower III · The Morning of the Dove', 71: 'Tower I · The Cold Dome', 73: 'Tower I · The Cedar Shelf', 75: 'Tower I · The Light Table', 77: 'Tower I · The Sky of the Vow',
        79: 'Tower I · The Roof Terrace', 81: 'Tower I · Three Lines, One Point', 83: 'The Gorge · Under the First Arch', 85: 'The Vault of the Grand Eclipse' };

      // Seals of the five Cairns in Hermes's satchel (order_seal_cairn_1..5)
      function countCairnSeals() {
        let n = 0;
        for (let i = 1; i <= 5; i++) if (localStorage.getItem('order_seal_cairn_' + i) === 'true') n++;
        return n;
      }
      // Did Hermes carry the Seal of Cairn I to the gates of Tower II? Saved when the gates scene first plays,
      // so the replayed chat never rewrites what he said there (Seals II–V are only won after the gates).
      const GATE_SEAL_KEY = 'order_monolith_gate_seal1';
      function rememberGateSeal() {
        if (localStorage.getItem(GATE_SEAL_KEY) === null) {
          try { localStorage.setItem(GATE_SEAL_KEY, String(localStorage.getItem('order_seal_cairn_1') === 'true')); } catch (e) {}
        }
      }
      function hadFirstSealAtGates() {
        const saved = localStorage.getItem(GATE_SEAL_KEY);
        return saved !== null ? saved === 'true' : localStorage.getItem('order_seal_cairn_1') === 'true';
      }
      const sealsAtGates = () => (hadFirstSealAtGates() ? 1 : 0);
      // Seals in the satchel when the light went out over Tower II (Cairn I may have been recovered by then).
      // Saved when the Station 17 debrief first plays, so its replays keep what Hermes said.
      const ALTAR_SEALS_KEY = 'order_cairn5_seals_at_altar';
      function sealsAtAltar() {
        const saved = parseInt(localStorage.getItem(ALTAR_SEALS_KEY) || '', 10);
        return saved >= 1 && saved <= 5 ? saved : Math.min(5, sealsAtGates() + 4);
      }
      // Seals in Hermes's coat when the Servant counted them by the well (saved when the Station 18 debrief first plays)
      const WELL_SEALS_KEY = 'order_stele_seals_at_well';
      function sealsAtWell() {
        const saved = parseInt(localStorage.getItem(WELL_SEALS_KEY) || '', 10);
        return saved >= 1 && saved <= 5 ? saved : sealsAtAltar();
      }
      function sealsPhrase(n) {
        const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];
        return (words[n] || String(n)) + (n === 1 ? ' seal' : ' seals');
      }
      // Closing message + telemetry of the "completed" steps that end each conversation
      const WIRE_FINAL_TELEMETRY = {
        8: () => '✦ MIRAGE DISPELLED · REAL SPRING FOUND · 4 WATER SKINS FILLED · KEY XXX · [P] - [A] = 14 RECORDED ✦',
        10: () => (window.wire10Arrived && window.wire10Arrived()) ? '✦ ARRIVED AT THE SUN MONOLITH (' + (window.GatesRoad ? window.GatesRoad.marchHours() : 12) + ' H) ✦' : '✦ TOWER II SEALED · SEALS ' + sealsAtGates() + ' / 5 · CROSSING THE GREAT ERG TO THE SUN MONOLITH (' + (window.GatesRoad ? window.GatesRoad.marchHours() : 12) + ' H) ✦',
        12: () => '✦ SEAL OF CAIRN II SECURED · SEALS ' + (sealsAtGates() + 1) + ' / 5 · [D] + [F] = 24 · [C] − [T] = 8 RECORDED ✦',
        14: () => '✦ SEALS ' + (sealsAtGates() + 1) + ' / 5 · DOWN TO THE SANDSTONE LABYRINTH (6 H) · BEARING 168° SSE ✦',
        16: () => '✦ SEAL OF CAIRN III SECURED · SEALS ' + (sealsAtGates() + 2) + ' / 5 · [W] + [A] = 26 · [N] − [E] = 9 RECORDED ✦',
        18: () => '✦ SEALS ' + (sealsAtGates() + 2) + ' / 5 · ACROSS THE HARDPAN TO CAIRN IV (18 H) · VIA THE NATURAL BRIDGE ✦',
        20: () => '✦ SEAL OF CAIRN IV SECURED · SEALS ' + (sealsAtGates() + 3) + ' / 5 · [S] + [U] = 17 · [U] + [Z] = 9 RECORDED ✦',
        22: () => '✦ SEALS ' + (sealsAtGates() + 3) + ' / 5 · EAST TO THE ARCH OF THE SOLSTICE (18 H) · NO SLEEP ✦',
        24: () => '✦ SEAL OF CAIRN V SECURED · SEALS ' + sealsAtAltar() + ' / 5 · [Y] − [O] = 2 · [L] + [G] = 23 RECORDED · SMOKE OVER TOWER II ✦',
        26: () => '✦ SEALS ' + sealsAtAltar() + ' / 5 · TO TOWER II, TOWARD THE SMOKE (6 H) · ARRIVAL AFTER DARK ✦',
        28: () => '✦ THE SERVANT IS SAFE · [H] − [U] = 16 · [M] + [T] = 25 RECORDED · BEARING 348° NNW · SEALS ' + sealsAtWell() + ' / 5 ✦',
        30: () => '✦ SEALS 5 / 5 · DOWN THE INNER STAIR OF TOWER II · AUDIENCE WITH THE ORACLE ✦',
        32: () => '✦ THE FIRST TRUTH · WHEN: 18 – 20 DECEMBER, AT SUNSET · [I] + [E] = 12 · [I] + [J] = 18 RECORDED · THE DESERT PATH IS COMPLETE ✦',
        34: () => '✦ EIGHT NEW JOURNAL PAGES RECEIVED · EAST ACROSS THE PLATEAU TO TOWER III (18 H) · KEEP “THE GATE OF A THOUSAND MASKS” CLOSE ✦',
        36: () => '✦ THE GATE OPENED · SILVER · FRAGMENT I SET · 1 / 9 · A NOTE SEALED IN ASH ✦',
        38: () => '✦ THE DARK ROOM · A HOLE IN THE WALL · “THE CAMERA OBSCURA” READY · FOUR CHANGES TO FIND ✦',
        40: () => '✦ THE HIDEOUT FOUND · THE NARROW HOUSE · FRAGMENT II SET · 2 / 9 ✦',
        42: () => '✦ THE GALLERY · TWO PINS NOBODY DREW · “THE WHISPERING GALLERY” READY · LISTEN AT THE WEST ONE ✦',
        44: () => '✦ THE NICHE OPENED · THE TUNE MIRRORED · FRAGMENT III SET · 3 / 9 ✦',
        46: () => '✦ THE ORCHESTRA PIT · EVERY PIN PULLED · “THE AUTOMATON ORCHESTRA” READY · READ THE SONG FROM THE OPPOSITE RIM ✦',
        48: () => '✦ THE ORCHESTRA PLAYED · THE SONG MIRRORED ON THE PINS · FRAGMENT IV SET · 4 / 9 · A SECOND NOTE SEALED IN ASH ✦',
        50: () => '✦ THE FLY GALLERY · A ROPE CUT EVERY HALF MINUTE · “THE FLY TOWER” READY · THE BALANCE FIRST, THE CRADLE SECOND ✦',
        52: () => '✦ THE CURTAIN RAISED · THE CRADLE BALANCED · FRAGMENT V SET · 5 / 9 ✦',
        54: () => '✦ THE SHADOW STAGE · THREE LAMPS NOBODY LIT · “THE SHADOW THEATRE” READY · THE TOWER AND THE CRESCENT ✦',
        56: () => '✦ THE VOW SPOKEN · THE TWIN DISC FOUND · FRAGMENT VI SET · 6 / 9 ✦',
        58: () => '✦ THE HALL OF MIRRORS · TWENTY PACES · “THE HALL OF MIRRORS” READY · FOLLOW YOUR SHADOW ✦',
        60: () => '✦ THE HALL CROSSED · A GOLDEN FEATHER AT THE DOOR · FRAGMENT VII SET · 7 / 9 ✦',
        62: () => '✦ THE LANTERN · THIRTY PACES UP · “THE KALEIDOSCOPE LANTERN” READY · THE NORTHERN ANGLE ✦',
        64: () => '✦ THE TERRACE OPENED · THE LIGHT TURNED NORTH' + (['seen', 'true'].includes(localStorage.getItem('order_kaleidoscope_lantern_answer')) ? ' · A SECOND WORD IN THE SPLIT LIGHT' : '') + ' · A THIRD NOTE SEALED IN ASH · FRAGMENT VIII SET · 8 / 9 ✦',
        66: () => '✦ THE GREAT STAGE · AN EMPTY FRAME · “THE STAGE OF THE MIRROR SPEAKER” READY · IN THE ORDER THEY WERE WON ✦',
        68: () => '✦ THE MIRROR RESTORED · 9 / 9 · THE WHERE: ' + ((window.StageMirror && window.StageMirror.reflectedName) ? window.StageMirror.reflectedName() : 'IN THE GLASS') + ' · THE STAGE PATH IS COMPLETE ✦',
        70: () => '✦ NORTH ON 354° · UP THE CHASM PASS TO TOWER I (3 H) · FRESH SNOW · ONE SET OF TRACKS AHEAD ✦',
        72: () => '✦ THE ALPINE OBSERVATORY · SEVEN MIRRORS TURNED TO THE WALL · “THE COLD DOME” READY · A LAMP ON THE TERRACE ✦',
        74: () => '✦ THE CEDAR SHELF OPENED · THE CHART CASE FOUND · A NEW GLYPH: A · WATCH OF 2 H ✦',
        76: () => '✦ THE LIGHT TABLE · EIGHT BURNT PIECES · “THE BURNT CHART” READY · KNOW A STAR BY ITS NEIGHBOURS ✦',
        78: () => '✦ THE SKY OF 23 SEPTEMBER 1970 MENDED · TOWER II LOOKS TO TOWER I AT 41° · A NEW GLYPH: E · WATCH OF 3 H ✦',
        80: () => '✦ THE ROOF TERRACE · THE ASTROLABE ON ITS PEDESTAL · A MAN IN A MASK · THE LINE GOES QUIET ✦',
        82: () => '✦ THREE LINES, ONE POINT · THE ASTROLABE RECOVERED · NEW GLYPHS: O AND T · THE MASK SET DOWN · “THE MAN IN THE MASK” IN THE NOTEBOOK · WATCH OF 2 H ✦',
        84: () => '✦ THE FOURTH DOOR · UNDER THE FIRST ARCH OF THE SOUTHERN BRIDGE · SIX RINGS, NO KEYHOLE · IT OPENS TO A NAME ✦',
        86: () => '✦ THE VAULT OF THE GRAND ECLIPSE IS OPEN · THREE PATHS WALKED · THE ORDER THANKS ITS KEEPER ✦'
      };

      // ---- Events on the march ----
      // While Hermes walks a long march (6 to 18 real hours) a few small events reach the chat at fixed points of the walk
      // (hub/js/wire-script-marches.js: window.WIRE_MARCH_EVENTS[leg] = [{ at, pool: [{ id, beats, choices? }, x3] }]). The game picks
      // one of the three variants of each slot, the same one for the whole march and a different one in each march. Some end in a
      // question with two answers; the answer changes his reply. Only marches that start after MARCH_EVENTS_FROM have them.
      const MARCH_EVENTS_FROM = Date.parse('2026-11-13T00:00:00');
      const MARCH_EV_KEY = 'order_wire_marchev';   // { leg: [{ id, pick }] } pick: 0/1 = her answer, null = waiting for it, 'x' = unanswered, 'n' = no question
      const MARCH_NOREPLY = ['No answer came through, so I chose for myself.', 'The line stayed quiet, so I went with my gut.', 'Nothing came back. I decided alone, so do not worry.'];
      function marchEvState() { try { return JSON.parse(localStorage.getItem(MARCH_EV_KEY) || '{}') || {}; } catch (e) { return {}; } }
      function marchEvSave(st) { try { localStorage.setItem(MARCH_EV_KEY, JSON.stringify(st)); } catch (e) {} }
      function marchHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
      window.__marchHash = marchHash;   // (tests choose a march start that picks a given variant)
      function marchSlots(legNo) { return (window.WIRE_MARCH_EVENTS && window.WIRE_MARCH_EVENTS[legNo]) || []; }
      function marchEvFind(legNo, id) {
        for (const sl of marchSlots(legNo)) { const ev = (sl.pool || []).find((x) => x.id === id); if (ev) return ev; }
        return null;
      }
      function marchText(t) { try { return wireBeats(typeof t === 'function' ? t(window.WireScript) : t); } catch (e) { console.warn('wire march event', e); return []; } }
      // what he chose alone: the event's own `lapse` line, or a plain one that promises nothing
      function marchNoReply(id) {
        const legs = window.WIRE_MARCH_EVENTS || {};
        for (const k of Object.keys(legs)) { const ev = marchEvFind(k, id); if (ev && ev.lapse) { const t = marchText(ev.lapse); if (t.length) return t.join(' '); } }
        return MARCH_NOREPLY[marchHash(id) % MARCH_NOREPLY.length];
      }
      // The variant of a slot for this march (a slot that reaches her late, among others, avoids the ones that ask a question)
      function marchPick(legNo, leg, slotIdx, plainOnly) {
        const pool = marchSlots(legNo)[slotIdx].pool, n = pool.length;
        let i = marchHash(legNo + ':' + slotIdx + ':' + leg.march.startedAt()) % n;
        if (plainOnly && pool[i].choices) for (let k = 1; k < n; k++) { if (!pool[(i + k) % n].choices) { i = (i + k) % n; break; } }
        return pool[i];
      }
      function marchActive(legNo, leg) {
        return !!(leg && marchSlots(legNo).length && wireCurrentStep === legNo && leg.march.startedAt() >= MARCH_EVENTS_FROM && !leg.march.skipped());
      }
      function marchPending(legNo) {
        const e = (marchEvState()[legNo] || []).find((x) => x.pick === null);
        return e ? { entry: e, ev: marchEvFind(legNo, e.id) } : null;
      }
      // The events of a march already delivered, drawn in the history right after Hermes sets out
      function appendMarchEvents(legNo) {
        (marchEvState()[legNo] || []).forEach((e) => {
          const ev = marchEvFind(legNo, e.id);
          if (!ev) return;
          const meta = { type: 'expedition', step: legNo };
          marchText(ev.beats).forEach((b) => appendWireMessage(getCartographerTitle(), b, false, false, null, wireMessagesStream, meta));
          if (typeof e.pick === 'number' && ev.choices && ev.choices[e.pick]) {
            const c = ev.choices[e.pick];
            appendWireMessage('SILVIA · NAVIGATOR', c.silviaMsg, false, false, null, wireMessagesStream, meta);
            marchText(c.reply).forEach((b) => appendWireMessage(getCartographerTitle(), b, false, false, null, wireMessagesStream, meta));
          } else if (e.pick === 'x') {
            appendWireMessage(getCartographerTitle(), marchNoReply(e.id), false, false, null, wireMessagesStream, meta);
          }
        });
      }
      // His question went unanswered: he chooses for himself
      function marchExpire(legNo, live, onDone) {
        const pend = marchPending(legNo);
        if (!pend) return;
        const st = marchEvState(), e = (st[legNo] || []).find((x) => x.id === pend.entry.id);
        if (e) { e.pick = 'x'; marchEvSave(st); }
        marchLapse(pend.ev);
        const line = marchNoReply(pend.entry.id);
        if (live) playHermesBeats([line], { type: 'expedition', step: legNo }, onDone || null);
        else appendWireMessage(getCartographerTitle(), line, false, false, null, wireMessagesStream, { type: 'expedition', step: legNo });
      }
      // a question that went unanswered can still change something (e.g. a relic spent): its onLapse(W)
      function marchLapse(ev) { if (ev && typeof ev.onLapse === 'function') { try { ev.onLapse(window.WireScript); } catch (err) { console.warn('wire march onLapse', err); } } }
      // Delivers what the walk has reached (one slot at a time). Returns true while it is speaking.
      function deliverMarchEvents(legNo, leg) {
        if (wireBeatsPlaying || !marchActive(legNo, leg)) return false;
        const st = marchEvState(), got = st[legNo] || [], slots = marchSlots(legNo), prog = leg.march.progress();
        const done = new Set(got.map((e) => e.id));
        const due = [];
        slots.forEach((sl, i) => { if (prog >= sl.at && !(sl.pool || []).some((v) => done.has(v.id))) due.push(i); });
        if (!due.length) return false;
        const watching = wireWatching(), last = due.length === 1 && !leg.march.over();   // once he has arrived a question has no one to wait for
        const ev = marchPick(legNo, leg, due[0], !last), meta = { type: 'expedition', step: legNo };
        if (marchPending(legNo)) marchExpire(legNo, false);
        const st2 = marchEvState(); (st2[legNo] = st2[legNo] || []).push({ id: ev.id, pick: ev.choices ? (last ? null : 'x') : 'n' }); marchEvSave(st2);
        if (ev.choices && !last) marchLapse(ev);
        const beats = marchText(ev.beats).concat(ev.choices && !last ? [marchNoReply(ev.id)] : []);
        if (!beats.length) return false;
        if (watching) {
          wireBeatsPlaying = true;
          playHermesBeats(beats, meta, () => { updateMessengerBadge(); renderWireChoices(); });
          return true;
        }
        beats.forEach((b) => appendWireMessage(getCartographerTitle(), b, false, false, null, wireMessagesStream, meta));
        if (typeof window.setMessengerUnread === 'function') window.setMessengerUnread((parseInt(localStorage.getItem('order_messenger_unread_count') || '0', 10) || 0) + 1);
        updateMessengerBadge();
        return false;
      }
      // The question waiting for her answer, as two reply pills in the deck
      function showMarchChoice(legNo) {
        const pend = marchPending(legNo);
        if (!pend || !pend.ev || !pend.ev.choices || !wirePromptBox || !wireChoicesGrid) return false;
        const header = document.getElementById('wire-prompt-header-text');
        if (header) header.textContent = 'Hermes is waiting for your answer';
        wireChoicesGrid.innerHTML = '';
        wirePromptBox.style.display = 'block';
        pend.ev.choices.forEach((c, i) => wireChoicesGrid.appendChild(makeChoicePill('0' + (i + 1), formatJournalCallouts(c.text), () => pickMarchChoice(legNo, pend.entry.id, i))));
        return true;
      }
      function pickMarchChoice(legNo, id, i) {
        const ev = marchEvFind(legNo, id), c = ev && ev.choices && ev.choices[i];
        if (!c || wireBeatsPlaying) return;
        if (sfx && sfx.playSilviaDispatch) sfx.playSilviaDispatch();
        else if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        const st = marchEvState(), e = (st[legNo] || []).find((x) => x.id === id);
        if (!e || e.pick !== null) return;
        e.pick = i; marchEvSave(st);
        const meta = { type: 'expedition', step: legNo };
        appendWireMessage('SILVIA · NAVIGATOR', c.silviaMsg, false, false, null, wireMessagesStream, meta);
        if (typeof c.onPick === 'function') { try { c.onPick(window.WireScript); } catch (err) { console.warn('wire march onPick', err); } }
        wireChoicesGrid.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        wirePromptBox.style.display = 'none';
        wireBeatsPlaying = true;
        setTimeout(() => playHermesBeats(marchText(c.reply), meta, () => { updateMessengerBadge(); renderWireChoices(); }), window.__wireFast ? 30 : 700);
      }

      // When Hermes says he has the seal or the fragment, it is in her satchel too: a line in the chat that opens it
      const WIRE_FINAL_RELIC = { 12: 'seal_cairn_2', 16: 'seal_cairn_3', 20: 'seal_cairn_4', 24: 'seal_cairn_5', 36: 'mirror_fragment_1', 40: 'mirror_fragment_2', 44: 'mirror_fragment_3',
        48: 'mirror_fragment_4', 52: 'mirror_fragment_5', 56: 'mirror_fragment_6', 60: 'mirror_fragment_7', 64: 'mirror_fragment_8', 68: 'mirror_fragment_9',
        74: 'chart_case', 78: 'vow_chart', 82: 'astrolabe' };
      function appendWireRelicChip(stepIdx) {
        const id = WIRE_FINAL_RELIC[stepIdx], relic = id && SATCHEL_RELICS[id];
        if (!relic || !wireMessagesStream || !getOwnedRelicIds().includes(id)) return;
        const el = document.createElement('div');
        el.className = 'chat-bubble-wrap system-event wire-relic-chip';
        el.innerHTML = '<button type="button" class="wire-relic-btn"><img alt=""><span class="wrb-text"><span class="wrb-kicker">ADDED TO THE SATCHEL</span><span class="wrb-name"></span></span><span class="wrb-open">Open ➔</span></button>';
        el.querySelector('img').src = relic.image;
        el.querySelector('.wrb-name').textContent = relic.name;
        el.querySelector('button').addEventListener('click', () => openSatchelInventoryModal(id));
        el.dataset.chapter = String(wireChapterIdx);
        wireMessagesStream.appendChild(el);
        updateInventoryBadge();
      }
      function appendStepFinal(stepIdx) {
        if (stepIdx >= 10) drawWireSeq(EXPEDITION_THREAD[stepIdx].hermesFinal, { type: 'expedition', step: stepIdx, part: 'f' });
        else appendWireMessage(getCartographerTitle(), EXPEDITION_THREAD[stepIdx].hermesFinal, false, false, null, null, { type: 'expedition', step: stepIdx });
        appendWireMessage('SYSTEM TELEMETRY', WIRE_FINAL_TELEMETRY[stepIdx](), true, false, null, null, { type: 'expedition', step: stepIdx });
        appendWireRelicChip(stepIdx);
        if (stepIdx === 36) appendWireIntercept();
        if (stepIdx === 68) appendWireIntercept(WIRE_INTERCEPT_LAST);
        if (WIRE_INTERCEPT_AT[stepIdx]) appendWireIntercept(WIRE_INTERCEPT_AT[stepIdx][0], WIRE_INTERCEPT_AT[stepIdx][1]);
        appendLetterCards(stepIdx);
        appendLetterNotes(stepIdx);
        if (MARCH_LEGS[stepIdx]) appendMarchEvents(stepIdx);   // what happened on the road
      }

      // (14-12) Aurelia's letters reach her on the wire too: a sealed card at the step where Hermes speaks of the letter (or, for
      // one already hers, where she stands), drawn after the step's final or at the end of its intro. It opens the letter in an
      // overlay (hub/js/aurelia-letters.js); breaking the seal there is the same as in Chronicles, and Hermes answers live.
      function appendLetterCards(stepIdx) {
        const L = window.EclipseAureliaLetters;
        if (!L || !L.cardsAt || !wireMessagesStream) return;
        L.cardsAt(stepIdx, wireCurrentStep).forEach((id) => {
          if (wireMessagesStream.querySelector('.wire-letter-card[data-letter="' + id + '"]')) return;
          const btn = L.wireCard(id, (text) => answerLetterLive(text));
          if (!btn) return;
          const el = document.createElement('div');
          el.className = 'chat-bubble-wrap system-event wire-letter-card';
          el.dataset.letter = id;
          el.dataset.chapter = String(wireChapterIdx);
          el.appendChild(btn);
          wireMessagesStream.appendChild(el);
          if (!wireMessagesStream.classList.contains('is-restoring') && sfx && typeof sfx.playWaxSealStamp === 'function') { try { sfx.playWaxSealStamp(); } catch (e) {} }
        });
      }
      // (aurelia-letters.js loads after this file: once it is there, a chat already drawn and owed a letter card is drawn again)
      window.wireLetterCardsReady = () => {
        const L = window.EclipseAureliaLetters;
        if (!L || !wireMessagesStream || wireBeatsPlaying || wireMessagesStream.classList.contains('is-restoring')) return;
        const steps = L.cardSteps(wireCurrentStep);
        if (Object.keys(steps).some((id) => !wireMessagesStream.querySelector('.wire-letter-card[data-letter="' + id + '"]'))) renderWireExpedition();
      };
      // She broke a seal from the chat: Hermes answers now, at the end of the chat (a rebuild draws it at the step she read it)
      function answerLetterLive(text) {
        if (!text) return;
        if (wireBeatsPlaying) { setTimeout(() => answerLetterLive(text), 600); return; }
        const meta = { type: 'expedition', step: wireCurrentStep };
        if (document.body.getAttribute('data-active-view') !== 'view-field-wire') { appendWireMessage(getCartographerTitle(), text, false, false, null, wireMessagesStream, meta); return; }
        playHermesBeats([text], meta, () => { updateMessengerBadge(); renderWireChoices(); scrollChatToActivePrompt(true); });
      }

      // Hermes answers each of Aurelia's letters at the step where Silvia read it (hub/js/aurelia-letters.js)
      function appendLetterNotes(stepIdx) {
        if (!window.EclipseAureliaLetters) return;
        window.EclipseAureliaLetters.notesAt(stepIdx).forEach((text) => {
          appendWireMessage(getCartographerTitle(), text, false, false, null, wireMessagesStream, { type: 'expedition', step: stepIdx });
        });
      }

      // After the night behind the gate, a broken line from someone else slips onto the wire, sealed with ash
      // (docs/STAGE_PATH_BIBLE.md §9). Hermes never hears it and never mentions it.
      const WIRE_INTERCEPT_LAST = "…kssh… she set the ninth piece… kssh… the old man is coming home, and the lady with him… good… kssh… keep the dome cold and the shutters closed until the key arrives… kssh… the last door turns for her and for no one else…";
      const WIRE_INTERCEPT = "…kssh… tell the old man to hold the lamp lower… the key reads by it… kssh… the stair past the dressing rooms is rotten, she must keep to the wall… kssh… no harm comes to her in this tower. Not while I…";
      // (13-12, Pope-E) three more broken lines: after the Shadow Theatre (56), the Hall of Mirrors (60) and the Cold Dome (74),
      // each with its own clue for the reveal (wire-script-peaks.js, CLUES)
      const WIRE_INTERCEPT_AT = {
        56: ["…kssh… ALWAYS… good… kssh… the glass hall past the wings is dark, I lit the far lamps… kssh… the key walks the middle, never the edges…", 'intercept_s25'],
        60: ["…kssh… she saw my back in the glass… no matter… kssh… the lantern stair is steep, tell the old man to rope it… kssh… the key climbs second…", 'intercept_s26'],
        74: ["…kssh… the dome turned for the key… kssh… the chart in the case is half ash… kssh… one piece I pulled from the fire myself. She will know it…", 'intercept_s29']
      };
      function appendWireIntercept(text, clueId) {
        if (!wireMessagesStream) return;
        const el = document.createElement('div');
        el.className = 'chat-bubble-wrap system-event wire-intercept';
        el.innerHTML = `
          <div class="chat-bubble-row">
            <div class="chat-bubble">
              <span class="wire-intercept-tag">✶ STATIC ON THE LINE · UNKNOWN SENDER ✶</span>
              <span class="wire-intercept-text"></span>
              <button type="button" class="wire-intercept-seal" aria-haspopup="dialog" aria-label="Inspect ash seal carrier anomaly" title="Inspect the Mark of Ash">⊖</button>
            </div>
          </div>
        `;
        el.querySelector('.wire-intercept-text').textContent = text || WIRE_INTERCEPT;
        el.dataset.chapter = String(wireChapterIdx);
        wireMessagesStream.appendChild(el);
        if (!wireMessagesStream.classList.contains('is-restoring') && sfx && sfx.playWireInterceptStatic) sfx.playWireInterceptStatic();
        if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue(clueId || 'intercept');
      }

      function appendStepIntro(stepIdx, live = false) {
        const carded = WIRE_STEP_DIVIDERS[stepIdx] ? appendWireDivider(WIRE_STEP_DIVIDERS[stepIdx], stepIdx) : false;
        if (EXPEDITION_THREAD[stepIdx] && EXPEDITION_THREAD[stepIdx].hermesInitial) {
          const initial = EXPEDITION_THREAD[stepIdx].hermesInitial;
          if (stepIdx >= 10) {
            // history draws every beat at once; a step that has just opened is spoken live, and the deck waits
            const cards = () => { if (!WIRE_FINAL_TELEMETRY[stepIdx]) appendLetterCards(stepIdx); };   // a letter Hermes has just spoken of
            if (live) { setTimeout(() => playHermesBeats(initial, { type: 'expedition', step: stepIdx, part: 'i' }, () => { cards(); renderWireChoices(); }), window.__wireFast ? 30 : 450); wireBeatsPlaying = true; }
            else { drawWireSeq(initial, { type: 'expedition', step: stepIdx, part: 'i' }, 'HERMES · CARTOGRAPHER'); cards(); }
          } else {
            appendWireMessage('HERMES · CARTOGRAPHER', initial, false, false, null, null, { type: 'expedition', step: stepIdx });
          }
        }
        // Step 35 tells of the note sealed with ash on the last mask
        if (stepIdx === 35 && window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('note1');
      }

      function isCarlesTester() {
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        const u = String((typeof currentSeeker !== 'undefined' && currentSeeker) || (window.currentSeeker || '') || localStorage.getItem('the_eclipse_active_seeker') || '').toLowerCase();
        if (u === 'carles') return true;
        if (document.body && document.body.getAttribute('data-active-seeker') === 'carles') return true;
        return false;
      }
      window.isCarlesTester = isCarlesTester;

      function rewindToExpeditionStep(targetStep) {
        if (sfx && typeof sfx.playMechanicalClick === 'function') sfx.playMechanicalClick();
        window.__wireTypewriterToken = (window.__wireTypewriterToken || 0) + 1;
        showTyping(false);

        const isSilvia = (localStorage.getItem('the_eclipse_active_seeker') || (window.currentSeeker || 'Silvia')).toLowerCase() === 'silvia';
        targetStep = Math.max(isSilvia ? 4 : 0, Math.min(WIRE_LAST_STEP, Number(targetStep) || 0));
        wireCurrentStep = targetStep;
        wireHistory = wireHistory.slice(0, targetStep);
        wireForgetFrom(targetStep);

        try {
          localStorage.setItem('order_field_wire_step', targetStep.toString());
          localStorage.setItem('order_field_wire_choices', JSON.stringify(wireHistory));
        } catch(e) {}

        if (targetStep <= 1) {
          try {
            localStorage.removeItem('order_cartographer_title');
          } catch(e) {}
          setCartographerTitle('HERMES · CARTOGRAPHER');
        }

        if (targetStep <= 2) {
          try {
            localStorage.removeItem('order_satchel_expedition_item');
            localStorage.setItem('order_inventory_relics', JSON.stringify(['gilded_feather', 'order_wax_seal']));
            localStorage.removeItem('order_relics_spent');
          } catch(e) {}
          if (typeof window.renderSatchel === 'function') window.renderSatchel(0);
          if (typeof window.updateSatchelVisibility === 'function') window.updateSatchelVisibility();
          if (typeof window.updateInventoryBadge === 'function') window.updateInventoryBadge();
        }

        if (targetStep <= 4) {
          try {
            if (targetStep < 4) localStorage.removeItem('order_field_wire_completed');
            localStorage.removeItem('order_dawn_step');
            localStorage.removeItem('order_dawn_choices');
            localStorage.removeItem('order_cairn1_bypassed');
            localStorage.removeItem('order_cairn1_completed');
            localStorage.removeItem('order_cairn1_optimal');
            localStorage.removeItem('order_seal_cairn_1');
            localStorage.removeItem('order_cairn1_found');
            localStorage.removeItem('order_cairn1_locked_until_3_cairns');
            localStorage.removeItem('order_chasm_march_start');
            localStorage.removeItem('order_chasm_march_bypassed');
            localStorage.removeItem('order_playa_march_start');
            localStorage.removeItem('order_playa_march_bypassed');
            localStorage.removeItem(CHASM_WIRE_KEY);
            removeShelterStormWaitBox();
          } catch(e) {}
          dawnStep = 0;
          dawnHistory = [];
          if (typeof window.renderSatchel === 'function') window.renderSatchel(0);
          if (typeof window.updateDawnMapLayer === 'function') window.updateDawnMapLayer();
        }

        if (typeof window.refreshTelegraphSignal === 'function') {
          window.refreshTelegraphSignal();
        }

        renderWireExpedition();
        markMessengerAsRead();
      }
      window.rewindToExpeditionStep = rewindToExpeditionStep;

      function rewindToDawnStep(targetDawnStep) {
        if (sfx && typeof sfx.playMechanicalClick === 'function') sfx.playMechanicalClick();
        window.__wireTypewriterToken = (window.__wireTypewriterToken || 0) + 1;
        showTyping(false);

        targetDawnStep = Math.max(0, Math.min(DAWN_DONE, Number(targetDawnStep) || 0));

        // When in dawn, expedition thread is at step 4
        wireCurrentStep = 4;
        try {
          localStorage.setItem('order_field_wire_step', '4');
          localStorage.setItem('order_field_wire_completed', 'true');
          localStorage.removeItem('order_chasm_march_start');
          localStorage.removeItem('order_chasm_march_bypassed');
          localStorage.removeItem('order_playa_march_start');
          localStorage.removeItem('order_playa_march_bypassed');
          localStorage.removeItem(CHASM_WIRE_KEY);
        } catch(e) {}

        dawnStep = targetDawnStep;
        dawnHistory = dawnHistory.slice(0, targetDawnStep);

        if (targetDawnStep < DAWN_DONE) {
          try {
            localStorage.removeItem('order_cairn1_bypassed');
            localStorage.removeItem('order_cairn1_completed');
            localStorage.removeItem('order_cairn1_optimal');
            localStorage.removeItem('order_seal_cairn_1');
            localStorage.removeItem('order_cairn1_locked_until_3_cairns');
            if (targetDawnStep < 2) {
              localStorage.removeItem('order_cairn1_found');
            }
          } catch(e) {}
          if (typeof window.renderSatchel === 'function') window.renderSatchel(0);
        }
        removeShelterStormWaitBox();

        persistDawn();
        if (typeof window.updateDawnMapLayer === 'function') window.updateDawnMapLayer();

        renderWireExpedition();
        markMessengerAsRead();
      }
      window.rewindToDawnStep = rewindToDawnStep;

      function attachRewindHandler(btn, meta) {
        if (!btn) return;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          e.preventDefault();
          if (!meta) {
            rewindToExpeditionStep(0);
            return;
          }
          if (meta.type === 'chasm') {
            rewindToChasmWire(meta.step);
          } else if (meta.type === 'dawn') {
            if (meta.step >= DAWN_DONE) {
              rewindToDawnStep(2);
            } else {
              rewindToDawnStep(meta.step);
            }
          } else if (meta.type === 'inquiry') {
            const bubbleWrap = btn.closest('.chat-bubble-wrap');
            if (bubbleWrap) bubbleWrap.remove();
          } else {
            rewindToExpeditionStep(meta.step);
          }
        });
      }

      // ---- Option C: Thematic Long-Form Field Dispatches + Optional Inline Footnote Asks ----
      function flattenWireText(item, outParas, outAsides) {
        if (Array.isArray(item)) {
          item.forEach((sub) => flattenWireText(sub, outParas, outAsides));
          return;
        }
        if (item && typeof item === 'object' && Array.isArray(item.ask)) {
          outAsides.push({ n: outAsides.length, ask: item.ask });
          return;
        }
        if (item && typeof item === 'object' && item.from) { flattenWireText(item.say, outParas, outAsides); return; }
        if (item == null || typeof item === 'object') return;
        String(item).split(/\n\s*\n/).forEach((p) => {
          const clean = p.trim();
          if (clean) outParas.push(clean);
        });
      }
      function wireBeats(text) {
        const paras = [];
        flattenWireText(text, paras, []);
        return paras.length ? [paras.join('\n\n')] : [];
      }
      let wireBeatsPlaying = false, wireAskPending = false;
      const typingLead = (t) => window.__wireFast ? 30 : window.__wireAsk === 'manual' ? 110 : Math.min(800, 260 + t.length * 4);   // the dots, before the bubble opens
      const readingGap = (t) => window.__wireFast ? 30 : window.__wireAsk === 'manual' ? 90 : Math.min(800, 200 + t.length * 4);   // a breath after it
      // A sequence groups narrative runs into consolidated thematic dispatches with optional footnote asks ({ ask: [...] }).
      const WIRE_ASKS_KEY = 'order_wire_asks';
      function wireAsks() { try { return JSON.parse(localStorage.getItem(WIRE_ASKS_KEY) || '{}') || {}; } catch (e) { return {}; } }
      function wireAskSave(key, i) { const o = wireAsks(); o[key] = i; try { localStorage.setItem(WIRE_ASKS_KEY, JSON.stringify(o)); } catch (e) {} }
      // Inside Tower III other voices come down the wire (hub/css/stage-frame.css): { from: 'aurelia', say: [...] } is Aurelia in her own
      // hand; 'speaker' is the Mirror Speaker, written backwards until Silvia turns the glass; 'echo' is the glass repeating Hermes;
      // 'live' is Hermes from inside a room, in short lines; 'quiet' is the line gone silent (an interval). { tune: 'FACADE', label }
      // is a tune she can play. A sequence is cut wherever the voice changes; her optional asks keep their numbers across the cuts.
      const WIRE_VOICES = { aurelia: 'AURELIA', speaker: 'THE MIRROR SPEAKER', echo: 'HERMES · IN THE GLASS', live: 'HERMES · LIVE', quiet: '', sealed: '◐' };
      function wireSeq(text) {
        const flat = [], out = [];
        const walk = (item) => { if (Array.isArray(item)) item.forEach(walk); else if (item != null) flat.push(item); };
        walk(text);
        let cur = null, n = 0;
        const open = () => { if (!cur) { cur = { paras: [], asides: [] }; out.push(cur); } return cur; };
        flat.forEach((item) => {
          if (typeof item === 'object') {
            if (Array.isArray(item.ask)) { open().asides.push({ n: n++, ask: item.ask, label: item.label || '' }); return; }
            if (item.from && WIRE_VOICES[item.from] != null) {
              const paras = [];
              flattenWireText(item.say, paras, []);
              if (paras.length) out.push({ paras, asides: [], voice: item.from });
              cur = null;
              return;
            }
            if (item.tune) { out.push({ paras: [String(item.label || 'Listen.')], asides: [], tune: String(item.tune) }); cur = null; return; }
            return;
          }
          String(item).split(/\n\s*\n/).forEach((p) => { const c = p.trim(); if (c) open().paras.push(c); });
        });
        return out.filter((e) => e.paras.length || e.asides.length).map((e) => ({ text: e.paras.join('\n\n'), asides: e.asides, voice: e.voice || null, tune: e.tune || null }));
      }
      const wireEntryMeta = (entry) => Object.assign({}, entry.asides.length ? { asides: entry.asides } : {}, entry.voice ? { voice: entry.voice } : {}, entry.tune ? { tune: entry.tune } : {});
      // A tune sent down the wire: its notes as keys, and one key that plays them all (the music box of hub/js/stage-frame.js)
      function attachWireTune(msgEl, tune) {
        const bubble = msgEl && msgEl.querySelector('.chat-bubble');
        if (!bubble || !tune || bubble.querySelector('.wire-tune')) return;
        const wrap = document.createElement('div');
        wrap.className = 'wire-tune';
        wrap.setAttribute('role', 'group');
        wrap.setAttribute('aria-label', 'The tune, note by note');
        const ring = (btn, letter) => {
          if (window.StageFrame) window.StageFrame.note(letter, 0.09);
          btn.classList.add('is-ringing');
          setTimeout(() => btn.classList.remove('is-ringing'), 260);
        };
        const keys = tune.split('').map((letter) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = letter;
          b.setAttribute('aria-label', 'Note ' + letter);
          b.addEventListener('click', () => ring(b, letter));
          wrap.appendChild(b);
          return b;
        });
        const all = document.createElement('button');
        all.type = 'button';
        all.className = 'wire-tune-play';
        all.textContent = '▶ Play it';
        all.addEventListener('click', () => keys.forEach((b, i) => setTimeout(() => ring(b, b.textContent), i * 420)));
        wrap.appendChild(all);
        const timeEl = bubble.querySelector('.chat-bubble-time');
        if (timeEl) bubble.insertBefore(wrap, timeEl); else bubble.appendChild(wrap);
      }
      // The glass turns: a message written backwards reads the right way round, and back
      document.addEventListener('click', (e) => {
        const wrap = e.target.closest && e.target.closest('.wire-voice-speaker, .wire-voice-echo');
        if (!wrap || !e.target.closest('.chat-bubble') || e.target.closest('button')) return;
        wrap.classList.toggle('is-turned');
        if (!(window.StageFrame && window.StageFrame.sound('mirror_turn', { volume: 0.6 })) && window.EclipseAmbience && window.EclipseAmbience.sfx) window.EclipseAmbience.sfx('lens');
      });
      function wireAskReply(opt) { try { return wireBeats(typeof opt.reply === 'function' ? opt.reply(window.WireScript) : opt.reply); } catch (e) { return []; } }
      function attachWireAsides(msgEl, asides, meta) {
        if (!msgEl || !asides || !asides.length) return;
        const bubble = msgEl.querySelector('.chat-bubble');
        if (!bubble) return;
        bubble.classList.add('is-long-chat');
        const wrap = document.createElement('div');
        wrap.className = 'wire-aside-bar';
        const picks = wireAsks();
        const stepId = meta && meta.step != null ? meta.step : wireCurrentStep;
        const partId = (meta && meta.part) || 'i';

        asides.forEach((slot) => {
          const group = document.createElement('div');
          group.className = 'wire-aside-group';
          const row = document.createElement('div');
          row.className = 'wire-aside-row';
          row.setAttribute('role', 'group');
          row.setAttribute('aria-label', 'Optional follow-up question');
          const lbl = document.createElement('span');
          lbl.className = 'wire-aside-label';
          lbl.textContent = slot.label || (slot.n === 0 ? 'Optional ask:' : 'Also ask:');   // a slot can name itself ({ ask, label })
          row.appendChild(lbl);

          const inlineOut = document.createElement('div');
          inlineOut.className = 'wire-aside-reply-inline';
          inlineOut.hidden = true;

          const key = stepId + ':' + partId + ':' + slot.n;
          const savedIdx = picks[key];

          const renderAsideAnswer = (opt, activeBtn) => {
            row.querySelectorAll('.wire-aside-chip').forEach((b) => {
              const isCur = b === activeBtn;
              b.classList.toggle('is-active', isCur);
              b.setAttribute('aria-pressed', isCur ? 'true' : 'false');
            });
            const replyText = wireAskReply(opt).join('\n\n');
            const replyParas = formatJournalCallouts(replyText).split('\n\n').map((p) => `<p>${p.trim()}</p>`).join('');
            inlineOut.innerHTML =
              `<div class="war-you"><strong>You:</strong> ${formatJournalCallouts(opt.silviaMsg || opt.text)}</div>` +
              `<div class="war-hermes"><strong>Hermes:</strong> ${replyParas}</div>`;
            inlineOut.hidden = false;
          };

          slot.ask.forEach((opt, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'wire-aside-chip';
            btn.setAttribute('aria-pressed', savedIdx === idx ? 'true' : 'false');
            btn.textContent = '💬 ' + (opt.text || '');
            btn.addEventListener('click', () => {
              if (sfx && sfx.playSilviaDispatch) sfx.playSilviaDispatch();
              else if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
              wireAskSave(key, idx);
              if (typeof opt.onPick === 'function') { try { opt.onPick(window.WireScript); } catch (e) { console.warn('wire ask onPick', e); } }
              renderAsideAnswer(opt, btn);
            });
            row.appendChild(btn);
            if (savedIdx === idx) renderAsideAnswer(opt, btn);
          });

          group.appendChild(row);
          group.appendChild(inlineOut);
          wrap.appendChild(group);
        });

        const timeEl = bubble.querySelector('.chat-bubble-time');
        if (timeEl) bubble.insertBefore(wrap, timeEl);
        else bubble.appendChild(wrap);
      }
      // The history: renders each thematic dispatch and restores any saved optional follow-up notes inline
      function drawWireSeq(texts, meta, sender) {
        wireSeq(texts).forEach((entry) => {
          const msgMeta = Object.assign({}, meta, wireEntryMeta(entry));
          appendWireMessage(sender || getCartographerTitle(), entry.text || '…', false, false, null, null, msgMeta);
        });
      }
      // Hermes delivers grouped thematic dispatches live; optional footnote asks attach cleanly without cutting his flow
      function playHermesBeats(texts, meta, onDone) {
        const items = wireSeq(texts), token = window.__wireTypewriterToken || 0;
        wireBeatsPlaying = true;
        wireAskPending = false;
        const alive = () => token === (window.__wireTypewriterToken || 0);
        let idx = 0;
        const playNext = () => {
          if (!alive()) return;
          if (idx >= items.length) { showTyping(false); wireBeatsPlaying = false; if (typeof onDone === 'function') onDone(); return; }
          const entry = items[idx++];
          const text = entry.text || '…';
          const quiet = entry.voice === 'quiet';   // nobody is typing while the line is silent: it simply waits a little longer
          showTyping(!quiet);
          setTimeout(() => {
            if (!alive()) return;
            showTyping(false);
            const msgMeta = Object.assign({ slow: true }, meta || {}, wireEntryMeta(entry));
            appendWireMessage(getCartographerTitle(), text, false, !quiet, () => setTimeout(playNext, readingGap(text)), null, msgMeta);
          }, quiet ? (window.__wireFast ? 30 : 1500) : typingLead(text));
        };
        playNext();
      }
      // From Station 14 on Hermes speaks in grouped thematic dispatches; earlier chapters consolidate too
      function speakHermes(text, step, onDone, part) {
        if (step >= 10) { playHermesBeats(text, { type: 'expedition', step, part: part || 'i' }, onDone); return; }
        appendWireMessage(getCartographerTitle(), Array.isArray(text) ? text.join('\n\n') : text, false, true, onDone, null, { type: 'expedition', step });
      }

      function appendWireMessage(sender, text, isSystem = false, isLive = false, onComplete = null, targetStream = null, meta = null) {
        const el = appendWireMessageCore(sender, text, isSystem, isLive, onComplete, targetStream, meta);
        if (el && el.parentNode === wireMessagesStream && el.dataset.chapter == null) el.dataset.chapter = String(wireChapterIdx);
        if (el && el.classList.contains('incoming')) markWireSeen();   // read at once if the chat is open in front of her
        noteNewMessage();
        return el;
      }

      function appendWireMessageCore(sender, text, isSystem = false, isLive = false, onComplete = null, targetStream = null, meta = null) {
        const stream = targetStream || (currentWireTab === 'inquiries' ? wireInquiriesStream : wireMessagesStream);
        if (!stream) return null;
        const msgEl = document.createElement('div');
        msgEl.dataset.chapter = String(wireChapterIdx);
        const isSilvia = sender.toLowerCase().includes('silvia');

        const effectiveMeta = meta || (
          (stream === wireInquiriesStream || currentWireTab === 'inquiries')
            ? { type: 'inquiry' }
            : (wireCurrentStep === 4 && (isDawnDone() || dawnStep > 0))
              ? { type: 'dawn', step: dawnStep }
              : { type: 'expedition', step: wireCurrentStep }
        );

        let rewindBtnHtml = '';
        if (isCarlesTester()) {
          rewindBtnHtml = `<button type="button" class="carles-rewind-btn" title="Rewind conversation here" aria-label="Rewind conversation here"><span>↺</span></button>`;
        }

        if (isSystem) {
          msgEl.className = 'chat-bubble-wrap system-event';
          msgEl.innerHTML = `
            <div class="chat-bubble-row" style="display:flex; align-items:center; justify-content:center; gap:8px;">
              <div class="chat-bubble">
                <span>${text}</span>
              </div>
              ${rewindBtnHtml}
            </div>
          `;
          const btn = msgEl.querySelector('.carles-rewind-btn');
          if (btn) attachRewindHandler(btn, effectiveMeta);
          stream.appendChild(msgEl);
          wireScrollEnd(stream);
          if (typeof onComplete === 'function') onComplete();
          return msgEl;
        }

        const voice = !isSilvia && meta && meta.voice && WIRE_VOICES[meta.voice] != null ? meta.voice : null;
        const senderDisplay = isSilvia ? 'Silvia (Navigator)' : voice ? WIRE_VOICES[voice] : getCartographerTitle();
        const checks = isSilvia ? ' ✓✓' : '';

        if (isSilvia) {
          msgEl.className = 'chat-bubble-wrap outgoing';
          const formattedText = formatJournalCallouts(text).split('\n\n').map(p => `<p>${p.trim()}</p>`).join('');
          msgEl.innerHTML = `
            <div class="chat-sender-name">${senderDisplay}</div>
            <div class="chat-bubble-row">
              ${rewindBtnHtml}
              <div class="chat-bubble">
                <div class="chat-bubble-text">${formattedText}</div>
                <span class="chat-bubble-time">${wireTimeOf(text, effectiveMeta, isLive)}${checks}</span>
              </div>
              <div class="silvia-avatar-stamp" title="Silvia · Master Navigator" aria-label="Silvia Navigator Stamp">
                <img src="assets/silvia_navigator_avatar.jpg" alt="Silvia" class="silvia-avatar-img">
              </div>
            </div>
          `;
          const btn = msgEl.querySelector('.carles-rewind-btn');
          if (btn) attachRewindHandler(btn, effectiveMeta);
          stream.appendChild(msgEl);
          wireScrollEnd(stream);
          if (typeof onComplete === 'function') onComplete();
          return msgEl;
        }

        // Incoming message from Hermes
        msgEl.className = 'chat-bubble-wrap incoming' + (voice ? ' wire-voice wire-voice-' + voice : '');
        // a voice that is not Hermes's arrives with its own small sound (recorded, hub/js/stage-frame.js): her quill, the interval bell
        if (voice && isLive && window.StageFrame && !window.__wireFast) {
          if (voice === 'aurelia') window.StageFrame.sound('quill_scratch', { volume: 0.5 });
          else if (voice === 'quiet') window.StageFrame.sound('interval_bell', { volume: 0.4 });
          else if (voice === 'speaker' || voice === 'echo') window.StageFrame.sound('mirror_turn', { volume: 0.35 });
        }
        const isLongDispatch = text.includes('\n\n') || text.length > 220 || !!(meta && meta.asides && meta.asides.length);

        if (!isLive) {
          const formattedText = formatJournalCallouts(text).split('\n\n').map(p => `<p>${p.trim()}</p>`).join('');
          msgEl.innerHTML = `
            <div class="chat-sender-name">${senderDisplay}</div>
            <div class="chat-bubble-row">
              <div class="chat-bubble${isLongDispatch ? ' is-long-chat' : ''}">
                <div class="chat-bubble-text">${formattedText}</div>
                <span class="chat-bubble-time">${wireTimeOf(text, effectiveMeta, false)}</span>
              </div>
              ${rewindBtnHtml}
            </div>
          `;
          const btn = msgEl.querySelector('.carles-rewind-btn');
          if (btn) attachRewindHandler(btn, effectiveMeta);
          if (meta && meta.asides && meta.asides.length) attachWireAsides(msgEl, meta.asides, effectiveMeta);
          if (meta && meta.tune) attachWireTune(msgEl, meta.tune);
          stream.appendChild(msgEl);
          if (typeof onComplete === 'function') onComplete();
          return msgEl;
        }

        // Live typewriter effect for new incoming Hermes dispatch
        msgEl.innerHTML = `
          <div class="chat-sender-name">${senderDisplay}</div>
          <div class="chat-bubble-row">
            <div class="chat-bubble highlight-pulse${isLongDispatch ? ' is-long-chat' : ''}">
              <div class="chat-bubble-text"><span class="telegraph-typewriter-target"></span><span class="telegraph-cursor"></span></div>
              <span class="chat-bubble-time">${wireTimeOf(text, effectiveMeta, true)}</span>
            </div>
            ${rewindBtnHtml}
          </div>
        `;
        const btn = msgEl.querySelector('.carles-rewind-btn');
        if (btn) attachRewindHandler(btn, effectiveMeta);
        stream.appendChild(msgEl);

        // Smooth scroll to focus on newly arriving dispatch
        wireScrollEnd(stream);

        const targetSpan = msgEl.querySelector('.telegraph-typewriter-target');
        const cursorSpan = msgEl.querySelector('.telegraph-cursor');
        const bubble = msgEl.querySelector('.chat-bubble');

        let charIdx = 0;
        const totalChars = text.length;
        let lastSoundTime = 0, skipTyping = false;
        const finishFn = () => { skipTyping = true; };
        window.__finishActiveWireTyping = finishFn;
        if (bubble) bubble.addEventListener('click', finishFn);   // a click or Space finishes the message
        const myToken = (window.__wireTypewriterToken = (window.__wireTypewriterToken || 0));

        function typeTick() {
          if (!targetSpan || !targetSpan.isConnected || myToken !== window.__wireTypewriterToken) {
            if (window.__finishActiveWireTyping === finishFn) window.__finishActiveWireTyping = null;
            return;
          }
          const beat = !!(meta && meta.slow), slow = beat && !window.__wireFast;
          const chunk = slow ? Math.min(Math.max(2, Math.ceil(totalChars / 130)), totalChars - charIdx) : Math.min(Math.max(5, Math.ceil(totalChars / 50)), totalChars - charIdx);
          charIdx += (skipTyping || window.__wireFast) ? totalChars : chunk;
          const currentSub = text.substring(0, charIdx);

          targetSpan.innerHTML = currentSub.split('\n\n').map(p => `<p>${p.trim()}</p>`).join('');
          if ((charIdx >= totalChars || charIdx % 18 === 0) && wireNearEnd()) wireScrollEnd(msgEl.closest('.messenger-chat-body'), false);   // follow the typing without per-frame reflows

          const now = Date.now();
          if (!(meta && meta.slow) && now - lastSoundTime > 65) {
            if (sfx && typeof sfx.playMechanicalClick === 'function') {
              try { sfx.playMechanicalClick(); } catch(e) {}
            }
            lastSoundTime = now;
          }

          if (beat && !skipTyping && !window.__wireFast && sfx && sfx.playTypeKey && (charIdx % 4 < 2)) sfx.playTypeKey();
          if (charIdx < totalChars) {
            setTimeout(typeTick, slow ? 15 : 16);
          } else {
            if (window.__finishActiveWireTyping === finishFn) window.__finishActiveWireTyping = null;
            if (cursorSpan) cursorSpan.remove();
            const finalFormatted = formatJournalCallouts(text).split('\n\n').map(p => `<p>${p.trim()}</p>`).join('');
            if (bubble) {
              const textContainer = bubble.querySelector('.chat-bubble-text');
              if (textContainer) textContainer.innerHTML = finalFormatted;
            }
            if (meta && meta.asides && meta.asides.length) attachWireAsides(msgEl, meta.asides, effectiveMeta);
          if (meta && meta.tune) attachWireTune(msgEl, meta.tune);
            if (typeof onComplete === 'function') onComplete();
          }
        }

        if (meta && meta.slow) { if (sfx && sfx.playSoftTick) sfx.playSoftTick(); }
        else if (sfx && typeof sfx.playTelegraphArrival === 'function') sfx.playTelegraphArrival();
        typeTick();
        return msgEl;
      }

      // A graphite sketch that Hermes attaches to the conversation
      function appendWireSketch(src, caption, meta = null) {
        if (!wireMessagesStream) return;
        const el = document.createElement('div');
        el.className = 'chat-bubble-wrap incoming';
        let rewindBtnHtml = '';
        if (isCarlesTester()) {
          rewindBtnHtml = `<button type="button" class="carles-rewind-btn" title="Rewind conversation here" aria-label="Rewind conversation here"><span>↺</span></button>`;
        }
        el.innerHTML = `
          <div class="chat-sender-name">${getCartographerTitle()}</div>
          <div class="chat-bubble-row">
            <div class="chat-bubble chat-sketch-bubble">
              <img src="${src}" alt="${caption}" loading="lazy" role="button" tabindex="0" aria-haspopup="dialog" title="Inspect sketch">
              <div class="chat-sketch-cap">${caption}</div>
              <span class="chat-bubble-time">${wireTimeOf(src, meta, false)}</span>
            </div>
            ${rewindBtnHtml}
          </div>
        `;
        const img = el.querySelector('.chat-sketch-bubble img');
        if (img) {
          const zoomSketch = () => openPageViewer({ title: caption || 'Field Sketch', page: src }, img);
          img.addEventListener('click', zoomSketch);
          img.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
              zoomSketch();
            }
          });
        }
        const btn = el.querySelector('.carles-rewind-btn');
        if (btn) attachRewindHandler(btn, meta || { type: 'dawn', step: 2 });
        el.dataset.chapter = String(wireChapterIdx);
        wireMessagesStream.appendChild(el);
        wireScrollEnd(wireMessagesStream);
        noteNewMessage();
      }

      // =======================================================================
      // THE DAWN SEGMENT · conversation logic, restoration and the hand-off to Cairn I
      // =======================================================================
      const DAWN_TELEMETRY = '✦ SEAL OF CAIRN I SECURED · TREK TO THE NORTH PORTAL BEGUN ✦';

      function persistDawn() {
        try {
          localStorage.setItem('order_dawn_step', String(dawnStep));
          localStorage.setItem('order_dawn_choices', JSON.stringify(dawnHistory));
          if (dawnStep >= 2) localStorage.setItem('order_cairn1_found', 'true');
        } catch (e) {}
        if (typeof window.updateDawnMapLayer === 'function') window.updateDawnMapLayer();
      }

      function isDawnDone() { return dawnStep >= DAWN_DONE; }

      // The tone Silvia used most often so far; a tie goes to the tone she used first.
      function dominantTone(includeDawn) {
        const counts = {};
        const order = [];
        const note = (t) => {
          if (!t) return;
          if (!(t in counts)) { counts[t] = 0; order.push(t); }
          counts[t]++;
        };
        for (let s = 0; s < 4; s++) {
          const data = EXPEDITION_THREAD[s];
          if (data && data.choices && data.choices[wireHistory[s]]) note(HERMES_TONE_MAP[data.choices[wireHistory[s]].id]);
        }
        if (includeDawn) {
          for (let s = 0; s < 2; s++) {
            const data = DAWN_THREAD[s];
            if (s < dawnStep && data.choices && data.choices[dawnHistory[s]]) note(data.choices[dawnHistory[s]].tone);
          }
        }
        let best = 'warm';
        let bestCount = 0;
        order.forEach((t) => { if (counts[t] > bestCount) { best = t; bestCount = counts[t]; } });
        return best;
      }
      window.hermesDominantTone = () => dominantTone(true);   // the Mirror Speaker answers it (hub/js/mirror-speaker.js)
      // The answer Silvia chose at a step of the Field Wire (the journey profile reads steps 1 and 2: hub/js/journey-profile.js)
      window.hermesWireChoice = (step) => {
        const data = EXPEDITION_THREAD[step];
        return data && data.choices && wireHistory[step] !== undefined ? data.choices[wireHistory[step]] || null : null;
      };

      const CHASM_MARCH_HOURS = 26;
      const CHASM_MARCH_MS = CHASM_MARCH_HOURS * 3600 * 1000;

      function getChasmMarchProgress() {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('skip_march') === '1' || urlParams.get('chasm_ready') === '1') return 1.0;
        if (localStorage.getItem('order_chasm_march_bypassed') === 'true') return 1.0;
        let start = parseInt(localStorage.getItem('order_chasm_march_start') || '0', 10);
        // A save past the dawn with no start time (older saves, a partial restore): Hermes sets out now
        if (!start && (localStorage.getItem('order_cairn1_completed') === 'true' || localStorage.getItem('order_cairn1_bypassed') === 'true'
            || parseInt(localStorage.getItem('order_dawn_step') || '0', 10) >= 3)) {
          start = Date.now();
          try { localStorage.setItem('order_chasm_march_start', String(start)); } catch (e) {}
        }
        if (!start) return 0.0;
        if (window.testerSkipsWaits()) return 1.0;   // tester console: a walk under way is over at once
        return Math.max(0, Math.min(1.0, (Date.now() - start) / CHASM_MARCH_MS));
      }

      // The Operator's hold (23-10-2026): while true, the canyon stays shut for Silvia even once the 26 hours have
      // passed, and Hermes makes camp in sight of the North Portal. Testers, and a skipped walk, go on.
      // Released on the Operator's OK (23-10-2026): Silvia has reached the North Portal.
      const CHASM_HOLD = false;
      function isChasmHeld() {
        if (!CHASM_HOLD || localStorage.getItem('order_whispering_chasm_completed') === 'true') return false;
        if (localStorage.getItem('order_chasm_march_bypassed') === 'true') return false;
        return !isCarlesTester();
      }
      // The 26 hours are over but the hold keeps Hermes at his camp
      window.isChasmCamped = () => isChasmHeld() && getChasmMarchProgress() >= 1.0;

      function isChasmMarchOver() {
        return getChasmMarchProgress() >= 1.0 && !isChasmHeld();
      }
      window.isChasmMarchOver = isChasmMarchOver;
      window.getChasmMarchProgress = getChasmMarchProgress;
      window.getChasmMarchArrivesAt = () => {
        const start = parseInt(localStorage.getItem('order_chasm_march_start') || '0', 10);
        return start > 1 ? start + CHASM_MARCH_MS : 0;
      };
      // Hermes's brief at the North Portal: until Silvia answers it, the canyon stays shut
      window.isChasmBriefHeard = () => {
        try { const w = JSON.parse(localStorage.getItem('order_chasm_wire') || '{}'); return !!w && w.reply0 !== undefined; } catch (e) { return false; }
      };

      window.skipChasmMarch = function () {
        localStorage.setItem('order_chasm_march_bypassed', 'true');
        if (window.Desert3D && typeof window.Desert3D.refresh === 'function') window.Desert3D.refresh();
        renderWireExpedition();
      };

      // Timed walks between stations: they start when Silvia answers Hermes on the wire, and end when
      // the hours have passed, the station is solved, or a tester skips them.
      // `hours` is a number, or a function when the road Silvia took changes the walk (Station 14: GatesRoad).
      // keys.onStart runs once, when Hermes sets out (the crossing freezes its hours there).
      function makeMarch(hours, keys) {
        const msNow = () => (typeof hours === 'function' ? hours() : hours) * 3600 * 1000;
        const progress = () => {
          const ms = msNow();
          if (localStorage.getItem(keys.bypassed) === 'true') return 1.0;
          if (localStorage.getItem(keys.done) === 'true') return 1.0;
          const start = parseInt(localStorage.getItem(keys.start) || '0', 10);
          if (!start) return 0.0;
          if (window.testerSkipsWaits()) return 1.0;   // tester console: a walk under way is over at once
          return Math.max(0, Math.min(1.0, (Date.now() - start) / ms));
        };
        const started = () => !!localStorage.getItem(keys.start) || progress() >= 1.0;
        // The hours are up but the Operator holds the station: Hermes camps where he is (keys.held)
        const camped = () => !!keys.held && progress() >= 1.0 && localStorage.getItem(keys.done) !== 'true'
          && localStorage.getItem(keys.bypassed) !== 'true' && keys.held();
        const over = () => progress() >= 1.0 && !camped();
        // "5 h 12 min" while Hermes walks; '' before he sets out or once he has arrived
        const eta = () => {
          if (!started() || progress() >= 1.0) return '';
          const remMs = Math.max(0, msNow() * (1 - progress()));
          if (remMs < 60000) return 'under a minute';   // never "0 h 00 min" while he is still walking
          return Math.floor(remMs / 3600000) + ' h ' + String(Math.floor((remMs % 3600000) / 60000)).padStart(2, '0') + ' min';
        };
        const start = () => {
          if (localStorage.getItem(keys.start)) return;
          if (keys.onStart) { try { keys.onStart(); } catch (e) {} }
          try { localStorage.setItem(keys.start, String(Date.now())); } catch (e) {}
        };
        const skip = () => {
          localStorage.setItem(keys.bypassed, 'true');
          if (window.Desert3D && typeof window.Desert3D.refresh === 'function') window.Desert3D.refresh();
          renderWireExpedition();
        };
        // When Hermes arrives (ms since epoch), 0 before he sets out
        const arrivesAt = () => { const t = parseInt(localStorage.getItem(keys.start) || '0', 10); return t > 1 ? t + msNow() : 0; };
        const startedAt = () => parseInt(localStorage.getItem(keys.start) || '0', 10) || 0;
        const skipped = () => localStorage.getItem(keys.bypassed) === 'true';
        return { progress, started, over, camped, eta, start, skip, arrivesAt, startedAt, skipped };
      }

      // The Operator's hold on Station 11 (24-10-2026): the Salt Playa is being rebuilt as a 3D game. While true,
      // first light comes but Hermes camps at the edge of the salt and the crossing stays shut for Silvia
      // (testers go on). Released on 25-10-2026 by the Operator's OK (set it back to true to hold the crossing again).
      const PLAYA_HOLD = false;

      // The road from Camp VII to Camp VIII is open (3 Nov 2026): the noon game is the station.
      const NEXT_ADVENTURE_HOLD = false;
      window.isNextAdventureHeld = () => NEXT_ADVENTURE_HOLD && localStorage.getItem('order_desert_lexicon_completed') === 'true'
        && localStorage.getItem('order_oasis_clepsydra_completed') !== 'true' && !isCarlesTester();

      // Station 11: the night at the Oasis Gate. Hermes sleeps outside the canyon and sets out on the salt at
      // first light, 10 hours after Silvia answers him there (the Oasis Gate reply starts it).
      const playaMarch = makeMarch(10, { start: 'order_playa_march_start', bypassed: 'order_playa_march_bypassed', done: 'order_salt_playa_completed',
        held: () => PLAYA_HOLD && !isCarlesTester() });
      window.isPlayaMarchOver = playaMarch.over;
      window.isPlayaCamped = playaMarch.camped;
      window.getPlayaMarchEta = playaMarch.eta;
      // While he camps, the 3D map keeps him at the Oasis Gate, short of the salt
      window.getPlayaMarchProgress = () => (playaMarch.camped() ? 0.999 : playaMarch.progress());
      window.skipPlayaMarch = playaMarch.skip;

      // Station 12: the 3-hour walk from the marker on the south shore, through the dunes, to the Nomad Ruins at dusk
      // (her answer on the south shore starts it)
      const lexiconMarch = makeMarch(3, { start: 'order_lexicon_march_start', bypassed: 'order_lexicon_march_bypassed', done: 'order_desert_lexicon_completed' });
      window.isLexiconMarchOver = lexiconMarch.over;
      window.getLexiconMarchEta = lexiconMarch.eta;
      window.skipLexiconMarch = lexiconMarch.skip;

      // Station 13: eight hours of heat from the cold hearth of Camp VII to Camp VIII, on the tail of the needle.
      // The Operator's hold keeps Silvia at the hearth. A tester walks.
      const clepsydraMarch = makeMarch(0, { start: 'order_clepsydra_march_start', bypassed: 'order_clepsydra_march_bypassed', done: 'order_oasis_clepsydra_completed' });
      window.isClepsydraMarchStarted = clepsydraMarch.started;
      window.isClepsydraMarchOver = clepsydraMarch.over;
      window.getClepsydraMarchEta = clepsydraMarch.eta;
      window.skipClepsydraMarch = clepsydraMarch.skip;

      // The walk from Camp VIII to the gates of Tower II (SIX hours: he sets out the moment the Clepsydra is solved
      // and reaches the steps at last light). It starts at the time the station was solved, never at the time Silvia
      // next opens the page. Saves that finished the station before this walk existed take the hour Silvia solved it.
      const GATES_MARCH_HOURS = 6;
      const LEGACY_CLEPSYDRA_SOLVED_AT = Date.UTC(2026, 10, 10, 12, 15);   // 10-11-2026 13:15 in Spain
      const gatesMarch = makeMarch(GATES_MARCH_HOURS, { start: 'order_gates_march_start', bypassed: 'order_gates_march_bypassed', done: 'order_gates_scene_completed' });
      window.ensureGatesMarch = () => {
        try {
          if (localStorage.getItem('order_oasis_clepsydra_completed') !== 'true' || localStorage.getItem('order_gates_march_start')) return;
          if (localStorage.getItem('order_gates_scene_completed') === 'true') return;
          const solvedAt = parseInt(localStorage.getItem('order_clepsydra_done_at') || '0', 10) || LEGACY_CLEPSYDRA_SOLVED_AT;
          localStorage.setItem('order_gates_march_start', String(solvedAt));
        } catch (e) {}
      };
      window.ensureGatesMarch();
      window.isGatesMarchOver = gatesMarch.over;
      window.getGatesMarchEta = gatesMarch.eta;
      window.skipGatesMarch = gatesMarch.skip;

      // Station 14: the 12-hour crossing of the Great Erg, from the gates of Tower II to the Sun Monolith (wire step 9 starts it)
      const monolithMarch = makeMarch(() => (window.GatesRoad ? window.GatesRoad.marchHours() : 12), {
        onStart: () => { if (window.GatesRoad) window.GatesRoad.freezeMarchHours(); },
        start: 'order_monolith_march_start', bypassed: 'order_monolith_march_bypassed', done: 'order_sun_monolith_completed' });
      const getMonolithMarchProgress = monolithMarch.progress;
      const isMonolithMarchStarted = monolithMarch.started;
      const isMonolithMarchOver = monolithMarch.over;
      const getMonolithMarchEta = monolithMarch.eta;
      window.getMonolithMarchProgress = getMonolithMarchProgress;
      window.isMonolithMarchStarted = isMonolithMarchStarted;
      window.isMonolithMarchOver = isMonolithMarchOver;
      // Step 10 of the wire: if she answers after the night march is already over, Hermes has arrived. Remembered, so a replay
      // tells the same story; a march that was still running when she answered keeps the "setting out" line.
      window.wire10Arrived = () => {
        const K = 'order_wire10_arrived', seen = localStorage.getItem(K);
        if (seen === 'true' || seen === 'false') return seen === 'true';
        const yes = isMonolithMarchOver() && localStorage.getItem('order_sun_monolith_completed') !== 'true';
        localStorage.setItem(K, yes ? 'true' : 'false');
        return yes;
      };
      window.getMonolithMarchEta = getMonolithMarchEta;
      window.skipMonolithMarch = monolithMarch.skip;

      // Station 15: the 6-hour walk down from the Sun Monolith to the Sandstone Labyrinth (wire step 13 starts it)
      // The Operator removed the 6-hour wait on 16-11-2026 (Silvia was at the gate): Hermes is at the Southern Mouth as soon as she answers.
      // Set it back to 6 to restore the walk; the smoke sets window.__labyrinthMarchHours = 6 to test the sealed card.
      const LABYRINTH_MARCH_HOURS = 0.0003;
      const labyrinthMarch = makeMarch(() => (typeof window.__labyrinthMarchHours === 'number' ? window.__labyrinthMarchHours : LABYRINTH_MARCH_HOURS), { start: 'order_labyrinth_march_start', bypassed: 'order_labyrinth_march_bypassed', done: 'order_sandstone_labyrinth_completed' });
      // 16-11-2026, by the Operator's order: Silvia stands at the gate and sees Station 15 as if she had never entered (opening film, How to play,
      // sigil, hints), once. Hermes stays at the Southern Mouth (the march key is kept) and a finished station is never touched.
      try {
        if (!localStorage.getItem('order_labyrinth_fresh_v1') && localStorage.getItem('order_sandstone_labyrinth_completed') !== 'true') {
          ['order_labyrinth_howto', 'order_labyrinth_cine_intro', 'order_labyrinth_awake', 'order_labyrinth_key_fails', 'order_labyrinth_hint', 'order_labyrinth_captures',
           'order_labyrinth_torch_hint', 'order_labyrinth_star_seen', 'order_labyrinth_camp_seen', 'order_labyrinth_finds', 'order_labyrinth_overheard',
           'order_labyrinth_escape', 'order_labyrinth_cine_outro'].forEach(k => localStorage.removeItem(k));
          Object.keys(localStorage).filter(k => k.indexOf('order_hint_s15-') === 0).forEach(k => localStorage.removeItem(k));
          localStorage.setItem('order_labyrinth_fresh_v1', 'done');
        }
      } catch (e) {}
      window.getLabyrinthMarchProgress = labyrinthMarch.progress;
      window.isLabyrinthMarchStarted = labyrinthMarch.started;
      window.isLabyrinthMarchOver = labyrinthMarch.over;
      window.getLabyrinthMarchEta = labyrinthMarch.eta;
      window.skipLabyrinthMarch = labyrinthMarch.skip;

      // Station 16: the 18-hour crossing of the hardpan and the Natural Bridge to Cairn IV (wire step 17 starts it)
      const cairnFourMarch = makeMarch(18, { start: 'order_cairn4_march_start', bypassed: 'order_cairn4_march_bypassed', done: 'order_cairn_iv_completed' });
      window.getCairnFourMarchProgress = cairnFourMarch.progress;
      window.isCairnFourMarchStarted = cairnFourMarch.started;
      window.isCairnFourMarchOver = cairnFourMarch.over;
      window.getCairnFourMarchEta = cairnFourMarch.eta;
      window.skipCairnFourMarch = cairnFourMarch.skip;

      // Station 17: the 18-hour walk from Cairn IV to the Arch of the Solstice (wire step 21 starts it)
      const solsticeMarch = makeMarch(18, { start: 'order_cairn5_march_start', bypassed: 'order_cairn5_march_bypassed', done: 'order_arch_solstice_completed' });
      window.getSolsticeMarchProgress = solsticeMarch.progress;
      window.isSolsticeMarchStarted = solsticeMarch.started;
      window.isSolsticeMarchOver = solsticeMarch.over;
      window.getSolsticeMarchEta = solsticeMarch.eta;
      window.skipSolsticeMarch = solsticeMarch.skip;

      // Station 18: the 6-hour walk from the Arch of the Solstice to the burning Tower II (wire step 25 starts it)
      const steleMarch = makeMarch(6, { start: 'order_stele_march_start', bypassed: 'order_stele_march_bypassed', done: 'order_polybius_stele_completed' });
      window.getSteleMarchProgress = steleMarch.progress;
      window.isSteleMarchStarted = steleMarch.started;
      window.isSteleMarchOver = steleMarch.over;
      window.getSteleMarchEta = steleMarch.eta;
      window.skipSteleMarch = steleMarch.skip;

      // Station 19: no walk. The inner stair opens at dawn, once Silvia answers Hermes at step 29.
      const oracleStair = (() => {
        const keys = { start: 'order_oracle_stair_start', bypassed: 'order_oracle_stair_bypassed', done: 'order_oracle_horizon_completed' };
        const over = () => ['bypassed', 'done'].some((k) => localStorage.getItem(keys[k]) === 'true') || !!localStorage.getItem(keys.start);
        return {
          progress: () => (over() ? 1.0 : 0.0),
          started: over,
          over,
          eta: () => '',
          start: () => { if (!localStorage.getItem(keys.start)) { try { localStorage.setItem(keys.start, String(Date.now())); } catch (e) {} } },
          skip: () => { localStorage.setItem(keys.bypassed, 'true'); renderWireExpedition(); }
        };
      })();
      window.isOracleStairOver = oracleStair.over;

      // Station 20: the 18-hour crossing of the plateau from Tower II to the gate of Tower III (wire step 33 starts it)
      const masksMarch = makeMarch(18, { start: 'order_masks_march_start', bypassed: 'order_masks_march_bypassed', done: 'order_masks_gate_completed' });
      // Tower I: the climb up the Chasm Pass, three hours from her answer at step 69 (hub/js/peak-watch.js reads the same keys)
      const peaksMarch = makeMarch(() => (window.EclipsePeakWatch && window.EclipsePeakWatch.CLIMB_HOURS) || 3,
        { start: 'order_peaks_march_start', bypassed: 'order_peaks_march_bypassed', done: 'order_cold_dome_completed', onStart: () => { if (window.TowerDome && window.TowerDome.refresh) setTimeout(window.TowerDome.refresh, 0); } });
      window.isPeaksMarchOver = peaksMarch.over;
      window.skipPeaksMarch = peaksMarch.skip;
      window.getMasksMarchProgress = masksMarch.progress;
      window.isMasksMarchStarted = masksMarch.started;
      window.isMasksMarchOver = masksMarch.over;
      window.getMasksMarchEta = masksMarch.eta;
      window.skipMasksMarch = masksMarch.skip;

      // What the Field Wire shows while each march is under way (wire step → leg), and which answer starts it
      const MARCH_LEGS = {
        10: {
          step: 10, march: monolithMarch, doneKey: 'order_sun_monolith_completed',
          walkingTitle: '✦ Crossing the Great Erg · Heading NNE to the Sun Monolith ✦',
          walkingDesc: 'Hermes is walking by night across the Great Erg, with the stars for a compass. Keep the page “The Sun Monolith & Cairn II” close.',
          etaLabel: 'ARRIVAL AT THE SUN MONOLITH',
          arrivedTitle: 'Sun Monolith Reached · Station 14 Awaits',
          arrivedDesc: 'Hermes is standing on the Ridge of the Sun. Open the Grand Desert Map and wake Cairn II (Station 14, the page “The Sun Monolith & Cairn II”).'
        },
        14: {
          step: 14, march: labyrinthMarch, doneKey: 'order_sandstone_labyrinth_completed',
          walkingTitle: '✦ Down to the Sandstone Labyrinth · Bearing 168° SSE ✦',
          walkingDesc: 'Hermes is walking down from the Sun Monolith on the stone shelves, away from the raiders\' ruts. Trace the true road on the page “The Sandstone Labyrinth & Cairn III” while he walks.',
          etaLabel: 'ARRIVAL AT THE SANDSTONE LABYRINTH',
          arrivedTitle: 'Sandstone Labyrinth Reached · Station 15 Awaits',
          arrivedDesc: 'Hermes reached the Southern Mouth at noon and went in after dark. He is at the foot of Cairn III, inside the labyrinth. Open the Grand Desert Map and speak the sigil of its copper plate (Station 15, the page “The Sandstone Labyrinth & Cairn III”).'
        },
        18: {
          step: 18, march: cairnFourMarch, doneKey: 'order_cairn_iv_completed',
          walkingTitle: '✦ Across the Hardpan · Over the Natural Bridge to Cairn IV ✦',
          walkingDesc: 'Hermes walks the hardpan by night and sleeps in the rocks by day, toward the singing pillars. Keep the page “Cairn IV: Sentry of the Canyon” close.',
          etaLabel: 'ARRIVAL AT CAIRN IV',
          arrivedTitle: 'Cairn IV Reached · Station 16 Awaits',
          arrivedDesc: 'Hermes is between the twin pillars at the southern mouth of the gorge. Open the Grand Desert Map: first look back at dawn on the Natural Bridge through his spyglass, then wake the Sentry of the Canyon (Station 16, the page “Cairn IV: Sentry of the Canyon”).'
        },
        22: {
          step: 22, march: solsticeMarch, doneKey: 'order_arch_solstice_completed',
          walkingTitle: '✦ East to the Arch of the Solstice · No Sleep ✦',
          walkingDesc: 'Hermes walks without rest, back over the Natural Bridge and across the dunes of Cairn V. Keep the page “Arch of the Solstice & The Solar Altar” close.',
          etaLabel: 'ARRIVAL AT THE ARCH',
          arrivedTitle: 'The Arch of the Solstice · Station 17 Awaits',
          arrivedDesc: 'Hermes reached the Arch at noon and waits for the dark by the Courtyard of Rays. Open the Grand Desert Map and speak the sigil of Cairn V (Station 17, the page “Arch of the Solstice & The Solar Altar”).'
        },
        26: {
          step: 26, march: steleMarch, doneKey: 'order_polybius_stele_completed',
          walkingTitle: '✦ To Tower II · Toward the Smoke ✦',
          walkingDesc: 'Hermes follows the dry bed under the dunes toward the smoke over the Sanctuary, and will arrive after dark. Keep the page “The Polybius Stele” close.',
          etaLabel: 'ARRIVAL AT TOWER II',
          arrivedTitle: 'Tower II in Flames · Station 18 Awaits',
          arrivedDesc: 'Hermes is inside the burning atrium of the Sanctuary, by the stele. Open the Grand Desert Map and speak its proverb (Station 18, the page “The Polybius Stele”).'
        },
        30: {
          step: 30, march: oracleStair, doneKey: 'order_oracle_horizon_completed',
          walkingTitle: '✦ Down the Inner Stair ✦',
          walkingDesc: 'Hermes is going down the inner stair of Tower II.',
          etaLabel: 'AT THE DOOR',
          arrivedTitle: "The Inner Chamber · Station 19 Awaits",
          arrivedDesc: "Hermes is at the door of the Oracle, at the bottom of the inner stair. Open the Grand Desert Map and speak the sigil of the Oracle (Station 19, the page “The Oracle's Horizon”)."
        },
        70: {
          step: 70, march: peaksMarch, doneKey: null,   // the climb ends at the door of the dome; the room is step 72
          walkingTitle: '✦ Up the Chasm Pass · North on 354° to Tower I ✦',
          walkingDesc: 'Hermes and Aurelia are climbing the pass in fresh snow, on the bearing of 354°. Keep the page “Back to the Peaks” close.',
          etaLabel: 'ARRIVAL AT THE OBSERVATORY',
          arrivedTitle: 'The Alpine Observatory · Hermes Is Calling',
          arrivedDesc: 'Hermes and Aurelia are at the door of the dome. Answer him on the Field Wire.'
        },
        34: {
          step: 34, march: masksMarch, doneKey: 'order_masks_gate_completed',
          walkingTitle: '✦ East Across the Plateau · To the Third Tower ✦',
          walkingDesc: 'Hermes and Aurelia are walking east after the raiders\' ruts. Read the page “The Unsent Letter” in a mirror, and keep the page “The Gate of a Thousand Masks” close.',
          etaLabel: 'ARRIVAL AT TOWER III',
          arrivedTitle: 'Tower III · The Gate of a Thousand Masks · Station 20 Awaits',
          arrivedDesc: 'Hermes and Aurelia are at the gate of Tower III. Open Path III on the Quest Map and speak the word of the gate (Station 20, the page “The Gate of a Thousand Masks”).'
        }
      };
      // First light at the Oasis Gate: Hermes calls from the edge of the salt, as he promised (a badge while the chat is closed)
      setInterval(() => {
        if (!playaMarch.started() || !playaMarch.over() || localStorage.getItem('order_salt_playa_completed') === 'true') return;
        if (localStorage.getItem('order_playa_first_light_called') === 'true') return;
        try { localStorage.setItem('order_playa_first_light_called', 'true'); } catch (e) {}
        if (document.body.getAttribute('data-active-view') === 'view-field-wire') renderWireChoices();
        else if (getMessengerUnreadCount() < 1) setMessengerUnreadCount(1);
        if (window.Desert3D && typeof window.Desert3D.refresh === 'function') window.Desert3D.refresh();
      }, 15000);

      // Every walk by its station, for the sealed cards of the Quest Map (the countdown reads arrivesAt)
      window.EclipseMarches = { playa: playaMarch, lexicon: lexiconMarch, clepsydra: clepsydraMarch, gates: gatesMarch, monolith: monolithMarch, labyrinth: labyrinthMarch, cairnFour: cairnFourMarch, solstice: solsticeMarch, stele: steleMarch };
      const PLAYA_LEG = {
        step: 4, march: playaMarch, doneKey: 'order_salt_playa_completed',
        walkingTitle: '✦ Night at the Oasis Gate · The Salt Waits for First Light ✦',
        walkingDesc: 'Hermes is asleep by the rocks of the Oasis Gate, his satchel under his head. Study the page “The Salt Playa (Dry Basin)” of your journal tonight: at first light he will call you from the edge of the salt.',
        etaLabel: 'FIRST LIGHT ON THE SALT',
        arrivedTitle: 'First Light · Station 11 Awaits',
        arrivedDesc: 'Hermes is standing on the North Edge of the white salt, by an old surveyor\'s tripod, and calling you on the Field Wire. Answer him, then guide him across the Salt Playa (Station 11, the page “The Salt Playa (Dry Basin)”).',
        campedTitle: '✦ First Light · Camp at the Edge of the Salt ✦',
        campedDesc: 'First light has come. Hermes has walked out of the Oasis Gate to the edge of the white salt and made camp beside an old surveyor\'s tripod. He is testing the crust with his staff, slab by slab, and will call you on the Field Wire when he is ready to step onto it. Keep the page “The Salt Playa (Dry Basin)” of your journal close.'
      };
      const LEXICON_LEG = {
        step: 4, march: lexiconMarch, doneKey: 'order_desert_lexicon_completed',
        walkingTitle: '✦ Through the Dunes · To the Nomad Ruins ✦',
        walkingDesc: 'Hermes has left the marker on the south shore and is walking south through the dunes, keeping to the hollows, toward the ruins of an old nomad camp. Weigh your Cipher Ledger with the Surveyor\'s Balance while he walks, and keep the page “The Desert Lexicon & Al-Qibla” close.',
        etaLabel: 'ARRIVAL AT THE NOMAD RUINS',
        cinematic: 'road_of_salt',
        arrivedTitle: 'The Nomad Ruins at Dusk · Hermes Is Calling',
        arrivedDesc: 'Hermes has reached the ruins of Camp VII, in the dunes south of the salt. Keep the Field Wire open to hear him.'
      };
      const CLEPSYDRA_LEG = {
        step: 6, march: clepsydraMarch, doneKey: 'order_oasis_clepsydra_completed',
        walkingTitle: '✦ First Light · Across the Great Erg to Camp VIII ✦',
        walkingDesc: 'Hermes left the cold hearth at dawn and is walking the tail of the needle, 14° north-northeast, across the Great Erg. His water is almost gone. Keep the page “The Oasis Clepsydra” close: he will call you from Camp VIII at noon.',
        etaLabel: 'CAMP VIII AT NOON',
        arrivedTitle: 'Noon at Camp VIII · Hermes Is Calling',
        arrivedDesc: 'Hermes is in the shade of a ring of stone at Camp VIII, and he is calling you on the Field Wire. Answer him before you believe what the heat is showing him.'
      };
      const GATES_LEG = {
        step: 8, march: gatesMarch, doneKey: 'order_gates_scene_completed',
        walkingTitle: '✦ Off the Camel Tracks · North-North-East to the Gates of Tower II ✦',
        walkingDesc: 'Hermes left Camp VIII the moment the clepsydra gave up its water, with the four skins full and the falcon weight at the bottom of his satchel. He is walking north-north-east toward the red cliff of Tower II. Keep the page “At the Gates of Tower II” close: he will call you from the steps at last light.',
        etaLabel: 'THE GATES OF TOWER II AT LAST LIGHT',
        arrivedTitle: 'At the Gates of Tower II · Hermes Is Calling',
        arrivedDesc: 'Hermes is standing on the steps of Tower II. Answer him on the Field Wire.'
      };
      const MARCH_STARTED_BY_ANSWER = { 9: monolithMarch, 13: labyrinthMarch, 17: cairnFourMarch, 21: solsticeMarch, 25: steleMarch, 29: oracleStair, 33: masksMarch, 69: peaksMarch };

      function dawnMessageText(i) {
        const d = DAWN_THREAD[i];
        if (i === 0) return HERMES_TONE_LINES[dominantTone(false)] + '\n\n' + d.hermesInitial;
        if (i === DAWN_DONE) {
          const isBypassed = localStorage.getItem('order_cairn1_bypassed') === 'true';
          const isOptimal = localStorage.getItem('order_cairn1_optimal') === 'true';
          if (isBypassed) {
            return "You are right, Silvia. A surveyor who follows whims in the waste is a surveyor who does not come back. The sun is climbing, and our water is too precious for ghost hunts.\n\nI am leaving the river stones untouched in the wash and turning west, following the hard rock shelf directly toward the gorge. It will be a grueling 26-hour trek across the scree slopes to reach the North Portal, but the rock is solid underfoot.\n\nTrack my beacon across the western ridge on the Grand Desert Map. And while I walk, open the page “The Whispering Chasm” in your journal: it is the whole canyon seen from above, the view I will never have down there. Study it well. I will keep the wire on low-power standby and radio in the moment I reach the canyon mouth.";
          }
          const optimalPraise = isOptimal
            ? "Fifteen lifts—exactly fifteen! You moved the four river stones with the pure mathematical economy of the ancient surveyors, Silvia. Not a single stone was lifted in vain.\n\n"
            : "";
          return (optimalPraise + "It is done. The last stone settled and the whole base gave a soft click, as if the river itself had exhaled. A hollow opened under the third foundation, and in it lay a flat disc of sandstone, as big as my palm: a sun above a wavy line. The Wash River seal.\n\nI have no idea what it opens, but into my satchel it goes.\n\n{TONE}\n\nNow look ahead, Silvia. The riverbed ends against a colossal wall of red sandstone, where the Whispering Chasm splits the mountain. It is a long, grueling trek across the broken wash and scree slopes to reach that fissure—at least 26 hours of hard walking through the heat and dust.\n\nI am tightening my boots, filling my canteen from the cool silt reservoir, and setting out right now. Follow my beacon on the Grand Desert Map. And while I walk, open the page “The Whispering Chasm” in your journal: it is the whole canyon seen from above, the view I will never have down there. Study it well. I will keep the wire on low-power standby and radio in the moment I sight the canyon mouth.").replace('{TONE}', HERMES_TONE_FINALE[dominantTone(true)]);
        }
        return d.hermesInitial;
      }

      function appendDawnIntro(i, live, done) {
        const d = DAWN_THREAD[i];
        if (d.divider) appendWireDivider(d.divider);
        appendWireMessage('HERMES · CARTOGRAPHER', dawnMessageText(i), false, !!live, () => {
          if (d.sketch) appendWireSketch(d.sketch.src, d.sketch.caption, { type: 'dawn', step: i });
          if (typeof done === 'function') done();
        }, null, { type: 'dawn', step: i });
      }

      // Re-draws the dawn conversation when the chat opens. Returns true when the finale is playing live.
      function appendDawnHistory() {
        const stormPending = !isStormOver();
        const effectiveDawnStep = (stormPending && dawnStep === 1) ? 0 : dawnStep;
        const last = Math.min(effectiveDawnStep, DAWN_DONE);
        for (let s = 0; s <= last; s++) {
          const d = DAWN_THREAD[s];
          if (s === DAWN_DONE) {
            const isBypassed = localStorage.getItem('order_cairn1_bypassed') === 'true';
            const telemetryText = isBypassed
              ? '✦ DRY RIVER UNEXPLORED · TREK TO THE NORTH PORTAL BEGUN ✦'
              : DAWN_TELEMETRY;
            if (window.__dawnFinaleLive) {
              window.__dawnFinaleLive = false;
              wireMessagesStream.classList.remove('is-restoring');
              showTyping(true);
              setTimeout(() => {
                showTyping(false);
                if (sfx) sfx.playCelestialChime();
                appendDawnIntro(s, true, () => {
                  appendWireMessage('SYSTEM TELEMETRY', telemetryText, true, false, null, null, { type: 'dawn', step: 2 });
                  renderWireChoices();
                  updateMessengerBadge();
                });
              }, 700);
              return true;
            }
            appendDawnIntro(s, false);
            appendWireMessage('SYSTEM TELEMETRY', telemetryText, true, false, null, null, { type: 'dawn', step: 2 });
            appendChasmWireHistory();
          } else {
            appendDawnIntro(s, false);
            if (s < dawnStep) {
              if (s === 2 && dawnHistory[2] === 'bypassed') {
                appendWireMessage('SILVIA · NAVIGATOR', "Do not disturb the stones, Hermes. We don't know who stacked them, and the sun is rising. Walk away and head to the canyon.", false, false, null, null, { type: 'dawn', step: 2 });
                appendWireMessage('HERMES · CARTOGRAPHER', "You are right. Old stones in a dry wash might be an ancient marker, a raider trap, or simply a waste of precious daylight. I will leave them as they are and head west to the canyon mouth.", false, false, null, null, { type: 'dawn', step: 2 });
              } else if (d.choices) {
                const idx = (dawnHistory[s] !== undefined && d.choices[dawnHistory[s]]) ? dawnHistory[s] : 0;
                appendWireMessage('SILVIA · NAVIGATOR', d.choices[idx].silviaMsg, false, false, null, null, { type: 'dawn', step: s });
                appendWireMessage('HERMES · CARTOGRAPHER', d.choices[idx].hermesReply, false, false, null, null, { type: 'dawn', step: s });
              }
            }
          }
        }
        return false;
      }

      function makeChoicePill(tag, html, onClick) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'messenger-choice-pill';
        btn.innerHTML = `
          <span class="messenger-choice-tag">${tag}</span>
          <span class="messenger-choice-text">${html}</span>
        `;
        btn.addEventListener('click', onClick);
        return btn;
      }

      function handleDawnBypassAtStones() {
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        appendWireMessage('SILVIA · NAVIGATOR', "Do not disturb the stones, Hermes. We don't know who stacked them, and the sun is rising. Walk away and head to the canyon.", false, false, null, null, { type: 'dawn', step: 2 });
        wireChoicesGrid.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        dawnHistory[2] = 'bypassed';
        try {
          localStorage.setItem('order_cairn1_bypassed', 'true');
          localStorage.removeItem('order_cairn1_completed');
          localStorage.removeItem('order_seal_cairn_1');
          if (!localStorage.getItem('order_chasm_march_start')) {
            localStorage.setItem('order_chasm_march_start', String(Date.now()));
          }
        } catch (e) {}
        dawnStep = DAWN_DONE;
        persistDawn();
        showTyping(true);
        setTimeout(() => {
          showTyping(false);
          if (sfx) sfx.playChimeHover();
          appendWireMessage('HERMES · CARTOGRAPHER', "You are right. Old stones in a dry wash might be an ancient marker, a raider trap, or simply a waste of precious daylight. I will leave them as they are and head west to the canyon mouth.", false, true, () => {
            setTimeout(() => beginDawnStep(DAWN_DONE), 500);
          }, null, { type: 'dawn', step: 2 });
        }, 650);
      }

      function renderDawnPrompt() {
        if (!wireChoicesGrid || !wirePromptBox || !wireCompletedBar) return;
        if (dawnStep >= DAWN_DONE) {
          renderWireChoices();
          return;
        }
        const d = DAWN_THREAD[dawnStep];
        if (!d) {
          renderWireChoices();
          return;
        }
        const header = document.getElementById('wire-prompt-header-text');
        if (typeof window.updateSatchelVisibility === 'function') window.updateSatchelVisibility();
        wirePromptBox.style.display = 'block';
        wireCompletedBar.style.display = 'none';
        wireChoicesGrid.innerHTML = '';
        try {
          localStorage.setItem('order_field_wire_completed', 'true');
          localStorage.setItem('order_field_wire_step', '4');
        } catch (e) {}
        if (d.game) {
          if (header) header.textContent = 'Hermes stands before the river stones:';
          wireChoicesGrid.appendChild(makeChoicePill('🪨', 'Examine the slab and guide Hermes: lift the stones one by one.', () => {
            if (typeof window.openCairnOneModal === 'function') window.openCairnOneModal();
          }));
          wireChoicesGrid.appendChild(makeChoicePill('👣', 'Do not disturb the stones, Hermes. Walk away and head to the canyon.', () => {
            handleDawnBypassAtStones();
          }));
          return;
        }
        if (header) header.textContent = 'Choose your reply';
        if (Array.isArray(d.choices)) {
          d.choices.forEach((choice, idx) => {
            wireChoicesGrid.appendChild(makeChoicePill('0' + (idx + 1), formatJournalCallouts(choice.text), () => handleDawnChoice(choice, idx)));
          });
        }
        if (typeof scrollChatToActivePrompt === 'function') scrollChatToActivePrompt(false);
      }

      // Hermes types the intro of a dawn step, then the reply choices (or the Cairn I button) appear
      function beginDawnStep(i) {
        dawnStep = i;
        persistDawn();
        if (wirePromptBox) wirePromptBox.style.display = 'none';
        showTyping(true);
        setTimeout(() => {
          showTyping(false);
          if (sfx) sfx.playCelestialChime();
          appendDawnIntro(i, true, () => {
            if (dawnStep >= DAWN_DONE) {
              renderWireChoices();
            } else {
              renderDawnPrompt();
            }
            updateMessengerBadge();
          });
        }, 700);
      }

      function handleDawnChoice(choice, idx) {
        if (sfx && sfx.playSilviaDispatch) sfx.playSilviaDispatch();
        else if (sfx) sfx.playMechanicalClick();
        const currentDawnStep = dawnStep;
        appendWireMessage('SILVIA · NAVIGATOR', choice.silviaMsg, false, false, null, null, { type: 'dawn', step: currentDawnStep });
        wireChoicesGrid.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        dawnHistory[dawnStep] = idx;
        if (choice.isBypass) {
          try {
            localStorage.setItem('order_cairn1_bypassed', 'true');
            localStorage.removeItem('order_cairn1_completed');
            localStorage.removeItem('order_seal_cairn_1');
            if (!localStorage.getItem('order_chasm_march_start')) {
              localStorage.setItem('order_chasm_march_start', String(Date.now()));
            }
          } catch (e) {}
          dawnStep = DAWN_DONE;
        } else {
          dawnStep = dawnStep + 1;
        }
        persistDawn();
        showTyping(true);
        setTimeout(() => {
          showTyping(false);
          if (sfx) sfx.playChimeHover();
          appendWireMessage('HERMES · CARTOGRAPHER', choice.hermesReply, false, true, () => {
            if (currentDawnStep === 0 && !isStormOver()) {
              if (wirePromptBox) wirePromptBox.style.display = 'none';
              if (wireCompletedBar) wireCompletedBar.style.display = 'none';
              renderShelterStormWaitBox();
              updateMessengerBadge();
            } else {
              setTimeout(() => beginDawnStep(dawnStep), 500);
            }
          }, null, { type: 'dawn', step: currentDawnStep });
        }, 650);
      }

      // Cairn I solved in the game modal: the finale plays live when the chat opens next
      document.addEventListener('dawn:cairn1-solved', () => {
        if (dawnStep >= DAWN_DONE) return;
        const live = (wireCurrentStep === 4 && dawnStep === 2);
        dawnStep = DAWN_DONE;
        persistDawn();
        try {
          if (!localStorage.getItem('order_chasm_march_start')) {
            localStorage.setItem('order_chasm_march_start', String(Date.now()));
          }
        } catch (e) {}
        if (live) window.__dawnFinaleLive = true;
      });

      // =======================================================================
      // THE WHISPERING CHASM ON THE WIRE · at the North Portal Hermes asks her to draw the canyon on
      // her journal before he goes in; at the Oasis Gate, after it, he tells what the canyon gave them.
      // Only for a journey standing there: a save already past the Salt Playa never hears them.
      // =======================================================================
      const CHASM_WIRE_KEY = 'order_chasm_wire';   // { seenN, replyN }: 0 the North Portal, 1 the Oasis Gate, 2 the North Edge of the salt, 3 its south shore, 4 the Nomad Ruins at dusk
      const CHASM_WIRE_TELEMETRY = "✦ NOMAD'S PASSPHRASE RECORDED [MIRAGE] · NEW LEDGER LINE [X] + [E] = 17 · THE SALT PLAYA AWAITS ✦";
      const PLAYA_WIRE_TELEMETRY = "✦ PASSAGE KEYWORD RECORDED [CRYSTAL] · CHECK LINE [T] − [A] = 9 · THE SURVEYOR'S BALANCE IN THE CIPHER LEDGER · NEW GLYPH [Q] · [Q] + [E] = 16 RECORDED ✦";
      const WIRE_TELEMETRY = { 1: CHASM_WIRE_TELEMETRY, 3: PLAYA_WIRE_TELEMETRY };
      const CHASM_WIRE = [
        {
          divider: 'The North Portal · Before the Descent',
          hermesInitial: "I am here, Silvia. The North Portal.\n\nIt is narrower than I imagined: two red walls so tall that the sky is only a blue thread above my head, and so close that I can touch both of them with my arms open. The wind goes in ahead of me and comes back changed, full of soft voices, like people talking in the next room. Now I understand the name.\n\nSomebody stood here before us. The canyon walkers, the nomads who crossed these sands long ago, used this gorge as their road to the wells. On a flat stone by the entrance they carved their law, the same four laws that are printed on the page “The Whispering Chasm” in your journal. Never walk the same ground twice. Do not take the quick road. Find all six relic cairns, in order. Beware of the gorges that end in a wall.\n\nDown there I will only ever see the next turn. You can see the whole canyon from above. So before I take a single step, take your pencil: on the page “The Whispering Chasm”, draw the way from the North Portal to the exit marked Desert Oasis, keeping the four laws. Every time your line passes a true cairn, write its rune in the next box of the Nomad's Passphrase.\n\nThen I go in, and you guide me turn by turn, with your line in front of you.",
          choices: [
            {
              tag: '✏️',
              text: 'My line is drawn in my journal, Hermes. Light your lantern: I will guide you turn by turn.',
              silviaMsg: 'My line is drawn in my journal, Hermes, from the North Portal all the way to the oasis. Light your lantern: I will guide you turn by turn.',
              hermesReply: "Then the canyon is already ours, and it simply does not know it yet.\n\nLantern lit. Three skins of water, full. Boots tied twice. I am stepping through the portal now, Silvia. Open the Whispering Chasm and stay close: every time the gorge splits, I will stop and wait for your word."
            },
            {
              tag: '⏳',
              text: 'Give me a few minutes with my pencil first. Sit in the shade and drink something.',
              silviaMsg: 'Give me a few minutes with my pencil first, Hermes. Sit in the shade of the portal and drink something.',
              hermesReply: "Gladly. I am sitting in the shade with my back against the cool rock, listening to the voices. Take all the time you need: a line drawn calmly on paper is worth more than a hundred hurried steps down there.\n\nWhen your pencil reaches the oasis, open the Whispering Chasm and I will get up."
            },
            {
              tag: '👂',
              text: 'What are the voices saying, Hermes? Are they warning us?',
              silviaMsg: 'What are the voices saying, Hermes? Are they warning us?',
              hermesReply: "I pressed my ear to the rock. It is the wind in the cracks, I am almost sure... But the walkers say the voices belong to the pilgrims the gorge kept, and that they still point the way to the next cairn. Down there I can listen once on every stretch, and I will tell you where the whisper comes from.\n\nA whisper is only a hint, though. Your line in the journal is the real map. Draw it first, then open the Whispering Chasm and we go in together."
            }
          ]
        },
        {
          divider: 'The Oasis Gate · Dusk',
          hermesInitial: "Silvia, I am sitting on a warm stone just outside the canyon, and I cannot stop smiling.\n\nI came out a little before noon, and the salt was so bright and so hot that nobody could walk on it, so I waited out the hottest hours in the shade of the rocks. Now the sun is going down. Behind me the gorge is turning purple, and the whispers sound different now: softer, almost like people saying goodbye. I left every relic exactly where we found it: the bell, the lamp, the comb, the horn, the key and the shell. They belong to the pilgrims, not to us. We only took their letters, and the letters are already in your journal.\n\nM, I, R, A, G, E. MIRAGE. A strange password for people who live in the desert, don't you think? I have been turning it over all the way out. Out here a mirage is water that is not really there. Maybe the walkers chose it as a warning: trust the cairns, the laws and the map, never your thirst. Or maybe it is a word that opens something further on. I have learned not to throw any word away.\n\nAnd look up, Silvia. Across the top of the Oasis Gate somebody cut a great X into the rock, and under it, small and neat, in the same careful hand as the other lines of the Order: X + E = 17. The X, a letter of the secret alphabet we have never had! It goes straight into your Cipher Ledger. And keep the R of the bone comb in mind too, the third rune: the Ledger will ask for it soon.\n\nThe walkers call this end of the canyon the Oasis Gate. From here an old track runs south across the Salt Playa, a white plain as flat as a table, all the way to the wells. But something worries me. The sand by the gate is full of fresh tracks: camels, many of them, and boots, all heading south across the salt. Somebody passed through here not long ago, and they were in a hurry.",
          choices: [
            {
              tag: '🏆',
              text: 'MIRAGE is in my six boxes and the Line of the Gate is in my Cipher Ledger. Rest now, Hermes: you earned it.',
              silviaMsg: 'MIRAGE is written in the six boxes of the Nomad\'s Passphrase, and X + E = 17 is in my Cipher Ledger. Rest now, Hermes: you earned it.',
              hermesReply: "Written and recorded. Then tonight I sleep like one of those cairn stones.\n\nBut not before I have looked at the salt once more. The crust is thin in places, and under it there are holes full of brine, dark as ink. Tomorrow at first light I need a safe way across, Silvia, and that way is on the page “The Salt Playa (Dry Basin)” of your journal. Study it tonight and find me a path. I will call you from the edge of the salt the moment the sun is up."
            },
            {
              tag: '🐫', needsSeal: true,   // only when Hermes carries the Seal of Cairn I (not after the river stones were left alone)
              text: 'Those tracks worry me too. No fire tonight, and keep the Seal of Cairn I well hidden.',
              silviaMsg: 'Those tracks worry me too, Hermes. No fire tonight, and keep the Seal of Cairn I well hidden in your satchel.',
              hermesReply: "No fire, then. Cold figs for dinner and the stars for a lamp. The seal is at the very bottom of my satchel, wrapped in my spare shirt, and the satchel is under my head.\n\nWhoever made those tracks is ahead of us, on the same road. We will cross the salt carefully and keep our eyes open. Tomorrow at first light I need a safe way across, Silvia, and that way is on the page “The Salt Playa (Dry Basin)” of your journal. Study it tonight. I will call you from the edge of the salt the moment the sun is up."
            },
            {
              tag: '🗝️',
              text: 'Maybe MIRAGE opens something further on. Keep it like a key, Hermes.',
              silviaMsg: 'Maybe MIRAGE opens something further on, Hermes. Keep it like a key.',
              hermesReply: "Like a key. I have written it on the inside of my hat band, where the sun cannot fade it, next to the bearing of the watchtower.\n\nTomorrow the Salt Playa. The crust is thin in places, and under it there are holes full of brine, dark as ink. I need a safe way across, Silvia, and that way is on the page “The Salt Playa (Dry Basin)” of your journal. Study it tonight and find me a path. I sleep here, by the gate, and at first light I will call you from the edge of the salt."
            }
          ]
        },
        {
          divider: 'First Light · The North Edge',
          hermesInitial: "Good morning, Silvia. The sun is not up yet, but the sky over the salt has already turned pink, and the whole playa glows as if someone had lit it from underneath.\n\nI left the Oasis Gate in the dark and I am standing on the North Edge now, where the old track runs out onto the salt. It is the most beautiful thing I have ever seen, and it frightens me a little. From here the crust looks like one white sheet, polished and perfectly firm, all the way to the Sentinel Mesa on the horizon. But last night I tossed a pebble onto it near the gate, and it went straight through with a sound like a cork leaving a bottle. The brine underneath is black.\n\nThe camel tracks from the gate do not go onto the salt. They swing west and follow the rim. Whoever made them did not dare to cross.\n\nWe are not the first to stand here, though. At the west end of the edge there is an old surveyor's tripod of the Order, its legs bleached white by the salt and a red rag still tied to its head. Someone measured this basin long ago, slab by slab, and I am sure that measurement is the grid on the page “The Salt Playa (Dry Basin)” of your journal. And on the page “Study on the Dry Salt Playa” the Architect left a warning: walk with measured footsteps, because weight without balance always yields to the deep.\n\nSo this is how we will do it. I cannot see a single number on the salt, and the sinkholes look exactly like good crust. You have the grid. Walk me along the edge to the first slab, then choose every step with me. Before each one I will plant my staff and lean my weight on it, slowly, and you tell me when to stop. There will be no letters under my boots: they are on your page. Write each one in your Waypoint Log as I stand on its slab, because your page says the keyword must be transmitted to the Console before the South Shore will open. And beyond the stones lies the Great Salt Sump, where no grid was ever drawn. Keep the page “Study on the Dry Salt Playa” close.",
          choices: [
            {
              tag: '🧭',
              text: 'I have the grid open, Hermes. We begin where the page says, and every step keeps the Law of the Basin.',
              silviaMsg: 'I have the grid open in front of me, Hermes. We begin exactly where the page says, and every step keeps the Law of the Basin: one facet more or one facet less.',
              hermesReply: "One facet more or one less. You read a grid the way I read a sextant, Silvia.\n\nThen I will count the slabs from the tripod as I walk along the edge, and I will not lift a boot until you have checked it on the page. Open the Salt Playa and keep your pencil on the grid: from the moment I step off the edge, it is the only map we have."
            },
            {
              tag: '🤝',
              text: 'Take it slowly, Hermes. If the crust groans, come back. No keyword is worth a fall into the brine.',
              silviaMsg: 'Take it slowly, Hermes. If the crust groans under you, come back to the edge. No keyword is worth a fall into the brine.',
              hermesReply: "Slowly, I promise. I have tied my water skins to my belt with a long cord, so that I can throw them onto a firm slab if I ever need my hands, and I will not take a step until you say so.\n\nOpen the Salt Playa when you are ready. I am waiting on the edge, with my staff in my hand and the tripod at my back."
            },
            {
              tag: '🔭',
              text: 'Look at the tripod first, Hermes. Did the Order leave anything on it?',
              silviaMsg: 'Look at the tripod first, Hermes. Did the Order leave anything on it?',
              hermesReply: "You were right to ask. On its brass head, under a crust of salt, there is a little engraved circle, half black and half white: the sign of the Order. Next to it there is a line of tiny numbers that the salt has eaten away. And the telescope does not point at the mesa. It points straight down into the basin, along one line of slabs. Whoever stood here was surveying the one safe way across.\n\nI cannot read the numbers any more, but you have the page they came from. Open the Salt Playa and we start from the tripod."
            }
          ]
        },
        {
          divider: 'The South Shore · Afternoon',
          hermesInitial: "Silvia, I am sitting on solid sand with my back against a stone of the Order, and my legs are still shaking.\n\nC, R, Y, S, T, A, L. CRYSTAL. The letters were never on the salt: they were on your page all along, and the post of the Order did not open until you sent them. Then the Sump at noon, with no grid at all and a glare that made every plate the same. I was only your eyes down there: you asked, I knelt and looked, and the Study chose. Ridged, dry, cracks in threes, six times over. When I looked back from the shore, the haze had swallowed everything: the Sump, the stones, the tripod, the whole way we came. If we had walked where the salt looked firmest, I would be in the brine.\n\nThe stone behind me is a squat marker, as high as my waist, the kind the Order set at the end of every survey line. On its face, in the small neat hand we know by now: T − A = 9. Two letters of CRYSTAL, and no new one: I think it is a check. Whoever cut it wanted the next traveller to prove their reckoning before trusting it. If the A is already in your Cipher Ledger, see whether the T agrees.\n\nBut low on its foot, in smaller letters, there is a second line, and beside it a glyph we have never had: a circle with a dot in its middle and three little rays under it, like an eye that weeps light. It is the letter Q. Q + E = 16. A new letter, Silvia, and it goes straight into your Cipher Ledger.\n\nAnd in a niche in its side, wrapped in oiled cloth, there was this: a little brass balance no bigger than my hand, with two pans and a needle, and on its beam the same circle, half black and half white. I think it is how the surveyors weighed out two numbers when all they knew was their sum and their difference. I have drawn it for you in the Cipher Ledger. Lay a sum on one pan and a difference on the other, and see what it teaches you. Your Ledger is full of lines that come in pairs.\n\nThe Nomad Ruins are beyond the dunes, three hours' walk to the south if I keep to the hollows. And Silvia, the camel tracks are back. The riders I saw on the rim, the ones with the spyglass, came all the way around the salt while we crossed it, and their tracks go the same way we do.",
          choices: [
            {
              tag: '⚖️',
              text: 'I will try the balance on the pairs in my Ledger right now. Rest in the shadow of the marker, Hermes.',
              silviaMsg: 'I will try the Surveyor\'s Balance on the pairs in my Cipher Ledger right now, and check T − A = 9. Rest in the shadow of the marker, Hermes.',
              hermesReply: "The marker's shadow is just wide enough for one tired cartographer, and I am taking all of it.\n\nWeigh carefully, Silvia. Every letter you set in the Ledger now is a letter we will not have to fight for later. When I have my breath back, I will walk on through the dunes to the Nomad Ruins and call you when I get there. Three hours, if the sand is kind."
            },
            {
              tag: '💧',
              text: 'How much water do you have left? Drink first, Hermes. The balance can wait a minute.',
              silviaMsg: 'How much water do you have left, Hermes? Drink first. The balance can wait a minute.',
              hermesReply: "Enough, and now a little less, because I did as you said. The salt dries you from the inside, even when you are not thirsty.\n\nThank you for asking before the puzzle, Silvia. When the Ledger is weighed, I will walk on through the dunes to the Nomad Ruins, about three hours south, and call you when I get there."
            },
            {
              tag: '🐫',
              text: 'The tracks again… Keep the balance hidden, and watch the dunes before you go on.',
              silviaMsg: 'The tracks again… Keep the balance hidden in your satchel, Hermes, and watch the dunes for a while before you go on.',
              hermesReply: "Hidden, at the bottom of the satchel. I lay flat on the top of the dune for a long time with my spyglass. Nothing moves out there but the heat. Whoever they are, they are ahead of us, not behind.\n\nI will keep to the hollows between the dunes as far as the Nomad Ruins, three hours south, and call you when I get there. Weigh the Ledger in the meantime, Silvia."
            }
          ]
        },
        {
          divider: 'The Nomad Ruins · Dusk',
          hermesInitial: "Silvia, keep your voice low, even on the wire. I am lying flat behind a broken wall at Camp VII, the old nomad camp in the dunes south of the salt, and there are riders twenty paces from me.\n\nI walked the hollows between the dunes all afternoon, as I promised. The ruins came up out of the sand at sunset: a ring of mud-brick walls, a dry cistern, and three tall stones standing in the middle like people waiting for someone. I had only just reached them when I heard harness bells. The camels from the rim of the salt. They came in at dusk from the west, a dozen riders with scarves over their faces and a heavy wagon with an oilcloth tied over its load, and now they are lighting a fire by the cistern and shouting at each other over the animals.\n\nThey have not seen me. My hat is off, my lantern is out, and the satchel with the balance in it is under my chest.\n\nAnd Silvia, the three stones beside me are steles: tall slabs of sandstone carved all over with words, ten of them, crossing each other like the threads of a net. On the tallest one a bronze dial is set into the rock, with a needle that will not move, and under it, in letters older than the Order, one word: Al-Qibla. A sun compass. The nomads used it to find their way when the dunes moved and every track was gone.\n\nWhen the riders leave, I want to read those stones with you. Open the page “The Desert Lexicon & Al-Qibla” in your journal and keep it ready.",
          choices: [
            {
              tag: '🤫',
              text: 'Stay flat and do not move, Hermes. I have the page open: we read the steles the moment they ride away.',
              silviaMsg: 'Stay flat and do not move, Hermes. I have the page “The Desert Lexicon & Al-Qibla” open in front of me: we read the steles the moment they ride away.',
              hermesReply: "Flat as a lizard, and about as warm. I have been counting their camels to keep calm: eleven, and the wagon.\n\nThey are going now, most of them. Before they left, one of them crouched by the fire and scratched something into the stone of the hearth with the point of his knife, and the others laughed. Then the wagon rolled out south, into the dark, with the riders singing round it.\n\nBut not all of them, Silvia. Two stayed behind with two camels, to watch the trail they came by. One has rolled himself in a blanket by the fire. The other is walking a slow round with a torch, and his round passes the steles. I am ten paces from the middle one, and the moon is up.\n\nOpen the Desert Lexicon, Silvia. Station 12. We read the stones under his nose, quietly."
            },
            {
              tag: '👂',
              text: 'Can you hear what they are saying? Anything about the Astrolabe?',
              silviaMsg: 'Can you hear what they are saying, Hermes? Anything about the Astrolabe?',
              hermesReply: "Bits, over the noise of the camels. They were laughing at the salt. One of them said they had sat on the rim all morning waiting for a fool to fall through it, and that the fool walked across instead. I think the fool was me, Silvia, and I think the one who walked was you.\n\nNot a word about the Astrolabe. But when they rode off south into the dark, the wagon went with them, and its wheels cut deep, as if it carried something very heavy. One of them scratched something into the hearth with his knife before he went.\n\nAnd they left two men behind, Silvia, to watch their back trail: one asleep by the fire, one walking a round with a torch that passes right by the steles. The moon is up. Open the Desert Lexicon, Station 12, and let us read the stones without waking the camp."
            },
            {
              tag: '🐫',
              text: 'Are they the ones who took the Astrolabe? Look at their wagon, Hermes.',
              silviaMsg: 'Are they the ones who took the Astrolabe from the observatory? Look at their wagon, Hermes.',
              hermesReply: "I looked, as long as I dared. Deep iron wheels, like the ruts I followed down from the mountains. And on the oilcloth there is a mark, burned into the canvas, that I could not make out in the dusk. A bird, perhaps, or a flame.\n\nThe wagon is gone now, south, into the dark, and one of them stopped by the fire to scratch something into the hearth with his knife. I will look at it later. Two of them stayed behind with their camels: a sleeper by the fire, and a watcher with a torch who walks round the square, past the steles.\n\nFirst the steles, while the moon is up and his back is turned. Open the Desert Lexicon, Silvia. Station 12."
            }
          ]
        },
        {
          divider: 'Camp VIII · Noon',
          hermesInitial: "Silvia, I am at Camp VIII, and I am not sure I trust my own eyes.\n\nI left the cold hearth at first light and walked eight hours on the tail of the needle, 14° north-northeast, into the Great Erg. The sun is straight overhead. My last water is a swallow at the bottom of the skin, and the heat comes off the sand in sheets.\n\nThere is a low ring of stone here, and four basins standing in it. A falcon, a jackal, a scarab and a serpent, each with a bowl cut in its crown. I can hear water. I put my hand in the nearest bowl and it came up dry, and full of heat.\n\nOn a bronze plate over the gate someone cut this: only when the four seekers rest in their true shadow-hours will the living waters surge. Four seekers. The Cartographer, the Alchemist, the Nomad and the Astronomer. A relic each, and an hour each.\n\nIt is all on the page “The Oasis Clepsydra” of your journal: five testimonies, and a grid to keep them in. Work it with your pencil before you believe a word I see out here. The heat is telling me stories, and I would rather have yours.",
          choices: [
            {
              tag: '✏️',
              text: 'I have the page open. Tell me only what you see, and I will check it against the testimonies.',
              silviaMsg: 'I have the page “The Oasis Clepsydra” open. Tell me only what you see, Hermes, and I will check it against the five testimonies.',
              hermesReply: "Then I will sit in the thin shade and not drink that last swallow until you say so.\n\nOpen The Oasis Clepsydra. Every basin shows me three stories at once. You tell me which one the page allows, and I will hold that one and let the other two go."
            },
            {
              tag: '💧',
              text: 'Sit down before you look again. A man with an empty skin sees water everywhere.',
              silviaMsg: 'Sit down before you look again, Hermes. A man with an empty skin sees water everywhere.',
              hermesReply: "I am sitting. My back is against the stone and the sky is white. You are right to doubt the water: my hand found none. But the basins are real under my fingers, and the plate is real.\n\nOpen The Oasis Clepsydra and we will sort the true story from the heat, one basin at a time."
            },
            {
              tag: '📖',
              text: 'Give me a quiet minute with the five testimonies. Do not move until the grid is sure.',
              silviaMsg: 'Give me a quiet minute with the five testimonies, Hermes. Do not move until the grid is sure.',
              hermesReply: "Gladly. I will not take one step toward a bowl until your pencil is sure.\n\nThe page has everything: who carried what, who came before whom, and which beast they drank at. When you are ready, open The Oasis Clepsydra. I will describe what the heat puts in front of me, and you will throw out the lies."
            }
          ]
        }
      ];
      function chasmWire() {
        try { const w = JSON.parse(localStorage.getItem(CHASM_WIRE_KEY) || '{}'); return w && typeof w === 'object' ? w : {}; } catch (e) { return {}; }
      }
      function saveChasmWire(w) { try { localStorage.setItem(CHASM_WIRE_KEY, JSON.stringify(w)); } catch (e) {} }
      let chasmWirePlaying = false;

      // What was already said, drawn again when the chat opens (after the dawn)
      function appendChasmWireHistory() {
        const w = chasmWire();
        CHASM_WIRE.forEach((d, i) => {
          if (!w['seen' + i] || (chasmWirePlaying && w['reply' + i] === undefined)) return;
          appendWireDivider(d.divider);
          appendWireMessage(getCartographerTitle(), d.hermesInitial, false, false, null, null, { type: 'chasm', step: i });
          const c = d.choices[w['reply' + i]];
          if (!c) return;
          appendWireMessage('SILVIA · NAVIGATOR', c.silviaMsg, false, false, null, null, { type: 'chasm', step: i });
          appendWireMessage(getCartographerTitle(), c.hermesReply, false, false, null, null, { type: 'chasm', step: i });
          if (WIRE_TELEMETRY[i]) appendWireMessage('SYSTEM TELEMETRY', WIRE_TELEMETRY[i], true, false, null, null, { type: 'chasm', step: i });
        });
      }

      // Hermes speaks live, then her replies appear
      function beginChasmWire(i) {
        chasmWirePlaying = true;
        const w = chasmWire();
        w['seen' + i] = true;
        saveChasmWire(w);
        wirePromptBox.style.display = 'none';
        wireCompletedBar.style.display = 'none';
        showTyping(true);
        const token = window.__wireTypewriterToken || 0;
        setTimeout(() => {
          if (token !== (window.__wireTypewriterToken || 0)) return;   // the chat was drawn again: it is in the history
          showTyping(false);
          if (sfx) sfx.playCelestialChime();
          appendWireDivider(CHASM_WIRE[i].divider);
          appendWireMessage(getCartographerTitle(), CHASM_WIRE[i].hermesInitial, false, true, () => {
            chasmWirePlaying = false;
            renderWireChoices();
            updateMessengerBadge();
            scrollChatToActivePrompt(true);
          }, null, { type: 'chasm', step: i });
        }, 650);
      }

      function handleChasmWireChoice(i, idx) {
        const choice = CHASM_WIRE[i].choices[idx];
        if (sfx && sfx.playSilviaDispatch) sfx.playSilviaDispatch();
        else if (sfx) sfx.playMechanicalClick();
        wireChoicesGrid.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        appendWireMessage('SILVIA · NAVIGATOR', choice.silviaMsg, false, false, null, null, { type: 'chasm', step: i });
        const w = chasmWire();
        w['reply' + i] = idx;
        saveChasmWire(w);
        if (i === 1) playaMarch.start();   // he sleeps at the Oasis Gate and walks onto the salt at first light
        if (i === 3) lexiconMarch.start();   // he rests in the shadow of the marker, then walks through the dunes to the ruins
        chasmWirePlaying = true;
        wirePromptBox.style.display = 'none';
        showTyping(true);
        const token = window.__wireTypewriterToken || 0;
        setTimeout(() => {
          if (token !== (window.__wireTypewriterToken || 0)) return;   // the chat was drawn again: it is in the history
          showTyping(false);
          if (sfx) sfx.playChimeHover();
          appendWireMessage(getCartographerTitle(), choice.hermesReply, false, true, () => {
            if (WIRE_TELEMETRY[i]) {
              if (sfx) sfx.playCelestialChime();
              appendWireMessage('SYSTEM TELEMETRY', WIRE_TELEMETRY[i], true, false, null, null, { type: 'chasm', step: i });
            }
            chasmWirePlaying = false;
            renderWireChoices();
            scrollChatToActivePrompt(true);
          }, null, { type: 'chasm', step: i });
        }, 700);
      }

      // Its turn in renderWireChoices: true when it drew the prompt (or Hermes is speaking), false to let the bar show
      function chasmWireTurn(i) {
        if (chasmWirePlaying) {
          wirePromptBox.style.display = 'none';
          wireCompletedBar.style.display = 'none';
          return true;
        }
        const w = chasmWire();
        const header = document.getElementById('wire-prompt-header-text');
        if (!w['seen' + i]) {
          const gameModal = document.getElementById(i >= 5 ? 'modal-oasis-visions' : i >= 4 ? 'modal-desert-lexicon' : i >= 2 ? 'modal-salt-playa' : 'modal-whispering-chasm');
          if (document.body.getAttribute('data-active-view') !== 'view-field-wire' || (gameModal && gameModal.style.display !== 'none' && gameModal.style.display !== '')) {
            if (getMessengerUnreadCount() < 1) setMessengerUnreadCount(1);   // Hermes has something to say
            return false;
          }
          beginChasmWire(i);
          return true;
        }
        if (w['reply' + i] === undefined) {
          wirePromptBox.style.display = 'block';
          wireCompletedBar.style.display = 'none';
          wireChoicesGrid.innerHTML = '';
          if (header) header.textContent = 'Choose your reply';
          const hasSeal = localStorage.getItem('order_seal_cairn_1') === 'true' || localStorage.getItem('order_cairn1_completed') === 'true';
          CHASM_WIRE[i].choices.forEach((c, idx) => {
            if (c.needsSeal && !hasSeal) return;
            wireChoicesGrid.appendChild(makeChoicePill(c.tag, formatJournalCallouts(c.text), () => handleChasmWireChoice(i, idx)));
          });
          return true;
        }
        if (i === 0) {
          wirePromptBox.style.display = 'block';
          wireCompletedBar.style.display = 'none';
          wireChoicesGrid.innerHTML = '';
          if (header) header.textContent = 'Hermes is waiting at the North Portal:';
          wireChoicesGrid.appendChild(makeChoicePill('🧭', 'Walk into the Whispering Chasm with Hermes (Station 10)', () => {
            if (typeof window.openWhisperingChasmModal === 'function') window.openWhisperingChasmModal();
          }));
          return true;
        }
        if (i === 2) {
          wirePromptBox.style.display = 'block';
          wireCompletedBar.style.display = 'none';
          wireChoicesGrid.innerHTML = '';
          if (header) header.textContent = 'Hermes is waiting on the North Edge of the salt:';
          wireChoicesGrid.appendChild(makeChoicePill('🧂', 'Step onto the Salt Playa with Hermes (Station 11)', () => {
            if (typeof window.openSaltPlayaModal === 'function') window.openSaltPlayaModal();
          }));
          return true;
        }
        if (i === 4) {
          wirePromptBox.style.display = 'block';
          wireCompletedBar.style.display = 'none';
          wireChoicesGrid.innerHTML = '';
          if (header) header.textContent = 'Hermes is waiting by the steles of the Nomad Ruins:';
          wireChoicesGrid.appendChild(makeChoicePill('📜', 'Read the steles with Hermes (Station 12)', () => {
            if (typeof window.openDesertLexiconModal === 'function') window.openDesertLexiconModal();
          }));
          return true;
        }
        if (i === 5) {
          wirePromptBox.style.display = 'block';
          wireCompletedBar.style.display = 'none';
          wireChoicesGrid.innerHTML = '';
          if (header) header.textContent = 'Hermes is waiting in the shade at Camp VIII:';
          const done = localStorage.getItem('order_oasis_clepsydra_completed') === 'true';
          const held = localStorage.getItem('order_clepsydra_act1') === 'true';
          const label = done
            ? 'The spring is real. Look again with Hermes.'
            : held
              ? 'Engrave the clepsydra key with Hermes'
              : 'Stand with Hermes at the four wells (Station 13)';
          wireChoicesGrid.appendChild(makeChoicePill(done ? '💧' : held ? '⏳' : '☀️', label, () => {
            if (typeof window.openOasisVisions === 'function') window.openOasisVisions();
          }));
          return true;
        }
        return false;
      }

      // Out of the canyon: the Oasis Gate waits on the wire (a badge while the chat is closed)
      // and back from the canyon with the chat already open, Hermes speaks there and then
      ['chasm:cleared', 'chasm:closed', 'playa:cleared', 'playa:closed', 'lexicon:cleared', 'lexicon:closed'].forEach((ev) => document.addEventListener(ev, () => { if (wireCurrentStep === 4 && !chasmWirePlaying) renderWireChoices(); }));
      ['visions:cleared', 'visions:closed'].forEach((ev) => document.addEventListener(ev, () => { if (wireCurrentStep === 6 && !chasmWirePlaying) renderWireChoices(); }));

      function rewindToChasmWire(step) {
        if (sfx && typeof sfx.playMechanicalClick === 'function') sfx.playMechanicalClick();
        window.__wireTypewriterToken = (window.__wireTypewriterToken || 0) + 1;
        showTyping(false);
        chasmWirePlaying = false;
        const w = chasmWire();
        for (let i = step; i < CHASM_WIRE.length; i++) { delete w['seen' + i]; delete w['reply' + i]; }
        saveChasmWire(w);
        if (step <= 1) ['order_playa_march_start', 'order_playa_march_bypassed'].forEach((k) => localStorage.removeItem(k));
        renderWireExpedition();
        markMessengerAsRead();
      }

      function scrollChatToActivePrompt(smooth = false) {
        const doScroll = () => {
          const promptBox = document.getElementById('wire-prompt-box');
          const completedBar = document.getElementById('wire-completed-bar');
          const activeDeck = (promptBox && promptBox.style.display !== 'none')
            ? promptBox
            : ((completedBar && completedBar.style.display !== 'none') ? completedBar : null);

          const mk = document.getElementById('wire-new-marker');
          if (mk && wireMessagesStream) wireJumpTo(mk);   // the unread messages first
          else wireScrollEnd(wireMessagesStream, smooth);
        };
        doScroll();
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => {
            doScroll();
            setTimeout(doScroll, 80);
            setTimeout(doScroll, 220);
            setTimeout(doScroll, 450);
          });
        } else {
          setTimeout(doScroll, 80);
          setTimeout(doScroll, 250);
        }
      }
      window.scrollChatToActivePrompt = scrollChatToActivePrompt;

      function renderWireExpedition() {
        // Drawn again while Hermes was still speaking at the North Portal or the Oasis Gate: his words are saved, so they
        // come back whole with the history and her replies follow (the interrupted typing stops with the new token)
        if (chasmWirePlaying) { chasmWirePlaying = false; window.__wireTypewriterToken = (window.__wireTypewriterToken || 0) + 1; }
        if (wireBeatsPlaying) { wireBeatsPlaying = false; window.__wireTypewriterToken = (window.__wireTypewriterToken || 0) + 1; showTyping(false); }
        if (typeof syncSilviaWaypointBaseline === 'function') syncSilviaWaypointBaseline();
        if (wireTimesBaseline) setTimeout(() => { wireTimesBaseline = false; }, 0);   // the history drawn now has no hour on record; what comes after has
        try {
          const savedStep = localStorage.getItem('order_field_wire_step');
          if (savedStep !== null) wireCurrentStep = parseInt(savedStep, 10);
          const savedHistory = localStorage.getItem('order_field_wire_choices');
          if (savedHistory) {
            const parsed = JSON.parse(savedHistory);
            if (Array.isArray(parsed)) wireHistory = parsed;
          }
          const savedDawn = localStorage.getItem('order_dawn_step');
          if (savedDawn !== null) dawnStep = Math.max(0, Math.min(DAWN_DONE, parseInt(savedDawn, 10) || 0));
          const savedDawnChoices = localStorage.getItem('order_dawn_choices');
          if (savedDawnChoices) {
            const parsedDawn = JSON.parse(savedDawnChoices);
            if (Array.isArray(parsedDawn)) dawnHistory = parsedDawn;
          }
        } catch(e) {}

        if (!wireMessagesStream) return;
        wireMessagesStream.classList.add('is-restoring');
        let dawnFinalePlaying = false;
        resetWireChapters();
        wireMessagesStream.innerHTML = `
          <div class="messenger-date-pill" data-chapter="0">Today · The Desert Frontier (112° E)</div>
        `;

        // 0. Render protocol warning banner
        const banner = document.createElement('div');
        banner.className = 'chat-protocol-banner';
        banner.id = 'chat-protocol-banner';
        banner.innerHTML = `
          <div class="cpb-header">
            <span class="cpb-badge">✦ TELEGRAPH PROTOCOL NOTICE // VINCULUM ELECTRUM ✦</span>
          </div>
          <p class="cpb-text">
            Every transmission on this wire carries real consequences. The replies and paths chosen by the Navigator will directly alter the Cartographer's decisions, his trust, the recorded field notes, and how he addresses you across the desert. Choose with care.
          </p>
          <div class="cpb-status-line">
            <span>CARRIER: LOCKED</span>
            <span class="cpb-sep">·</span>
            <span>BRANCHING: ACTIVE</span>
            <span class="cpb-sep">·</span>
            <span>TIMELINE: OCT 2026</span>
          </div>
        `;
        banner.dataset.chapter = '0';
        wireMessagesStream.appendChild(banner);

        // Check if name was previously chosen in history or saved in session
        if (wireHistory[1] !== undefined && EXPEDITION_THREAD[1] && EXPEDITION_THREAD[1].choices[wireHistory[1]]) {
          const chosenName = EXPEDITION_THREAD[1].choices[wireHistory[1]].nameTitle;
          if (chosenName) setCartographerTitle(chosenName);
        } else if (localStorage.getItem('order_cartographer_title')) {
          setCartographerTitle(localStorage.getItem('order_cartographer_title'));
        } else {
          updateHeaderContactName('');
        }

        // Check if item was previously chosen in history
        if (wireHistory[2] !== undefined && EXPEDITION_THREAD[2] && EXPEDITION_THREAD[2].choices[wireHistory[2]]) {
          const chosenItem = EXPEDITION_THREAD[2].choices[wireHistory[2]].item;
          if (chosenItem) setSatchelExpeditionItem(chosenItem);
        }

        // 1. Initial opening transmission
        appendWireMessage(getCartographerTitle(), EXPEDITION_THREAD[0].hermesInitial, false, false, null, null, { type: 'expedition', step: 0 });

        // 2. Render previous conversation steps from history
        for (let s = 0; s < wireCurrentStep; s++) {
          const stepData = EXPEDITION_THREAD[s];
          if (!stepData) continue;
          if (!WIRE_FINAL_TELEMETRY[s]) appendLetterNotes(s);   // a final step answers them after its telemetry
          if (s === 4) {
            appendWireMessage(getCartographerTitle(), getHermesFinalForWatchtower(), false, false, null, null, { type: 'expedition', step: 4 });
            appendWireMessage('SYSTEM TELEMETRY', '✦ WAYPOINT SECURED · OUTER WATCHTOWER VI [112° E] · DESERT THRESHOLD REACHED ✦', true, false, null, null, { type: 'expedition', step: 4 });
            appendDawnHistory();
            if (EXPEDITION_THREAD[5] && EXPEDITION_THREAD[5].hermesInitial && wireCurrentStep >= 5) {
              appendStepIntro(5);
            }
          }
          if (s === 6) {
            appendWireMessage(getCartographerTitle(), EXPEDITION_THREAD[6].hermesFinal, false, false, null, null, { type: 'expedition', step: 6 });
            appendWireMessage('SYSTEM TELEMETRY', '✦ AL-QIBLA LOCKED [RAIDERS 194° SSW · TOWER II 14° NNE] · DESERT SIGIL VERIFIED [PHOENIX] · CLEPSYDRA TRAIL UNLOCKED ✦', true, false, null, null, { type: 'expedition', step: 6 });
            if (EXPEDITION_THREAD[7] && EXPEDITION_THREAD[7].hermesInitial && wireCurrentStep >= 7) {
              appendStepIntro(7);
            }
          }
          if (WIRE_FINAL_TELEMETRY[s]) {
            appendStepFinal(s);
            if (wireCurrentStep >= s + 1) appendStepIntro(s + 1);
          }
          if (stepData.choices) {
            const choiceIdx = (wireHistory[s] !== undefined && stepData.choices[wireHistory[s]]) ? wireHistory[s] : 0;
            const choice = stepData.choices[choiceIdx];
            if (choice) {
              if (s === 1 && choice.nameTitle) {
                setCartographerTitle(choice.nameTitle);
              }
              if (s === 2 && choice.item) {
                setSatchelExpeditionItem(choice.item);
              }
              appendWireMessage('SILVIA · NAVIGATOR', choice.silviaMsg, false, false, null, null, { type: 'expedition', step: s });
              if (s >= 10 && choice.hermesReply) {
                drawWireSeq(choice.hermesReply, { type: 'expedition', step: s, part: 'r' + choiceIdx });
              } else if (choice.beats && choice.beats.length === 3) {
                appendWireMessage(getCartographerTitle(), choice.beats[0] + '\n\n' + choice.beats[1], false, false, null, null, { type: 'expedition', step: s });
                appendWireMessage(getCartographerTitle(), choice.beats[2], false, false, null, null, { type: 'expedition', step: s });
              } else if (choice.hermesReply) {
                appendWireMessage(getCartographerTitle(), choice.hermesReply, false, false, null, null, { type: 'expedition', step: s });
              }
            }
          }
        }

        // 3. If reached completion step
        if (wireCurrentStep === 4) {
          appendWireMessage(getCartographerTitle(), getHermesFinalForWatchtower(), false, false, null, null, { type: 'expedition', step: 4 });
          appendWireMessage('SYSTEM TELEMETRY', '✦ WAYPOINT SECURED · OUTER WATCHTOWER VI [112° E] · DESERT THRESHOLD REACHED ✦', true, false, null, null, { type: 'expedition', step: 4 });
          dawnFinalePlaying = appendDawnHistory();
        } else if (wireCurrentStep === 6) {
          appendWireMessage(getCartographerTitle(), EXPEDITION_THREAD[6].hermesFinal, false, false, null, null, { type: 'expedition', step: 6 });
          appendWireMessage('SYSTEM TELEMETRY', '✦ AL-QIBLA LOCKED [RAIDERS 194° SSW · TOWER II 14° NNE] · DESERT SIGIL VERIFIED [PHOENIX] · CLEPSYDRA TRAIL UNLOCKED ✦', true, false, null, null, { type: 'expedition', step: 6 });
        } else if (WIRE_FINAL_TELEMETRY[Math.min(wireCurrentStep, WIRE_LAST_STEP)]) {
          appendStepFinal(Math.min(wireCurrentStep, WIRE_LAST_STEP));
        }
        if (!WIRE_FINAL_TELEMETRY[wireCurrentStep]) appendLetterNotes(wireCurrentStep);

        wireMessagesStream.classList.remove('is-restoring');
        wireFirstChapter = wireChapterIdx;   // the chat opens on the chapter in course
        wireFindUnread();
        applyWireMood();
        applyWireChapters();
        markWireSeen();
        if (!dawnFinalePlaying) {
          renderWireChoices();
          scrollChatToActivePrompt(false);
        }
      }

      function renderWireChoices() {
        if (!wireChoicesGrid || !wirePromptBox || !wireCompletedBar) return;
        wireOpenDeckH = 0;

        const promptHeader = document.getElementById('wire-prompt-header-text');
        if (promptHeader) promptHeader.textContent = 'Choose your reply';
        if (typeof window.updateSatchelVisibility === 'function') window.updateSatchelVisibility();
        if (typeof updateWireLiveTelemetryUI === 'function') updateWireLiveTelemetryUI();

        const isChasmDone = localStorage.getItem('order_whispering_chasm_completed') === 'true';
        const isLexiconDone = localStorage.getItem('order_desert_lexicon_completed') === 'true';
        const isClepsydraDone = localStorage.getItem('order_oasis_clepsydra_completed') === 'true';
        const isPlayaDone = localStorage.getItem('order_salt_playa_completed') === 'true';

        // Steps 8–24: the gates of Tower II (9), the crossing to the Sun Monolith (10), the Station 14 debrief (11),
        // first light at the Monolith (13), the walk down to the labyrinth (14), the Station 15 debrief (15),
        // dusk at the hardpan (17), the crossing to Cairn IV (18), the Station 16 debrief (19),
        // dusk at Cairn IV (21), the walk to the Arch (22), the Station 17 debrief (23) and the end of this leg (24)
        const showWaypointBar = (title, desc, persistStep) => {
          wirePromptBox.style.display = 'none';
          wireCompletedBar.style.display = 'flex';
          { const mapB = document.getElementById('btn-wire-to-map'), cerB = document.getElementById('btn-wire-ceremony'); if (mapB) mapB.hidden = false; if (cerB) cerB.hidden = true;
            // the button opens the map of the path she is on: the Desert until step 33, the Velvet Stage from 34, the Cold Dome from 69
            const n = Number(persistStep) || 0, path = n >= 69 ? 'peaks' : n >= 34 ? 'stage' : 'desert';
            if (mapB) { mapB.dataset.path = path; const label = mapB.querySelectorAll('span')[1]; if (label) label.textContent = path === 'peaks' ? (localStorage.getItem('order_cold_dome_completed') === 'true' ? 'Open the Peaks ➔' : 'Open the Cold Dome ➔') : path === 'stage' ? 'Open the Velvet Stage ➔' : 'Open the Grand Desert Map ➔'; } }
          const titleEl = wireCompletedBar.querySelector('.messenger-waypoint-title');
          const descEl = wireCompletedBar.querySelector('.messenger-waypoint-desc');
          if (titleEl) titleEl.textContent = title;
          if (descEl) {
            delete descEl.dataset.marchLegStep;
            descEl.textContent = desc || '';
          }
          try {
            localStorage.setItem('order_field_wire_completed', 'true');
            localStorage.setItem('order_field_wire_step', String(persistStep));
          } catch (e) {}
          return descEl;
        };
        // Steps 10, 14, 18 and 22: Hermes walks to the next station. The trek bar renders a live cartographic progress route,
        // then the arrival bar stays until the station is solved. Returns true while that leg is not finished.
        const showMarchLeg = (leg) => {
          leg.march.start();   // a save that stands here without a start time (e.g. after a tester replay) sets out now
          if (deliverMarchEvents(leg.step, leg)) return true;   // an event of the road is reaching her: the deck waits for it
          if (leg.march.over() && marchPending(leg.step)) {
            // he arrived with her question still open: if she is watching he types what he chose, then the arrival shows
            if (wireWatching() && !wireBeatsPlaying) { marchExpire(leg.step, true, () => { updateMessengerBadge(); renderWireChoices(); }); return true; }
            marchExpire(leg.step, false);
          }
          if (leg.campedTitle && leg.march.camped()) {
            showWaypointBar(leg.campedTitle, leg.campedDesc, leg.step);
            return true;
          }
          if (!leg.march.over()) {
            const descEl = showWaypointBar(leg.walkingTitle, '', leg.step);
            showMarchChoice(leg.step);   // a question from the road waits above the trek bar
            let wasWalking = false;
            const updateTrek = () => {
              if (!wireBeatsPlaying && deliverMarchEvents(leg.step, leg)) return;
              const arrived = leg.march.over() || leg.march.camped();
              if (!wireCompletedBar || wireCompletedBar.style.display === 'none' || arrived) {
                if (window.__wireMarchTimer) { clearInterval(window.__wireMarchTimer); window.__wireMarchTimer = null; }
                if (arrived && wasWalking) {
                  wasWalking = false;
                  if (sfx && typeof sfx.playMarchArrivalBell === 'function') { try { sfx.playMarchArrivalBell(); } catch (e) {} }
                }
                if (arrived) renderWireChoices();
                return;
              }
              wasWalking = true;
              if (!descEl) return;
              const prog = leg.march.progress();
              const pct = Math.max(0, Math.min(100, Math.round(prog * 100)));
              const slots = marchSlots(leg.step);
              const evState = marchEvState()[leg.step] || [];
              if (descEl.dataset.marchLegStep !== String(leg.step)) {
                descEl.dataset.marchLegStep = String(leg.step);
                const pipsHtml = slots.map((sl, idx) => {
                  const leftPct = Math.round((sl.at || 0.5) * 100);
                  return `<span class="wmt-event-pip" data-pip-idx="${idx}" style="left:${leftPct}%;" title="En-route dispatch (${leftPct}%)"></span>`;
                }).join('');
                descEl.innerHTML = leg.walkingDesc
                  + `<div class="wire-march-track-wrap" aria-label="Expedition march progress: ${pct}%">`
                  + `<div class="wmt-head"><span class="wmt-eta"></span><span class="wmt-pct"></span></div>`
                  + `<div class="wire-march-track"><div class="wmt-fill"></div>${pipsHtml}<span class="wmt-walker" aria-hidden="true">🥾</span></div>`
                  + `</div>`
                  + (isCarlesTester() ? '<div style="margin-top:8px;"><button type="button" class="btn-admin-skip-march" style="padding:4px 12px; background:rgba(251,191,36,0.18); border:1px solid #fbbf24; border-radius:4px; color:#fde68a; font-family:\'Cinzel\',serif; cursor:pointer;">⏩ Tester: skip the walk</button></div>' : '');
                const skipBtn = descEl.querySelector('.btn-admin-skip-march');
                if (skipBtn) skipBtn.onclick = (e) => { e.stopPropagation(); leg.march.skip(); };
                if (leg.cinematic && window.EclipseCinematic) window.EclipseCinematic.attach(descEl, leg.cinematic);
              }
              const etaEl = descEl.querySelector('.wmt-eta');
              const pctEl = descEl.querySelector('.wmt-pct');
              const fillEl = descEl.querySelector('.wmt-fill');
              const walkerEl = descEl.querySelector('.wmt-walker');
              const wrapEl = descEl.querySelector('.wire-march-track-wrap');
              if (etaEl) etaEl.textContent = '⏱️ ' + leg.etaLabel + ' IN ' + leg.march.eta().toUpperCase();
              if (pctEl) pctEl.textContent = pct + '% ROUTE';
              if (fillEl) fillEl.style.width = pct + '%';
              if (walkerEl) walkerEl.style.left = pct + '%';
              if (wrapEl) wrapEl.setAttribute('aria-label', `Expedition march progress: ${pct}%`);
              slots.forEach((sl, idx) => {
                const pip = descEl.querySelector(`.wmt-event-pip[data-pip-idx="${idx}"]`);
                if (pip) pip.classList.toggle('is-done', evState.some((e) => (sl.pool || []).some((p) => p.id === e.id)));
              });
            };
            updateTrek();
            if (window.__wireMarchTimer) clearInterval(window.__wireMarchTimer);
            window.__wireMarchTimer = setInterval(updateTrek, window.__wireFast ? 30000 : 1000);
            return true;
          }
          if (leg.doneKey && localStorage.getItem(leg.doneKey) !== 'true') {
            showWaypointBar(leg.arrivedTitle, leg.arrivedDesc, leg.step);
            return true;
          }
          return false;
        };
        // The end of a chapter is a moment of its own: the last message has been read, the bar offers "Close the chapter", and the
        // ceremony (hub/js/wire-ceremony.js) tells how it ended and how the next one opens. Only then does the next chapter speak.
        const showChapterClose = (step) => {
          const closing = window.WireCeremony.closing(step), opening = window.WireCeremony.opening(step);
          showWaypointBar('Chapter ' + closing.num + ' complete · ' + closing.title, 'Hermes has closed the book on this chapter. When you are ready, close it too and begin Chapter ' + opening.num + ': ' + opening.title + '.', wireCurrentStep);
          const mapB = document.getElementById('btn-wire-to-map'), cerB = document.getElementById('btn-wire-ceremony'), tx = document.getElementById('btn-wire-ceremony-text');
          if (mapB) mapB.hidden = true;
          // The Desert Path ends with a scene of its own before the book of the chapter closes (hub/js/desert-farewell.js)
          const farewell = step === 33 && window.DesertFarewell && window.DesertFarewell.pending();
          if (farewell) showWaypointBar('Dawn at the gates of Tower II', 'Hermes and Aurelia leave for the third tower at first light, and the Servant has come to the bronze doors. Be there to say goodbye.', wireCurrentStep);
          if (tx) tx.textContent = farewell ? '🌅 Dawn at the gates ➔' : 'Close the chapter ➔';
          if (cerB) {
            cerB.hidden = false;
            cerB.onclick = () => {
              if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
              const ceremony = () => { cerB.disabled = true; window.WireCeremony.open(step, wireCeremonyContext(step), () => { cerB.disabled = false; wireCloseChapter(step); renderWireChoices(); }); };
              if (step === 33 && window.DesertFarewell && window.DesertFarewell.pending()) window.DesertFarewell.open(ceremony);
              else ceremony();
            };
          }
        };
        // A night (or a day) passes where no station stands between two talks: Hermes said "I will wire you at first light", so the
        // next talk waits for her tap on the bar instead of arriving in the same breath.
        const wireRestHold = (step) => {
          const r = WIRE_RESTS[step];
          if (!r || wireRested(step)) return false;
          const descEl = showWaypointBar(r.title, '', step);
          { const mapB = document.getElementById('btn-wire-to-map'); if (mapB) mapB.hidden = true; }
          if (descEl) {
            descEl.innerHTML = r.desc + '<div><button type="button" class="btn-wire-dream btn-wire-rest" id="btn-wire-rest">' + r.button + '</button></div>';
            const b = descEl.querySelector('#btn-wire-rest');
            if (b) b.onclick = (e) => {
              e.stopPropagation();
              if (b.disabled) return;
              b.disabled = true;
              if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
              wireRest(step);
              const win = document.getElementById('view-field-wire');
              if (win && !window.__wireFast) { win.classList.remove('wire-timeskip'); void win.offsetWidth; win.classList.add('wire-timeskip'); setTimeout(() => win.classList.remove('wire-timeskip'), 1700); }
              setTimeout(() => renderWireChoices(), window.__wireFast ? 0 : 800);
            };
          }
          return true;
        };
        const advanceTo = (step) => {
          if (WIRE_CHAPTERS[step] && window.WireCeremony && window.WireCeremony.has(step) && !wireChapterClosed(step)) { showChapterClose(step); return; }
          wireCurrentStep = step;
          try { localStorage.setItem('order_field_wire_step', String(step)); } catch (e) {}
          applyWireMood();
          appendStepIntro(step, true);
        };

        // The door of the next room of Tower III waits for its pause (hub/js/stage-pause.js), then for the seal on its
        // sheet (hub/js/sheet-seals.js). The bar says which, and the chat looks again every half minute.
        const roomDoor = (node) => ({
          wait: window.EclipseStagePause ? window.EclipseStagePause.opensIn(node) : '',
          face: window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(node) : ''
        });
        const holdForDoor = (node, title, room, step) => {
          const door = roomDoor(node);
          if (!door.wait && !door.face) return false;
          const doorText = (d) => (d.wait ? '🕯 Interval. ' : '') + 'Next: ' + room + '. ' + (d.wait ? 'Its door opens in ' + d.wait + '.' : 'Its door opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(node) : 'its page in your journal') + '.');
          const descEl = showWaypointBar(title, doorText(door), step);
          if (window.__wireDoorTimer) clearInterval(window.__wireDoorTimer);
          window.__wireDoorTimer = setInterval(() => {
            const d = roomDoor(node);
            if (!wireCompletedBar || wireCompletedBar.style.display === 'none' || (!d.wait && !d.face)) {
              clearInterval(window.__wireDoorTimer); window.__wireDoorTimer = null;
              if (!d.wait && !d.face) renderWireChoices();
            } else if (descEl && wireCurrentStep === step) descEl.textContent = doorText(d);   // the hours count down, and the seal follows the interval
          }, 30000);
          return true;
        };
        if (wireBeatsPlaying) { if (!wireAskPending) { wirePromptBox.style.display = 'none'; wireCompletedBar.style.display = 'none'; } return; }   // Hermes is still speaking: the deck waits for him
        if (wireCurrentStep === 36) {
          if (holdForDoor(41, 'Fragment I Is Set · 1 of 9', 'The Camera Obscura (Station 21)', 36)) return;
          advanceTo(37);   // the candles have burned down: the stair to the dark room
        }
        if (wireCurrentStep === 38) {
          if (localStorage.getItem('order_camera_obscura_completed') !== 'true') {
            showWaypointBar('The Camera Obscura · Station 21 Awaits', 'Open Path III on the Quest Map and help Hermes read the city on the wall. Keep the page “The Camera Obscura” close.', 38);
            return;
          }
          advanceTo(39);   // Station 21 solved: the narrow house, the warm ashes and Fragment II
        }
        if (wireCurrentStep === 40) {
          if (holdForDoor(42, 'Fragment II Is Set · 2 of 9', 'The Whispering Gallery (Station 22)', 40)) return;
          advanceTo(41);   // the hearth has gone out: the second stair, down to the whispers
        }
        if (wireCurrentStep === 42) {
          if (localStorage.getItem('order_whispering_gallery_completed') !== 'true') {
            showWaypointBar('The Whispering Gallery · Station 22 Awaits', 'Open Path III on the Quest Map and stand with Hermes in the gallery. Keep the page “The Whispering Gallery” close.', 42);
            return;
          }
          advanceTo(43);   // Station 22 solved: the words of the Ashes, the mirrored tune and Fragment III
        }
        // Stations 23 to 28: four steps a room. The close of the room before waits for this door (pause, then seal); the way in
        // waits for the room to be won; then the balance. Same rule as Stations 21 and 22 above.
        {
          const room = STAGE_WIRE_ROOMS.find((r) => wireCurrentStep === r.start - 1 || wireCurrentStep === r.start + 1);
          if (room && wireCurrentStep === room.start - 1) {
            if (holdForDoor(room.node, room.prev, room.name + ' (Station ' + room.station + ')', wireCurrentStep)) return;
            advanceTo(room.start);
          } else if (room && wireCurrentStep === room.start + 1) {
            if (localStorage.getItem(room.flag) !== 'true') {
              showWaypointBar(room.name + ' · Station ' + room.station + ' Awaits', room.awaits, wireCurrentStep);
              return;
            }
            advanceTo(room.start + 2);
          }
        }
        // Tower I, the return: the mirror is whole, the book of the Stage Path closes (wire-ceremony.js, 69) and the dove flies north
        if (wireCurrentStep === 68) advanceTo(69);
        if (wireCurrentStep === 70) {
          if (showMarchLeg(MARCH_LEGS[70])) return;
          advanceTo(71);   // at the door of the dome, at dusk
        }
        {
          const watchFor = (node) => (window.EclipsePeakWatch && window.EclipsePeakWatch.opensIn ? window.EclipsePeakWatch.opensIn(node) : '');
          const room = PEAK_WIRE_ROOMS.find((r) => wireCurrentStep === r.start - 1 || wireCurrentStep === r.start + 1);
          if (room && wireCurrentStep === room.start - 1 && room.node !== 49) {
            const wait = watchFor(room.node);
            if (wait) {
              const watchText = (w) => '🕯 Watch. Next: ' + room.name + (room.station ? ' (Station ' + room.station + ')' : '') + '. The watch ends in ' + w + '.';
              const watchEl = showWaypointBar(room.prev, watchText(wait), wireCurrentStep);
              const watchStep = wireCurrentStep;
              if (window.__wireDoorTimer) clearInterval(window.__wireDoorTimer);
              window.__wireDoorTimer = setInterval(() => {
                const w = watchFor(room.node);
                if (!wireCompletedBar || wireCompletedBar.style.display === 'none' || !w) {
                  clearInterval(window.__wireDoorTimer); window.__wireDoorTimer = null;
                  if (!w) renderWireChoices();
                } else if (watchEl && wireCurrentStep === watchStep) watchEl.textContent = watchText(w);   // the hours count down
              }, 30000);
              return;
            }
            advanceTo(room.start);
          } else if (room && wireCurrentStep === room.start + 1) {
            if (localStorage.getItem(room.flag) !== 'true') {
              // a room whose page carries a seal (the Cold Dome, hub/js/sheet-seals.js) asks for it first
              const face = window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(room.node) : '';
              const awaits = face ? 'Its door opens with the seal printed on ' + window.EclipseSheetSeals.page(room.node) + ': scan it with your camera, then open the Peaks on the Quest Map.' : room.awaits;
              showWaypointBar(room.name + (room.station ? ' · Station ' + room.station : '') + ' Awaits', awaits, wireCurrentStep);
              return;
            }
            if (room.ready && !localStorage.getItem(room.ready)) { showWaypointBar(room.readyName, room.readyAwaits, wireCurrentStep); return; }
            advanceTo(room.start + 2);
          }
        }
        if (wireCurrentStep >= WIRE_LAST_STEP) {
          showWaypointBar('The Order Thanks Its Keeper', 'The three paths are walked and the Vault of the Grand Eclipse is open. The Hub stays open as a keepsake: every room can be played again.', WIRE_LAST_STEP);
          // the first time she reaches the end, the Order's own piece plays once over the line (assets/audio/stage/music/peaks_keeper.mp3)
          if (localStorage.getItem('order_keeper_heard') !== 'true' && window.EclipseAmbience && window.EclipseAmbience.sting && window.EclipseAmbience.sting('peaks_keeper', 1.6)) {
            try { localStorage.setItem('order_keeper_heard', 'true'); } catch (e) {}
          }
          return;
        }
        if (wireCurrentStep === 8) {
          // The Four Wells are behind him: Hermes reaches the gates of Tower II (Sheet 13A)
          if (!isCarlesTester() && !gatesMarch.over()) { window.ensureGatesMarch(); showMarchLeg(GATES_LEG); return; }
          rememberGateSeal();
          advanceTo(9);   // only the divider of the gates: the encounter itself is the 3D scene, and step 9 has no chat
        }
        if (wireCurrentStep === 9 && localStorage.getItem('order_gates_scene_completed') !== 'true') {
          // Hermes stands before the Servant: the scene is played on the Grand Desert Map, and the wire waits for it
          showWaypointBar('At the Gates of Tower II · Hermes Waits', 'Hermes is on the top step, face to face with the Servant. Open the Grand Desert Map and stand with him (the page “At the Gates of Tower II”).', 9);
          return;
        }
        if (wireCurrentStep === 9) {
          // Hermes sets out for the Monolith: what Silvia chose at the gates is gone from the wire, so he simply goes
          wireHistory[9] = 0;
          wireCurrentStep = 10;
          try { localStorage.setItem('order_field_wire_step', '10'); localStorage.setItem('order_field_wire_choices', JSON.stringify(wireHistory)); } catch (e) {}
          if (MARCH_STARTED_BY_ANSWER[9]) MARCH_STARTED_BY_ANSWER[9].start();
          wireBeatsPlaying = true;
          setTimeout(() => speakHermes(EXPEDITION_THREAD[10].hermesFinal, 10, () => {
            appendWireMessage('SYSTEM TELEMETRY', WIRE_FINAL_TELEMETRY[10](), true, false, null, null, { type: 'expedition', step: 10 });
            renderWireChoices();
            updateMessengerBadge();
          }), window.__wireFast ? 30 : 700);
        }
        if (wireCurrentStep === 10) {
          if (showMarchLeg(MARCH_LEGS[10])) return;
          advanceTo(11);   // Station 14 solved: the debrief (and the blue on the rim of the niche)
        }
        if (wireCurrentStep === 12) {
          if (wireRestHold(12)) return;   // the night under the Monolith
          advanceTo(13);   // first light at the Sun Monolith, before the walk down to the labyrinth
        }
        if (wireCurrentStep === 14) {
          if (showMarchLeg(MARCH_LEGS[14])) return;
          advanceTo(15);   // Station 15 solved: the raiders' camp and the gold star
        }
        if (wireCurrentStep === 16) {
          // He sleeps through the heat in the rocks, and dreams of 1998: the page “The Five Geodetic Cairns”
          // (hub/js/stations/s15b-stones-dream.js). The dusk waits until the dream has been lived.
          // (Read from the save itself: this chat is drawn before the scene's script has loaded.)
          let dreamt = false;
          try { dreamt = !!(JSON.parse(localStorage.getItem('order_stones_dream') || '{}') || {}).done; } catch (e) { dreamt = false; }
          if (!dreamt && localStorage.getItem('order_sandstone_labyrinth_completed') === 'true') {
            const descEl = showWaypointBar('Hermes Sleeps in the Rocks · A Dream of 1998', '', 16);
            if (descEl) {
              descEl.innerHTML = 'He will not cross the hardpan before dark. While he sleeps he dreams of his first expedition, and at dusk he will tell it to you. Next: enter the dream of 1998, the page “The Five Geodetic Cairns”.'
                + '<div><button type="button" class="btn-wire-dream" id="btn-wire-dream">🕰️ Enter the dream of 1998 ➔</button></div>'
                + (isCarlesTester() ? '<div style="margin-top:8px;"><button type="button" class="btn-admin-skip-dream" style="padding:4px 12px; background:rgba(251,191,36,0.18); border:1px solid #fbbf24; border-radius:4px; color:#fde68a; font-family:\'Cinzel\',serif; font-size:0.72rem; cursor:pointer;">⏩ Skip the dream (tester)</button></div>' : '');
              const enter = descEl.querySelector('#btn-wire-dream');
              if (enter) enter.onclick = (e) => { e.stopPropagation(); if (typeof window.openStonesDreamModal === 'function') window.openStonesDreamModal(() => renderWireChoices()); };
              const skip = descEl.querySelector('.btn-admin-skip-dream');
              if (skip) skip.onclick = (e) => { e.stopPropagation(); try { localStorage.setItem('order_stones_dream', JSON.stringify({ done: true, skipped: true })); } catch (err) {} renderWireChoices(); };
            }
            return;
          }
          advanceTo(17);   // dusk at the edge of the hardpan: the shepherd and the veiled woman
        }
        if (wireCurrentStep === 18) {
          if (showMarchLeg(MARCH_LEGS[18])) return;
          advanceTo(19);   // Station 16 solved: the song, the pebble and the raiders splitting up
        }
        if (wireCurrentStep === 20) {
          if (wireRestHold(20)) return;   // the day of heat between the pillars
          advanceTo(21);   // dusk at Cairn IV: the November sun and the midsummer courtyard
        }
        if (wireCurrentStep === 22) {
          if (showMarchLeg(MARCH_LEGS[22])) return;
          if (localStorage.getItem(ALTAR_SEALS_KEY) === null) {
            try { localStorage.setItem(ALTAR_SEALS_KEY, String(countCairnSeals())); } catch (e) {}
          }
          advanceTo(23);   // Station 17 solved: the light that answered, and the smoke over Tower II
        }
        if (wireCurrentStep === 24) {
          advanceTo(25);   // noon under the Arch: the smoke over Tower II and the walk toward it
        }
        if (wireCurrentStep === 26) {
          if (showMarchLeg(MARCH_LEGS[26])) return;
          if (localStorage.getItem(WELL_SEALS_KEY) === null) {
            try { localStorage.setItem(WELL_SEALS_KEY, String(countCairnSeals())); } catch (e) {}
          }
          advanceTo(27);   // Station 18 solved: the Servant by the well, and what he said about the light
        }
        if (wireCurrentStep === 28) {
          // 'She receives no one until the five seals are home': without Cairn I the audience waits
          if (countCairnSeals() < 5) {
            showWaypointBar('The Servant Is Safe · Seals ' + countCairnSeals() + ' / 5', 'The Oracle receives no one until the five seals are home. The first still sleeps by the dry wash: open Station 19 on the Grand Desert Map, and the Servant will show you the way back to Cairn I.', 28);
            return;
          }
          advanceTo(29);   // dawn at the inner stair of Tower II
        }
        if (wireCurrentStep === 30) {
          if (showMarchLeg(MARCH_LEGS[30])) return;
          advanceTo(31);   // Station 19 solved: Aurelia, the WHEN, and the raiders gone east
        }
        if (wireCurrentStep === 32) {
          advanceTo(33);   // the Stage Path begins: the morning of departure, the letter and the new sheets
        }
        if (wireCurrentStep === 34) {
          if (showMarchLeg(MARCH_LEGS[34])) return;
          advanceTo(35);   // Station 20 solved: inside the gate, Fragment I and the note sealed with ash
        }

        if (wireCurrentStep === 6) {
          if (!isClepsydraDone) {
            if (window.isNextAdventureHeld && window.isNextAdventureHeld()) {
              wirePromptBox.style.display = 'none';
              wireCompletedBar.style.display = 'flex';
              const titleEl = wireCompletedBar.querySelector('.messenger-waypoint-title');
              const descEl = wireCompletedBar.querySelector('.messenger-waypoint-desc');
              if (titleEl) titleEl.textContent = 'Camp VII · Resting Until the Road Opens';
              if (descEl) descEl.textContent = 'Hermes is asleep by the cold hearth, with the needle of Al-Qibla pointing the way the raiders rode. The next stretch of the road is not open yet: he will call you on the Field Wire the moment it is.';
              try {
                localStorage.setItem('order_field_wire_completed', 'true');
                localStorage.setItem('order_field_wire_step', '6');
              } catch(e) {}
              return;
            }
            // Carles plays Station 13 at once: the eight-hour crossing does not seal the wire.
            if (!isCarlesTester() && !clepsydraMarch.over()) { showMarchLeg(CLEPSYDRA_LEG); return; }
            chasmWireTurn(5);
            return;
          } else {
            // Clepsydra is completed! Advance to Step 7 (the Camp VIII debrief)
            wireCurrentStep = 7;
            try {
              localStorage.setItem('order_field_wire_step', '7');
            } catch(e) {}
            if (EXPEDITION_THREAD[7] && EXPEDITION_THREAD[7].hermesInitial) {
              appendStepIntro(7);
            }
          }
        }

        if (wireCurrentStep === 4 && !isChasmDone && !isDawnDone()) {
          if (dawnStep >= 1 && !isStormOver()) {
            wirePromptBox.style.display = 'none';
            wireCompletedBar.style.display = 'none';
            renderShelterStormWaitBox();
            return;
          }
          removeShelterStormWaitBox();
          // The dawn after the storm: the Great Silence, the dry river and Cairn I
          renderDawnPrompt();
          return;
        }

        if (wireCurrentStep === 4) {
          if (!isChasmDone && isChasmMarchOver() && chasmWireTurn(0)) return;
          if (isChasmDone && !isPlayaDone && !isLexiconDone && chasmWireTurn(1)) return;
          if (isChasmDone && !isPlayaDone && !isLexiconDone && chasmWire().reply1 !== undefined && playaMarch.over() && chasmWireTurn(2)) return;
          if (isPlayaDone && !isLexiconDone && chasmWire().reply2 !== undefined && chasmWireTurn(3)) return;
          // her answer on the south shore sends him through the dunes; at the ruins, at dusk, he calls again
          if (isPlayaDone && !isLexiconDone && chasmWire().reply3 !== undefined) {
            if (!lexiconMarch.over()) { showMarchLeg(LEXICON_LEG); return; }
            if (chasmWireTurn(4)) return;
          }
          if (!isChasmDone) {
            wirePromptBox.style.display = 'none';
            wireCompletedBar.style.display = 'flex';
            const titleEl = wireCompletedBar.querySelector('.messenger-waypoint-title');
            const descEl = wireCompletedBar.querySelector('.messenger-waypoint-desc');
            const isBypassed = localStorage.getItem('order_cairn1_bypassed') === 'true';
            const marchOver = isChasmMarchOver();

            if (!marchOver) {
              if (titleEl) {
                titleEl.textContent = isBypassed
                  ? '✦ Western Shelf Trek in Progress · Heading to North Portal ✦'
                  : '✦ 26-Hour Trek in Progress · Heading to North Portal ✦';
              }
              const updateTrekTimer = () => {
                if (!wireCompletedBar || wireCompletedBar.style.display === 'none' || isChasmMarchOver()) {
                  if (window.__chasmMarchTimer) {
                    clearInterval(window.__chasmMarchTimer);
                    window.__chasmMarchTimer = null;
                  }
                  if (isChasmMarchOver()) renderWireChoices();
                  return;
                }
                if (window.isChasmCamped()) {
                  if (titleEl) titleEl.textContent = '✦ Camp in Sight of the North Portal ✦';
                  if (descEl) descEl.textContent = 'Hermes has reached the great red wall and made camp in sight of the North Portal. He is resting before the descent and will call you on the Field Wire when he is ready to go in. Meanwhile, study the page “The Whispering Chasm” of your journal.';
                  return;
                }
                const start = parseInt(localStorage.getItem('order_chasm_march_start') || '0', 10);
                const elapsed = start ? Date.now() - start : 0;
                const remMs = Math.max(0, CHASM_MARCH_MS - elapsed);
                const hrs = Math.floor(remMs / 3600000);
                const mins = Math.floor((remMs % 3600000) / 60000);
                const secs = Math.floor((remMs % 60000) / 1000);
                const timeStr = `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
                const routeText = isBypassed
                  ? 'Hermes left the river stones untouched in the wash and is traversing the western rock shelf directly toward the canyon.'
                  : 'The Seal of Cairn I is secured in Hermes\' satchel. He is trekking across the dry wash and scree slopes toward the Whispering Chasm.';
                const isTester = (typeof isCarlesTester === 'function' && isCarlesTester()) || (typeof window.isAdminTester === 'function' && window.isAdminTester());
                const testerBtn = isTester
                  ? `<div style="margin-top:8px;"><button type="button" id="btn-admin-skip-march" style="padding:4px 12px; background:rgba(251,191,36,0.18); border:1px solid #fbbf24; border-radius:4px; color:#fde68a; font-family:'Cinzel',serif; font-size:0.68rem; letter-spacing:0.06em; cursor:pointer; text-transform:uppercase;">⚡ Carles Tester: Skip 26h Trek ➔</button></div>`
                  : '';
                if (descEl) {
                  descEl.innerHTML = `
                    ${routeText}
                    <div style="margin-top:6px; color:#fde68a; font-family:'Cinzel',serif; font-size:0.84rem; letter-spacing:0.05em;">
                      ⏱️ TREK ETA: ${timeStr} remaining until arrival at North Portal
                    </div>
                    <div style="margin-top:6px;">Meanwhile, study the canyon from above on the page “The Whispering Chasm” of your journal.</div>
                    ${testerBtn}
                  `;
                  const skipBtn = descEl.querySelector('#btn-admin-skip-march');
                  if (skipBtn) {
                    skipBtn.onclick = (e) => {
                      e.stopPropagation();
                      skipChasmMarch();
                    };
                  }
                }
              };
              updateTrekTimer();
              if (window.__chasmMarchTimer) clearInterval(window.__chasmMarchTimer);
              window.__chasmMarchTimer = setInterval(updateTrekTimer, 1000);
            } else {
              if (window.__chasmMarchTimer) {
                clearInterval(window.__chasmMarchTimer);
                window.__chasmMarchTimer = null;
              }
              if (titleEl) titleEl.textContent = 'North Portal Reached · The Whispering Chasm Awaits';
              if (descEl) {
                descEl.textContent = (isBypassed
                  ? 'Hermes crossed the western rock shelf and is standing at the mouth of the canyon. '
                  : 'The Seal of Cairn I is safe in his satchel, and Hermes is standing at the mouth of the canyon. ')
                  + 'His three water skins are full and his lantern is lit. Open the Grand Desert Map, choose the Whispering Chasm (Station 10), and walk it with him. Keep the page “The Whispering Chasm” of your journal in front of you.';
              }
            }
            try {
              localStorage.setItem('order_field_wire_completed', 'true');
              localStorage.setItem('order_field_wire_step', '4');
            } catch(e) {}
            return;
          } else if (!isPlayaDone && !isLexiconDone) {
            // Until Silvia answers him at the Oasis Gate, Hermes has not lain down yet: the night starts with her reply
            if (chasmWire().reply1 === undefined) {
              showWaypointBar('Out of the Gorge · Hermes Is Calling', 'Hermes is calling you from the Oasis Gate. Keep the Field Wire open to hear him.', 4);
              return;
            }
            showMarchLeg(PLAYA_LEG);
            return;
          } else if (!isLexiconDone) {
            wirePromptBox.style.display = 'none';
            wireCompletedBar.style.display = 'flex';
            const titleEl = wireCompletedBar.querySelector('.messenger-waypoint-title');
            const descEl = wireCompletedBar.querySelector('.messenger-waypoint-desc');
            if (titleEl) titleEl.textContent = 'Salt Playa Crossed · The Nomad Ruins Await';
            if (descEl) descEl.textContent = 'Open the Grand Desert Map and help Hermes read the stelae of the Nomad Ruins (Station 12, the page “The Desert Lexicon & Al-Qibla”).';
            try {
              localStorage.setItem('order_field_wire_completed', 'true');
              localStorage.setItem('order_field_wire_step', '4');
            } catch(e) {}
            return;
          } else {
            // Chasm, Salt Playa and Lexicon are done: unlock Step 5 (the Camp VII debrief)
            wireCurrentStep = 5;
            try {
              localStorage.setItem('order_field_wire_step', '5');
            } catch(e) {}
            if (EXPEDITION_THREAD[5] && EXPEDITION_THREAD[5].hermesInitial) {
              appendStepIntro(5);
            }
          }
        }

        if (wireBeatsPlaying) { if (!wireAskPending) { wirePromptBox.style.display = 'none'; wireCompletedBar.style.display = 'none'; } return; }
        const currentData = EXPEDITION_THREAD[wireCurrentStep];
        if (!currentData || !currentData.choices) {
          wirePromptBox.style.display = 'none';
          wireCompletedBar.style.display = 'flex';
          return;
        }

        wirePromptBox.style.display = 'block';
        wireCompletedBar.style.display = 'none';
        wireChoicesGrid.innerHTML = '';

        if (currentData.isCompassInput) {
          if (promptHeader) promptHeader.textContent = 'Choose your reply';
          const consoleEl = document.createElement('div');
          consoleEl.className = 'telegraph-compass-console';
          consoleEl.id = 'wire-compass-console';
          consoleEl.innerHTML = `
            <div class="tcc-header">
              <span class="tcc-badge">✦ COPPER BENCHMARK PLATE // WATCHTOWER VI ✦</span>
              <span class="tcc-ref">1998 SURVEY NOTES</span>
            </div>
            <p class="tcc-desc">
              Consult <span class="journal-ref-pill" role="button" tabindex="0" data-sheet="7B" title="Open details for the page Field Log: The Desert Frontier"><span class="pill-icon">📖</span> Field Log: The Desert Frontier</span> in your physical journal. Enter the stamped heading below to guide Hermes through the dust:
            </p>
            <div class="tcc-fields-row">
              <div class="tcc-field-group">
                <label class="tcc-label" for="wire-compass-deg">Bearing (Degrees)</label>
                <div class="tcc-input-wrap">
                  <input type="text" id="wire-compass-deg" class="tcc-input tcc-input-deg" placeholder="" maxlength="4" autocomplete="off" inputmode="numeric" aria-label="Bearing in degrees">
                  <span class="tcc-deg-symbol">°</span>
                </div>
              </div>
              <div class="tcc-field-group">
                <label class="tcc-label" for="wire-compass-dir">Cardinal Direction</label>
                <div class="tcc-input-wrap">
                  <input type="text" id="wire-compass-dir" class="tcc-input tcc-input-dir" placeholder="" maxlength="12" autocomplete="off" aria-label="Cardinal direction">
                </div>
              </div>
              <button type="button" id="btn-wire-transmit-bearing" class="btn-tcc-transmit">
                <span>🧭</span>
                <span>TRANSMIT HEADING ➔</span>
              </button>
            </div>
            <div class="tcc-feedback" id="wire-compass-feedback"></div>
          `;
          wireChoicesGrid.appendChild(consoleEl);

          const degInput = consoleEl.querySelector('#wire-compass-deg');
          const dirInput = consoleEl.querySelector('#wire-compass-dir');
          const submitBtn = consoleEl.querySelector('#btn-wire-transmit-bearing');
          const feedback = consoleEl.querySelector('#wire-compass-feedback');

          function showFeedback(msg) {
            if (!feedback) return;
            feedback.textContent = '⚠️ ' + msg;
            feedback.style.display = 'block';
            feedback.classList.remove('shake-anim');
            void feedback.offsetWidth;
            feedback.classList.add('shake-anim');
          }

          function triggerSubmit() {
            const rawDeg = (degInput ? degInput.value : '').trim();
            const rawDir = (dirInput ? dirInput.value : '').trim();

            if (!rawDeg && !rawDir) {
              showFeedback('Please enter the degrees and cardinal heading recorded on the page “Field Log: The Desert Frontier”.');
              return;
            }

            const combined = (rawDeg + ' ' + rawDir).trim().toUpperCase();
            const has112 = /\b112\b/.test(combined);
            const hasEast = /\b(E|EAST|ESTE|ORIENTE)\b/.test(combined.replace(/°/g, ' '));

            if (has112 && hasEast) {
              if (sfx && typeof sfx.playCelestialChime === 'function') sfx.playCelestialChime();
              if (degInput) degInput.disabled = true;
              if (dirInput) dirInput.disabled = true;
              if (submitBtn) submitBtn.disabled = true;
              if (feedback) feedback.style.display = 'none';

              handleWireChoiceSelection(currentData.choices[0], 0);
            } else {
              if (sfx && typeof sfx.playMechanicalClick === 'function') sfx.playMechanicalClick();
              showFeedback('That heading does not align with the trail. Check the stamped copper plate for Watchtower VI on the page “Field Log: The Desert Frontier”.');
            }
          }

          submitBtn.addEventListener('click', triggerSubmit);
          [degInput, dirInput].forEach(inp => {
            if (!inp) return;
            inp.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                triggerSubmit();
              }
            });
          });

          setTimeout(() => { if (degInput) degInput.focus(); }, 120);
          return;
        }

        currentData.choices.forEach((choice, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'messenger-choice-pill';
          btn.innerHTML = `
            <span class="messenger-choice-tag">0${idx + 1}</span>
            <span class="messenger-choice-text">${formatJournalCallouts(choice.text)}</span>
          `;
          btn.addEventListener('click', () => {
            handleWireChoiceSelection(choice, idx);
          });
          wireChoicesGrid.appendChild(btn);
        });
      }

      function handleWireChoiceSelection(choice, choiceIdx) {
        if (sfx && sfx.playSilviaDispatch) sfx.playSilviaDispatch();
        else if (sfx) sfx.playMechanicalClick();
        const justAnsweredStep = wireCurrentStep;
        if (choice.nameTitle) {
          setCartographerTitle(choice.nameTitle);
        }
        appendWireMessage('SILVIA · NAVIGATOR', choice.silviaMsg, false, false, null, null, { type: 'expedition', step: justAnsweredStep });
        if (typeof choice.onPick === 'function') { try { choice.onPick(window.WireScript); } catch (e) { console.warn('wire onPick', e); } }   // what her choice gives (a hint, a clue)

        // Temporarily disable buttons and inputs in grid
        const allInteractive = wireChoicesGrid.querySelectorAll('button, input');
        allInteractive.forEach(b => b.disabled = true);

        // Record history and advance step
        wireHistory[justAnsweredStep] = choiceIdx;
        wireCurrentStep++;

        try {
          localStorage.setItem('order_field_wire_step', wireCurrentStep.toString());
          localStorage.setItem('order_field_wire_choices', JSON.stringify(wireHistory));
        } catch(e) {}

        if (typeof window.refreshTelegraphSignal === 'function') {
          window.refreshTelegraphSignal();
        }

        // SPECIAL GROUPED DISCOVERY PACING FOR STEP 2 (The 3 Routes of Sheet 7B)
        if (justAnsweredStep === 2 && choice.beats && choice.beats.length === 3) {
          showTyping(true);
          setTimeout(() => {
            showTyping(false);
            if (sfx) sfx.playChimeHover();
            // Consolidated exploration & relic discovery dispatch
            appendWireMessage(getCartographerTitle(), choice.beats[0] + '\n\n' + choice.beats[1], false, true, () => {
              if (choice.item) {
                setSatchelExpeditionItem(choice.item);
                addRelicToInventory(choice.item.id);
                openItemAcquiredModal(choice.item, () => {
                  setTimeout(() => {
                    showTyping(true);
                    setTimeout(() => {
                      showTyping(false);
                      if (sfx) sfx.playCelestialChime();
                      // Closing prompt at the copper benchmark, asking for the bearing
                      appendWireMessage(getCartographerTitle(), choice.beats[2], false, true, () => {
                        renderWireChoices();
                        updateMessengerBadge();
                      }, null, { type: 'expedition', step: justAnsweredStep });
                    }, 900);
                  }, 350);
                });
              } else {
                setTimeout(() => {
                  showTyping(true);
                  setTimeout(() => {
                    showTyping(false);
                    appendWireMessage(getCartographerTitle(), choice.beats[2], false, true, () => {
                      renderWireChoices();
                      updateMessengerBadge();
                    }, null, { type: 'expedition', step: justAnsweredStep });
                  }, 800);
                }, 350);
              }
            }, null, { type: 'expedition', step: justAnsweredStep });
          }, 1400);
          return;
        }

        if (justAnsweredStep < 10) showTyping(true);

        setTimeout(() => {
          showTyping(false);
          if (sfx && justAnsweredStep < 10) sfx.playChimeHover();

          speakHermes(choice.hermesReply, justAnsweredStep, () => {
            if (justAnsweredStep === 3) {
              // Reached step 4 (Watchtower VI completion)
              setTimeout(() => {
                showTyping(true);
                setTimeout(() => {
                  showTyping(false);
                  if (sfx) sfx.playCelestialChime();
                  appendWireMessage(getCartographerTitle(), getHermesFinalForWatchtower(), false, true, () => {
                    appendWireMessage('SYSTEM TELEMETRY', '✦ WAYPOINT SECURED · OUTER WATCHTOWER VI [112° E] · DESERT THRESHOLD REACHED ✦', true, false, null, null, { type: 'expedition', step: 4 });
                    if (isDawnDone() || localStorage.getItem('order_whispering_chasm_completed') === 'true') {
                      renderWireChoices();
                    } else if (dawnStep >= 1 && !isStormOver()) {
                      renderWireChoices();
                    } else {
                      setTimeout(() => beginDawnStep(dawnStep), 900);
                    }
                    updateMessengerBadge();
                  }, null, { type: 'expedition', step: 4 });
                }, 600);
              }, 400);
            } else if (justAnsweredStep === 5) {
              // Silvia answered Step 5 (Oasis Lexicon conversation)
              const isLexiconDone = localStorage.getItem('order_desert_lexicon_completed') === 'true';
              if (isLexiconDone) {
                wireCurrentStep = 6;
                try {
                  localStorage.setItem('order_field_wire_step', '6');
                } catch(e) {}
                setTimeout(() => {
                  showTyping(true);
                  setTimeout(() => {
                    showTyping(false);
                    if (sfx) sfx.playCelestialChime();
                    appendWireMessage('HERMES · CARTOGRAPHER', EXPEDITION_THREAD[6].hermesFinal, false, true, () => {
                      appendWireMessage('SYSTEM TELEMETRY', '✦ AL-QIBLA LOCKED [RAIDERS 194° SSW · TOWER II 14° NNE] · DESERT SIGIL VERIFIED [PHOENIX] · CLEPSYDRA TRAIL UNLOCKED ✦', true, false, null, null, { type: 'expedition', step: 6 });
                      renderWireChoices();
                      updateMessengerBadge();
                    }, null, { type: 'expedition', step: 6 });
                  }, 600);
                }, 400);
              } else {
                renderWireChoices();
                updateMessengerBadge();
              }
            } else if (justAnsweredStep === 7) {
              // Silvia answered Step 7 (Four Wells Clepsydra conversation)
              const isClepsydraDone = localStorage.getItem('order_oasis_clepsydra_completed') === 'true';
              if (isClepsydraDone) {
                wireCurrentStep = 8;
                try {
                  localStorage.setItem('order_field_wire_step', '8');
                } catch(e) {}
                setTimeout(() => {
                  showTyping(true);
                  setTimeout(() => {
                    showTyping(false);
                    if (sfx) sfx.playCelestialChime();
                    appendWireMessage('HERMES · CARTOGRAPHER', EXPEDITION_THREAD[8].hermesFinal, false, true, () => {
                      appendWireMessage('SYSTEM TELEMETRY', '✦ MIRAGE DISPELLED · REAL SPRING FOUND · 4 WATER SKINS FILLED · KEY XXX · [P] - [A] = 14 RECORDED ✦', true, false, null, null, { type: 'expedition', step: 8 });
                      renderWireChoices();
                      updateMessengerBadge();
                    }, null, { type: 'expedition', step: 8 });
                  }, 600);
                }, 400);
              } else {
                renderWireChoices();
                updateMessengerBadge();
              }
            } else if ([9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35, 37, 39, 41, 43].includes(justAnsweredStep)
                       || (justAnsweredStep >= 45 && justAnsweredStep % 2 === 1 && WIRE_FINAL_TELEMETRY[justAnsweredStep + 1])) {
              // 9: Silvia answered at the gates of Tower II, and the 12-hour crossing to the Sun Monolith begins.
              // 11: Silvia answered the Station 14 debrief.
              // 13: Silvia answered at first light, and the 6-hour walk down to the Sandstone Labyrinth begins.
              // 15: Silvia answered the Station 15 debrief.
              // 17: Silvia answered at dusk, and the 18-hour crossing to Cairn IV begins.
              // 19: Silvia answered the Station 16 debrief.
              // 21: Silvia answered at Cairn IV, and the 18-hour walk to the Arch of the Solstice begins.
              // 23: Silvia answered the Station 17 debrief.
              // 25: Silvia answered at noon under the Arch, and the 6-hour walk to Tower II begins.
              // 27: Silvia answered the Station 18 debrief.
              // 29: Silvia answered at the inner stair, and Hermes goes down to the Oracle's door.
              // 31: Silvia answered the Station 19 debrief.
              // 33: Silvia answered at the morning of departure, and the 18-hour crossing to Tower III begins.
              // 35: Silvia answered the Station 20 debrief.
              // 37: Silvia answered at the head of the stair to the Camera Obscura.
              // 39: Silvia answered the Station 21 debrief.
              // 41: Silvia answered at the head of the second stair, down to the Whispering Gallery.
              // 43: Silvia answered the Station 22 debrief.
              // 45 … 67: the Stage rooms 23 to 28, two answers each (the way in, then the debrief).
              if (justAnsweredStep === 9) rememberGateSeal();
              if (MARCH_STARTED_BY_ANSWER[justAnsweredStep]) MARCH_STARTED_BY_ANSWER[justAnsweredStep].start();
              const finalStep = justAnsweredStep + 1;
              setTimeout(() => {
                showTyping(true);
                setTimeout(() => {
                  showTyping(false);
                  speakHermes(EXPEDITION_THREAD[finalStep].hermesFinal, finalStep, () => {
                    appendWireMessage('SYSTEM TELEMETRY', WIRE_FINAL_TELEMETRY[finalStep](), true, false, null, null, { type: 'expedition', step: finalStep });
                    appendWireRelicChip(finalStep);
                    appendLetterCards(finalStep);
                    if (finalStep === 36) setTimeout(() => { appendWireIntercept(); scrollChatToActivePrompt(true); }, 2600);
                    if (window.Desert3D && typeof window.Desert3D.refresh === 'function') window.Desert3D.refresh();
                    // the last static comes in before the chapter's ceremony is offered, so a quick tap cannot skip it
                    if (finalStep === 68) setTimeout(() => { appendWireIntercept(WIRE_INTERCEPT_LAST); scrollChatToActivePrompt(true); renderWireChoices(); updateMessengerBadge(); }, 2600);
                    // (13-12, Pope-E) the static after the Shadow Theatre, the Hall of Mirrors and the Cold Dome: the deck waits for it too
                    else if (WIRE_INTERCEPT_AT[finalStep]) setTimeout(() => { appendWireIntercept(WIRE_INTERCEPT_AT[finalStep][0], WIRE_INTERCEPT_AT[finalStep][1]); scrollChatToActivePrompt(true); renderWireChoices(); updateMessengerBadge(); }, 2600);
                    else { renderWireChoices(); updateMessengerBadge(); }
                  }, 'f');
                }, 250);
              }, 200);
            } else {
              renderWireChoices();
              updateMessengerBadge();
            }
          }, 'r' + choiceIdx);
        }, justAnsweredStep < 10 ? 650 : 200);
      }

      const wireScrollMem = {};
      function switchWireTab(tab) {
        if (sfx) sfx.playMechanicalClick();
        if (typeof closeWireHeadPopovers === 'function') closeWireHeadPopovers();
        // each conversation keeps where she was reading (a hidden element forgets its scroll)
        wireScrollMem[currentWireTab] = { top: wireStream().scrollTop, bottom: wireNearEnd() };
        currentWireTab = tab;
        wireReturningUntil = 0;
        wireOpenDeckH = 0;
        { const win = document.querySelector('.messenger-app-window'); if (win) win.classList.toggle('is-expedition', tab === 'expedition'); }
        requestAnimationFrame(() => {
          const m = wireScrollMem[tab] || { bottom: true };
          const st = wireStream();
          setWireFold(false);
          if (st) st.scrollTo({ top: m.bottom ? st.scrollHeight : m.top, behavior: 'auto' });   // back at the end if she was there: whatever arrived meanwhile is in view
          updateWireBackPresentBtn();
        });
        if (tab === 'expedition') {
          if (tabWireExpedition) tabWireExpedition.classList.add('active');
          if (tabWireInquiries) tabWireInquiries.classList.remove('active');
          if (wireExpeditionPanel) wireExpeditionPanel.style.display = 'block';
          if (wireInquiriesPanel) wireInquiriesPanel.style.display = 'none';
          if (wireMessagesStream) wireMessagesStream.style.display = 'flex';
          if (wireInquiriesStream) wireInquiriesStream.style.display = 'none';
          { const st = document.getElementById('wire-chapter-strip'); if (st) st.hidden = false; }
        } else {
          if (tabWireExpedition) tabWireExpedition.classList.remove('active');
          if (tabWireInquiries) tabWireInquiries.classList.add('active');
          if (wireExpeditionPanel) wireExpeditionPanel.style.display = 'none';
          if (wireInquiriesPanel) wireInquiriesPanel.style.display = 'block';
          if (wireMessagesStream) wireMessagesStream.style.display = 'none';
          if (wireInquiriesStream) wireInquiriesStream.style.display = 'flex';
          { const st = document.getElementById('wire-chapter-strip'); if (st) st.hidden = true; }
          renderInquiriesGrid();
        }
        if (typeof updateWireBackPresentBtn === 'function') updateWireBackPresentBtn();
      }
      window.switchWireTab = switchWireTab;

      if (tabWireExpedition) tabWireExpedition.addEventListener('click', () => switchWireTab('expedition'));
      if (tabWireInquiries) tabWireInquiries.addEventListener('click', () => switchWireTab('inquiries'));

      function isInquiryStageRelevant(inq) {
        if (!inq || !inq.id) return false;
        if (inq.id.startsWith('hint-')) return true;
        const done = (k) => localStorage.getItem(k) === 'true';
        const st = typeof wireCurrentStep === 'number' ? wireCurrentStep : 0;
        const tags = new Set();
        if (st < 5 && !done('order_whispering_chasm_completed')) ['inq-chasm', 'inq-great-silence', 'inq-wadi', 'inq-stacking-rule', 'inq-seal-one', 'inq-river-hunch', 'inq-satchel', 'inq-signal-meter'].forEach((x) => tags.add(x));
        else if (st < 5 && !done('order_salt_playa_completed')) ['inq-salt-playa', 'inq-ledger-how', 'inq-chasm'].forEach((x) => tags.add(x));
        else if (st < 6 && !done('order_desert_lexicon_completed')) ['inq-oasis-steles', 'inq-bc-ashes', 'inq-al-qibla', 'inq-phoenix-sigil', 'inq-desert-oracle', 'inq-salt-playa', 'inq-ledger-how'].forEach((x) => tags.add(x));
        else if (st < 8 && !done('order_oasis_clepsydra_completed')) ['inq-four-wells', 'inq-shadow-hours', 'inq-falcon-weir', 'inq-bc-ashes', 'inq-oasis-steles', 'inq-al-qibla'].forEach((x) => tags.add(x));
        else if (st < 13 && !done('order_sun_monolith_completed')) ['inq-monolith-shadows', 'inq-walking-sun', 'inq-cairn2-niche', 'inq-cairns', 'inq-falcon-weir', 'inq-bc-ashes'].forEach((x) => tags.add(x));
        else if (st < 17 && !done('order_sandstone_labyrinth_completed')) ['inq-labyrinth-arches', 'inq-torch-rounds', 'inq-cairn3-plate', 'inq-cairn2-niche', 'inq-cairns'].forEach((x) => tags.add(x));
        else if (st < 21 && !done('order_cairn_iv_completed')) ['inq-seven-echoes', 'inq-count-echo', 'inq-tuning-pebble', 'inq-cairn3-plate', 'inq-cairns'].forEach((x) => tags.add(x));
        else if (st < 25 && !done('order_arch_solstice_completed')) ['inq-midsummer-ray', 'inq-autumn-dawn', 'inq-light-code', 'inq-light-on-tower', 'inq-tuning-pebble', 'inq-cairns'].forEach((x) => tags.add(x));
        else if (st < 29 && !done('order_polybius_stele_completed')) ['inq-stele-stanzas', 'inq-stele-knocks', 'inq-burning-atrium', 'inq-servant-well', 'inq-light-on-tower', 'inq-bc-ashes'].forEach((x) => tags.add(x));
        else if (st < 33 && !done('order_oracle_horizon_completed')) ['inq-oracle-mirrors', 'inq-oracle-disc', 'inq-oracle-vow', 'inq-oracle-aurelia', 'inq-servant-well', 'inq-desert-oracle'].forEach((x) => tags.add(x));
        else if (st < 37 && !done('order_masks_gate_completed')) ['inq-unsent-letter', 'inq-masks-lie', 'inq-masks-halves', 'inq-ash-note', 'inq-oracle-aurelia', 'inq-three-towers'].forEach((x) => tags.add(x));
        else if (!done('order_whispering_gallery_completed')) ['inq-camera-upside', 'inq-camera-house', 'inq-gallery-pins', 'inq-gallery-niche', 'inq-ash-note', 'inq-three-towers'].forEach((x) => tags.add(x));
        else if (!done('order_automaton_orchestra_completed')) ['inq-orchestra-mirror', 'inq-orchestra-drawer', 'inq-gallery-niche', 'inq-ash-note', 'inq-three-towers'].forEach((x) => tags.add(x));
        else if (!done('order_fly_tower_completed')) ['inq-fly-clinometer', 'inq-fly-cradle', 'inq-orchestra-drawer', 'inq-ash-note'].forEach((x) => tags.add(x));
        else if (!done('order_shadow_theatre_completed')) ['inq-shadow-lamps', 'inq-twin-disc', 'inq-fly-cradle', 'inq-pope-e', 'inq-three-towers'].forEach((x) => tags.add(x));
        else if (!done('order_hall_of_mirrors_completed')) ['inq-mirrors-paces', 'inq-mirrors-glass', 'inq-twin-disc', 'inq-pope-e'].forEach((x) => tags.add(x));
        else if (!done('order_kaleidoscope_lantern_completed')) ['inq-lantern-angle', 'inq-lantern-terrace', 'inq-mirrors-glass', 'inq-pope-e'].forEach((x) => tags.add(x));
        else if (done('order_mirror_stage_completed') && !done('order_cold_dome_completed')) ['inq-dome-twice', 'inq-mstage-house', 'inq-three-towers'].forEach((x) => tags.add(x));
        else if (done('order_mirror_stage_completed') && !done('order_burnt_chart_completed')) ['inq-chart-studs', 'inq-dome-shelf', 'inq-dome-twice'].forEach((x) => tags.add(x));
        else if (done('order_fourth_door_completed')) ['inq-door-book', 'inq-door-name', 'inq-align-mask', 'inq-chart-night'].forEach((x) => tags.add(x));
        else if (done('order_alignment_completed')) ['inq-door-name', 'inq-align-mask', 'inq-align-plumb', 'inq-chart-night'].forEach((x) => tags.add(x));
        else if (done('order_burnt_chart_completed')) ['inq-align-plumb', 'inq-chart-night', 'inq-chart-studs', 'inq-dome-shelf'].forEach((x) => tags.add(x));
        else if (done('order_mirror_stage_completed')) ['inq-chart-night', 'inq-chart-studs', 'inq-dome-shelf', 'inq-three-towers'].forEach((x) => tags.add(x));
        else ['inq-mstage-pieces', 'inq-mstage-house', 'inq-lantern-terrace', 'inq-three-towers'].forEach((x) => tags.add(x));
        return tags.has(inq.id);
      }

      function renderInquiryFilterBar() {
        const filterBar = document.getElementById('inquiry-filter-bar');
        if (!filterBar) return;
        const visibleList = allInquiries().filter(i => isInquiryUnlocked(i));
        const relevantCount = visibleList.filter(i => isInquiryStageRelevant(i)).length;
        const groups = [{ id: 'all', label: 'All Questions', count: visibleList.length }];
        if (relevantCount > 0) groups.push({ id: 'current', label: '✦ Current Stage', count: relevantCount });
        INQUIRY_GROUPS.forEach((g) => {
          if (g.id === 'all') return;
          groups.push({ id: g.id, label: g.label, count: visibleList.filter(i => i.group === g.id).length });
        });
        filterBar.innerHTML = groups.map((g) => {
          return `<button type="button" class="inquiry-filter-pill${g.id === currentInquiryFilter ? ' active' : ''}" data-filter="${g.id}">${g.label} (${g.count})</button>`;
        }).join('');
      }

      function renderInquiriesGrid(filter = currentInquiryFilter) {
        if (!inquiriesQuestionsGrid) return;
        wireOpenDeckH = 0;
        currentInquiryFilter = filter;
        inquiriesQuestionsGrid.innerHTML = '';
        renderInquiryFilterBar();

        const query = currentInquirySearch.trim().toLowerCase();
        // Only visible, unlocked inquiries are displayed (no spoilers or locked placeholders)
        const visibleList = allInquiries().filter(inq => isInquiryUnlocked(inq));
        const filtered = visibleList.filter((inq) => {
          if (filter === 'current') {
            if (!isInquiryStageRelevant(inq)) return false;
          } else if (filter !== 'all' && inq.group !== filter) {
            return false;
          }
          if (!query) return true;
          return (inq.title + ' ' + inq.category).toLowerCase().includes(query);
        });
        const ordered = (!query && filter === 'all')
          ? filtered.slice().sort((a, b) => {
              if (String(a.id).startsWith('inq-previously')) return -1;
              if (String(b.id).startsWith('inq-previously')) return 1;
              const aRel = isInquiryStageRelevant(a), bRel = isInquiryStageRelevant(b);
              const aScore = aRel ? (readInquiriesSet.has(a.id) ? 0.5 : 1) : 0;
              const bScore = bRel ? (readInquiriesSet.has(b.id) ? 0.5 : 1) : 0;
              return bScore - aScore;
            })
          : filtered;

        ordered.forEach((inq) => {
          const isRead = readInquiriesSet.has(inq.id);
          const isRel = isInquiryStageRelevant(inq);
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'messenger-faq-chip' + (isRead ? ' is-read' : '') + (isRel ? ' is-stage-relevant' : '');
          card.id = `inq-card-${inq.id}`;
          card.innerHTML = `
            <div class="messenger-faq-chip-title">
              <span>✦</span>
              <span>${inq.title}</span>
            </div>
            <div class="messenger-faq-chip-cat">
              <span>${inq.category}</span>
              ${isRel ? '<span class="inquiry-stage-badge">✦ Current Stage</span>' : ''}
              ${isRead ? '<span class="inquiry-read-badge">✓ Answered</span>' : ''}
            </div>
          `;
          card.addEventListener('click', () => {
            handleInquiryClick(inq);
          });
          inquiriesQuestionsGrid.appendChild(card);
        });

        if (ordered.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'messenger-faq-empty';
          empty.textContent = query ? 'No question matches "' + currentInquirySearch.trim() + '". Try another word.' : 'No questions available in this section yet.';
          inquiriesQuestionsGrid.appendChild(empty);
        }

        const progressEl = document.getElementById('inquiry-progress');
        if (progressEl) {
          const answered = visibleList.filter(i => readInquiriesSet.has(i.id)).length;
          progressEl.textContent = answered + ' / ' + visibleList.length + ' ANSWERED';
        }
        const clearBtn = document.getElementById('btn-inquiry-clear');
        if (clearBtn && wireInquiriesStream) {
          clearBtn.hidden = wireInquiriesStream.children.length === 0;
        }
      }

      function initInquiryFilters() {
        const filterBar = document.getElementById('inquiry-filter-bar');
        const searchInput = document.getElementById('inquiry-search');
        const clearBtn = document.getElementById('btn-inquiry-clear');
        renderInquiryFilterBar();
        if (filterBar) {
          filterBar.addEventListener('click', (e) => {
            const pill = e.target.closest('.inquiry-filter-pill');
            if (!pill) return;
            if (sfx) sfx.playMechanicalClick();
            renderInquiriesGrid(pill.getAttribute('data-filter') || 'all');
          });
        }
        if (searchInput) {
          searchInput.addEventListener('input', () => {
            currentInquirySearch = searchInput.value;
            renderInquiriesGrid(currentInquiryFilter);
          });
        }
        if (clearBtn) {
          clearBtn.addEventListener('click', () => {
            if (sfx) sfx.playMechanicalClick();
            if (wireInquiriesStream) wireInquiriesStream.innerHTML = '';
            clearBtn.hidden = true;
            wireOpenDeckH = 0;
            setWireFoldProgress(0);
            updateWireBackPresentBtn();
          });
        }
      }

      function handleInquiryClick(inq) {
        if (!isInquiryUnlocked(inq)) return;

        // Deduplicate: if this answer is already displayed in the Inquiries stream, scroll to it and highlight it instead of repeating
        const existing = wireInquiriesStream && Array.from(wireInquiriesStream.querySelectorAll('.chat-bubble-wrap.incoming[data-inquiry-id]')).find((el) => el.dataset.inquiryId === String(inq.id));
        if (existing) {
          if (sfx) sfx.playChimeHover();
          wireJumpTo(existing, window.__wireFast ? 'auto' : 'smooth');
          const bubble = existing.querySelector('.chat-bubble');
          if (bubble) {
            bubble.classList.remove('highlight-pulse');
            void bubble.offsetWidth;
            bubble.classList.add('highlight-pulse');
          }
          return;
        }

        if (sfx && sfx.playSilviaDispatch) sfx.playSilviaDispatch();
        else if (sfx) sfx.playMechanicalClick();

        // 1. Persist read state
        readInquiriesSet.add(inq.id);
        try {
          localStorage.setItem('order_field_inquiries_read', JSON.stringify([...readInquiriesSet]));
        } catch(e) {}

        // Keep the "answered" counter in step with the read state
        const progressEl = document.getElementById('inquiry-progress');
        if (progressEl) {
          const visibleList = allInquiries().filter(i => isInquiryUnlocked(i));
          const answered = visibleList.filter(i => readInquiriesSet.has(i.id)).length;
          progressEl.textContent = answered + ' / ' + visibleList.length + ' ANSWERED';
        }

        // 2. Mark card visually with gold ribete and Answered badge
        const card = document.getElementById(`inq-card-${inq.id}`);
        if (card) {
          card.classList.add('is-read');
          const catEl = card.querySelector('.messenger-faq-chip-cat');
          if (catEl && !catEl.querySelector('.inquiry-read-badge')) {
            const badge = document.createElement('span');
            badge.className = 'inquiry-read-badge';
            badge.innerHTML = '✓ Answered';
            catEl.appendChild(badge);
          }
        }

        // 3. Silvia posts question into inquiries stream
        const qEl = appendWireMessage('SILVIA · NAVIGATOR', inq.title, false, false, null, wireInquiriesStream);
        if (qEl) qEl.dataset.inquiryId = inq.id;
        const clearBtn = document.getElementById('btn-inquiry-clear');
        if (clearBtn) clearBtn.hidden = false;
        showTyping(true);

        // 4. Hermes telegraph answer with live typewriter effect and smooth focus
        setTimeout(() => {
          showTyping(false);
          if (sfx) sfx.playChimeHover();
          const aEl = appendWireMessage('HERMES · CARTOGRAPHER', inq.answer, false, true, null, wireInquiriesStream);
          if (aEl) aEl.dataset.inquiryId = inq.id;
        }, 550);
      }

      // A free exchange in the Ask Hermes stream, for modules outside this file (wire-show.js):
      // Silvia's line, then Hermes's lines one after another, each typed live. Returns false while one is still running.
      let wireTalkBusy = false;
      window.WireTalk = {
        busy: () => wireTalkBusy,
        exchange(silviaText, hermesLines, opts = {}) {
          if (wireTalkBusy || !wireInquiriesStream) return false;
          const lines = [].concat(hermesLines || []).filter(Boolean);
          wireTalkBusy = true;
          // the hour on each bubble is remembered per text (wireTimeOf): a step of its own keeps a line he repeats from borrowing an older hour
          const meta = { type: 'inquiry', step: opts.step != null ? String(opts.step) : String(Date.now()) };
          if (currentWireTab !== 'inquiries' && typeof window.switchWireTab === 'function') window.switchWireTab('inquiries');
          if (sfx && sfx.playSilviaDispatch) sfx.playSilviaDispatch();
          if (silviaText) {
            const q = appendWireMessage('SILVIA · NAVIGATOR', silviaText, false, false, null, wireInquiriesStream, meta);
            if (q && opts.tag) q.dataset.showId = opts.tag;
          }
          const clearBtn = document.getElementById('btn-inquiry-clear');
          if (clearBtn) clearBtn.hidden = false;
          let i = 0;
          const next = () => {
            if (i >= lines.length) {
              wireTalkBusy = false;
              if (typeof opts.onDone === 'function') { try { opts.onDone(); } catch (e) { console.warn('WireTalk onDone', e); } }
              return;
            }
            showTyping(true);
            setTimeout(() => {
              showTyping(false);
              if (sfx) sfx.playChimeHover();
              const a = appendWireMessage('HERMES · CARTOGRAPHER', lines[i++], false, true, next, wireInquiriesStream, meta);
              if (a && opts.tag) a.dataset.showId = opts.tag;
              if (!a) next();
            }, window.__wireFast ? 0 : (i ? 900 : 650));
          };
          next();
          return true;
        }
      };

      if (btnWireReplay) {
        btnWireReplay.addEventListener('click', () => {
          if (sfx) sfx.playMechanicalClick();
          wireCurrentStep = 0;
          wireHistory = [];
          dawnHistory = [];
          if (typeof window.refreshTelegraphSignal === 'function') {
            window.refreshTelegraphSignal();
          }
          try {
            localStorage.removeItem('order_dawn_choices');
            localStorage.removeItem('order_dawn_step');
            localStorage.removeItem('order_chasm_wire');
            // With the Chasm already cleared the Cairn I seal stays earned; otherwise the dawn can be played again
            if (localStorage.getItem('order_whispering_chasm_completed') !== 'true') {
              localStorage.removeItem('order_cairn1_found');
              localStorage.removeItem('order_cairn1_completed');
              localStorage.removeItem('order_cairn1_optimal');
              localStorage.removeItem('order_seal_cairn_1');
            }
          } catch(e) {}
          dawnStep = localStorage.getItem('order_whispering_chasm_completed') === 'true' ? DAWN_DONE : 0;
          persistDawn();
          if (typeof window.renderSatchel === 'function') window.renderSatchel(0);
          try {
            localStorage.removeItem('order_field_wire_step');
            localStorage.removeItem('order_field_wire_choices');
            localStorage.removeItem('order_field_wire_completed');
            localStorage.removeItem('order_cartographer_title');
            localStorage.removeItem('order_satchel_expedition_item');
            localStorage.removeItem('order_inventory_relics');
            localStorage.removeItem('order_relics_spent');
            localStorage.removeItem('order_messenger_unread_count');
            localStorage.removeItem('order_messenger_last_read_step');
            removeShelterStormWaitBox();
            if (typeof window.updateInventoryBadge === 'function') window.updateInventoryBadge();
          } catch(e) {}
          if (wireInquiriesStream) wireInquiriesStream.innerHTML = '';
          renderWireExpedition();
          renderInquiriesGrid();
          markMessengerAsRead();
        });
      }

      if (btnWireToMap) {
        btnWireToMap.addEventListener('click', () => {
          if (sfx) sfx.playCelestialChime();
          activateHubView('view-trail');
          if (typeof window.switchMapPath === 'function') {
            window.switchMapPath(btnWireToMap.dataset.path || 'desert', true);
          }
        });
      }

      if (btnHeaderMessenger) {
        // The chat button is a toggle: inside The Cliffside Workshop it takes the player back to the previous view
        btnHeaderMessenger.addEventListener('click', () => {
          if (sfx) sfx.playMechanicalClick();
          if (document.body.getAttribute('data-active-view') === 'view-field-wire') {
            const back = typeof window.getPreviousHubView === 'function' ? window.getPreviousHubView() : 'view-trail';
            activateHubView(back && back !== 'view-field-wire' ? back : 'view-trail');
          } else {
            activateHubView('view-field-wire');
          }
        });
      }

      // Analog Galvanic Carrier Wave:
      // First mission (sandstorm, wireCurrentStep < 4): exactly 1 bar of connection, % changes with time (21%-28%)
      // Post-storm missions (wireCurrentStep >= 4): fluctuates randomly between 2, 3, and 4 columns
      function initTelegraphSignalMeter() {
        const barContainer = document.querySelector('.signal-indicator-bars');
        const valEl = document.querySelector('.signal-val');
        if (!barContainer) return;
        const bars = barContainer.querySelectorAll('.signal-bar');
        if (bars.length !== 4) return;

        // Each column represents ~25% of the signal gauge
        const signalTiers = {
          1: [21, 28],
          2: [47, 56],
          3: [71, 80],
          4: [91, 98]
        };

        let currentLevel = null;
        let meterTimer = null;

        function setSignalLevel(level) {
          currentLevel = level;
          window.currentTelegraphSignalLevel = level;

          const meterEl = document.querySelector('.telegraph-signal-meter');
          if (meterEl) {
            meterEl.setAttribute('data-level', level);
          }

          bars.forEach((bar, idx) => {
            if (idx < level) {
              bar.classList.add('active');
              if (idx === level - 1) {
                bar.classList.add('pulse');
              } else {
                bar.classList.remove('pulse');
              }
            } else {
              bar.classList.remove('active', 'pulse');
            }
          });

          if (valEl && signalTiers[level]) {
            const [minP, maxP] = signalTiers[level];
            const p = Math.floor(Math.random() * (maxP - minP + 1)) + minP;
            valEl.textContent = p + '%';
          }
          if (typeof updateWireLiveTelemetryUI === 'function') updateWireLiveTelemetryUI();
        }

        function updateSignalCycle() {
          const inStorm = (typeof wireCurrentStep === 'number' ? wireCurrentStep : 0) < 4;

          if (inStorm) {
            // First mission: exactly 1 bar in the storm; percentage fluctuates with time
            setSignalLevel(1);
            const delay = 1800 + Math.random() * 2000; // 1.8s - 3.8s
            meterTimer = setTimeout(updateSignalCycle, delay);
          } else {
            // Post-storm missions: fluctuates randomly between 2, 3, and 4 columns
            const pool = [2, 3, 4].filter(lvl => lvl !== currentLevel);
            const nextLevel = Math.random() < 0.75
              ? pool[Math.floor(Math.random() * pool.length)]
              : (currentLevel >= 2 ? currentLevel : 3);
            setSignalLevel(nextLevel);
            const delay = 2200 + Math.random() * 2600; // 2.2s - 4.8s
            meterTimer = setTimeout(updateSignalCycle, delay);
          }
        }

        window.refreshTelegraphSignal = function() {
          if (meterTimer) clearTimeout(meterTimer);
          updateSignalCycle();
        };

        updateSignalCycle();
      }

      function initHermesOnlineToggle() {
        const btn = document.getElementById('btn-hermes-status');
        const badge = document.querySelector('.workshop-avatar .messenger-online-badge');
        if (!btn) return;

        btn.addEventListener('click', () => {
          if (sfx) sfx.playMechanicalClick();
          const isOnline = btn.classList.contains('online');
          if (isOnline) {
            btn.classList.remove('online');
            btn.classList.add('offline');
            btn.setAttribute('aria-pressed', 'false');
            const textEl = btn.querySelector('.status-indicator-text');
            if (textEl) textEl.textContent = 'Offline';
            if (badge) {
              badge.style.background = '#78716c';
              badge.style.boxShadow = 'none';
            }
          } else {
            btn.classList.remove('offline');
            btn.classList.add('online');
            btn.setAttribute('aria-pressed', 'true');
            const textEl = btn.querySelector('.status-indicator-text');
            if (textEl) textEl.textContent = 'Online';
            if (badge) {
              badge.style.background = '#7e946a';
              badge.style.boxShadow = '0 0 6px rgba(126, 148, 106, 0.85)';
            }
          }
        });
      }

      // Initial boot
      renderWireExpedition();
      renderInquiriesGrid();
      initInquiryFilters();
      initWireToolbarInteractions();
      updateMessengerBadge();
      initTelegraphSignalMeter();
      initHermesOnlineToggle();

    })();
