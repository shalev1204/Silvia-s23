    // =========================================================================
    // STATION 23 · THE AUTOMATON ORCHESTRA (Tower III, Stage Path · node 43)
    // A music room: a little stage with three clockwork musicians (a lute, a flute and a dulcimer, pearwood and brass),
    // and under its front a bronze drum for their song, six bronze bells hanging beneath the soundboard.
    // The printed page “The Automaton Orchestra” (21B) gives the rule and the six bells C D E F G A, but no score.
    // Rebuilt longer (7-12-2026, Proposal A, scratch/verifications/longer_games/s23/DESIGN.md):
    // Act I: the raiders emptied the drum, but the players remember their old song and mime it on a loop, measure by measure.
    // Silvia pins it by watching their gestures (each player is tied to two neighbouring bells); a letter is written only once
    // its pin is right. Act II: she pins the reflection (E D A C A F) and turns the crank in time with the lutenist's foot,
    // in three verses, each faster, each freeing two bolts of the door. A no-tempo mode steps the drum one measure at a time.
    // Reward: Fragment IV (a winged horse in bronze), the Lutenist's Key, Pope-E's second note inside the drum, glyph U.
    // =========================================================================
    (function initAutomatonOrchestra() {
      const modal = document.getElementById('modal-automaton-orchestra');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const NODE = 43;
      const KEYS = { done: 'order_automaton_orchestra_completed', heard: 'order_orchestra_heard', pins: 'order_orchestra_pins',
        feather: 'order_orchestra_feather',
        act: 'order_orchestra_act',          // '2': the old song is pinned and heard (Act I is "not yet")
        mime: 'order_orchestra_mime',        // JSON: the measures of the old song she has pinned right by watching the players (Act I)
        verse: 'order_orchestra_verse',      // '0'..'3': verses of the mirror turned in time (two bolts each)
        notempo: 'order_orchestra_notempo',  // 'true': no tempo, the drum steps one measure at a time
        misses: 'order_orchestra_misses' };  // JSON { pin, song, tempo }: for the reward   // the gilded feather as the lutenist's quill: '' not asked, 'asked' (Not now once), 'declined' (twice), 'used'
      const HOWTO_KEY = 'order_orchestra_howto', CINE_INTRO = 'order_orchestra_cine_intro', GESTURE_KEY = 'order_orchestra_gesture_seen';
      // the recorded effects of the Stage Path (stage-frame.js); false while one is not loaded, so the room's synth cue answers instead
      const snd = (name, o) => { try { const f = window.StageFrame; return !!(f && f.sound && f.sound(name, o)); } catch (e) { return false; } };
      // the six bells of the page, the biggest (lowest) first, and the old song pinned on the drum: F A C A D E
      const NOTES = ['C', 'D', 'E', 'F', 'G', 'A'];
      const HZ = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0];
      const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
      const ORIGINAL = [3, 5, 0, 5, 1, 2];
      const MIRROR = ORIGINAL.slice().reverse();          // read from the opposite rim: E D A C A F
      const NOTE_S = 0.72;                                // one measure, one turn of the drum
      const NOTE_TEXT = 'You were never only the seeker.';
      const FRAG = { id: 'mirror_fragment_4', img: './assets/items/item_mirror_fragment_4.png' };
      const KEY_RELIC = { id: 'lutenist_key', img: './assets/items/item_lutenist_key.png' };
      // while hub-core does not know these relics yet, their cards still open with these words
      const RELIC_FALLBACK = {
        mirror_fragment_4: { id: 'mirror_fragment_4', name: 'Fragment IV of the Mirror · The Automaton Orchestra', category: 'Mirror Fragment', image: 'assets/items/item_mirror_fragment_4.png', origin: 'The Automaton Orchestra · Tower III · Station 23', lore: 'A winged horse in bronze, rearing, caught in the glass. When the orchestra had played the song in the mirror, the drum turned once more by itself and a drawer opened in its end. It lay inside. Four of nine.' },
        lutenist_key: { id: 'lutenist_key', name: 'The Lutenist’s Key', category: 'Clockwork', image: 'assets/items/item_lutenist_key.png', origin: 'The Automaton Orchestra · Tower III · Station 23', lore: 'The brass winding key of the clockwork orchestra, with a lute on its bow. It lay under the lutenist’s stool, dropped long ago. Aurelia says the Order’s machines all wind from the same gear. Aurelia closed Hermes’s hand round it: keep it, we will need it higher up.' }
      };

      const el = {
        close: $('btn-close-orchestra'), speaker: $('orchestra-speaker'), dispatch: $('orchestra-dispatch-text'),
        listenStep: $('orchestra-listen-step'), listen: $('btn-orchestra-listen'), listenFeedback: $('orchestra-listen-feedback'),
        pinStep: $('orchestra-pin-step'), drum: $('orchestra-drum'), play: $('btn-orchestra-play'), reset: $('btn-orchestra-reset'),
        again: $('btn-orchestra-again'), pinFeedback: $('orchestra-pin-feedback'), sound: $('orchestra-sound'), hint: $('orchestra-hint'),
        victory: $('orchestra-victory'), victoryText: $('orchestra-victory-text'), done: $('btn-orchestra-reward'),
        stage: $('orchestra3d-stage'), canvas: $('orchestra3d-canvas'), subtitle: $('orchestra3d-subtitle'), fade: $('orchestra3d-fade'),
        status: $('orchestra3d-status'), bolts: $('orchestra3d-bolts'), score: $('orchestra3d-score'),
        howto: $('orchestra3d-howto'), help: $('btn-orchestra-howto'),
        watch: $('orchestra-watch'), oldsong: $('orchestra-oldsong'), verses: $('orchestra-verses'), tempo: $('btn-orchestra-tempo'),
        gauge: $('orchestra3d-tempo'), mine: $('btn-orchestra-mine'), oldsong2: $('orchestra-oldsong-ii')
      };

      // the fragment at the end is a photograph now
      const fragImg = modal.querySelector('.orchestra-fragment');
      if (fragImg) fragImg.src = FRAG.img;
      const isDone = () => get(KEYS.done) === 'true';
      const heard = () => isDone() || get(KEYS.heard) === 'true';
      // the acts: 1 watch the players and pin their old song, 2 the mirror on the crank in three verses, 3 won
      const act = () => (isDone() ? 3 : heard() || get(KEYS.act) === '2' ? 2 : 1);
      const soundOn = () => !(window.EclipseAmbience && window.EclipseAmbience.state && window.EclipseAmbience.state().muted);
      const jget = (k, d) => { try { const v = JSON.parse(get(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
      const missCount = () => Object.assign({ pin: 0, song: 0, tempo: 0 }, jget(KEYS.misses, {}));
      function addMiss(kind) { const m = missCount(); m[kind] = (m[kind] || 0) + 1; set(KEYS.misses, JSON.stringify(m)); return m[kind]; }
      // Act I: the measures pinned right by watching (the pin of measure m then stands on ORIGINAL[m]); -1 is an empty measure
      const mimeRight = () => { const a = jget(KEYS.mime, []); return Array.isArray(a) ? a.filter((m) => Number.isInteger(m) && m >= 0 && m < 6) : []; };
      const verse = () => (isDone() ? 3 : Math.max(0, Math.min(3, parseInt(get(KEYS.verse) || '0', 10) || 0)));
      const noTempo = () => get(KEYS.notempo) === 'true';
      function loadPins() {
        if (isDone()) return MIRROR.slice();
        if (act() === 1) { const r = mimeRight(); return ORIGINAL.map((x, m) => (r.indexOf(m) >= 0 ? x : -1)); }
        try {
          const p = JSON.parse(get(KEYS.pins) || 'null');
          if (Array.isArray(p) && p.length === 6 && p.every((r) => Number.isInteger(r) && r >= 0 && r < 6)) return p;
        } catch (e) {}
        return ORIGINAL.slice();
      }
      let pins = loadPins();
      // each player is tied to two neighbouring bells by the tracker cords (the page draws them in pairs): lute C D, flute E F,
      // dulcimer G A; the lower bell of a pair is the low hand (the thick string, the lower hole, the long bar on the left)
      const PLAYER_OF = (r) => Math.floor(r / 2), HIGH_OF = (r) => r % 2 === 1;
      const GESTURE_WORDS = [
        ['The lutenist plucks low, by the bowl of his lute.', 'The lutenist plucks high, up the neck of his lute.'],
        ['The flautist lifts a finger from the lower hole of his flute.', 'The flautist lifts a finger from the upper hole of his flute.'],
        ['The dulcimer player strikes the long bar on the left.', 'The dulcimer player strikes the short bar on the right.']
      ];

      // Two ladders: Act I (watching the players) and Act II (the song in the mirror; the Wire 45 gift gives its first note)
      const NOOP_HINTS = { fail() {}, level: () => 0, refresh() {} };
      const mimeHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's23-mime', station: 'Station 23', title: 'the players’ old song', group: 'stage',
        anchor: () => el.listenFeedback, solved: () => act() >= 2, active: () => act() === 1,
        texts: [
          'Watch who moves when the carriage stops over a measure, and where the hand goes. Set a pin, and the player tied to that bell answers you: compare the two gestures.',
          'Look at the bells on your page “The Automaton Orchestra”: their cords hang in pairs. Each player is tied to two neighbouring bells, the lute to the deepest two, the flute to the middle two, the dulcimer to the highest two.',
          'In each pair a low hand rings the lower bell: the thick string by the bowl, the hole nearer the foot of the flute, the long bar on the left. Measure I is the flute: watch which hole.'
        ]
      }) : NOOP_HINTS;
      const pinHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's23-score', station: 'Station 23', title: 'the song in the mirror', group: 'stage',
        anchor: () => el.pinFeedback, solved: isDone, active: () => act() === 2,
        texts: [
          'Read your page “The Automaton Orchestra” once more, Silvia: the song that opens the gate is not the old song the players remember. It is its reflection.',
          'A mirror gives a song back from its other end. The last note struck is the first to unlock.',
          'Let us set the first pin together. The old song ends on E, in measure VI. So the pin of measure I goes on the row of E. The others follow the same way, towards the right rim.'
        ]
      }) : NOOP_HINTS;

      // ---- sound: the bells under the soundboard, and the three players at the end ----
      let audio = null;
      function ensureAudio() {
        if (!soundOn()) return null;
        try {
          if (!audio) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            const ctx = new Ctx();
            const master = ctx.createGain();
            master.gain.value = 0.85;
            master.connect(ctx.destination);
            audio = { ctx, master };
          }
          if (audio.ctx.state !== 'running') Promise.resolve(audio.ctx.resume()).catch(() => {});
          return audio;
        } catch (e) { return null; }
      }
      function bell(i, at, vol) {
        const a = ensureAudio();
        if (!a) return;
        const { ctx } = a, t = at || ctx.currentTime;
        const out = ctx.createGain();
        out.gain.setValueAtTime(0.0001, t);
        out.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
        out.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = -0.5 + i * 0.2; out.connect(p); p.connect(a.master); } else out.connect(a.master);
        [[1, 1], [2.0, 0.32], [2.76, 0.16], [5.4, 0.05]].forEach(([m, g]) => {
          const o = ctx.createOscillator(), og = ctx.createGain();
          o.type = 'sine'; o.frequency.value = HZ[i] * m; og.gain.value = g;
          o.connect(og); og.connect(out); o.start(t); o.stop(t + 1.9);
        });
      }
      // one bell of the soundboard rings: the recorded bell, or the room's own
      // the letter of the struck bell lights on both rims of the unrolled drum, so the note is seen as well as heard
      // (11-12, the Operator) never in Act I: there the bell's letter lit beside the chart was the answer itself; Act I shows only
      // the number of the measure being played (the column over the chart), and she reads the note from the players' hands
      function flashBell(r) {
        if (!el.drum || act() === 1) return;
        el.drum.querySelectorAll('.orch-letter').forEach((n) => {
          if (n.textContent !== NOTES[r]) return;
          n.classList.remove('is-ringing'); void n.offsetWidth; n.classList.add('is-ringing');
          clearTimeout(n._ringT); n._ringT = setTimeout(() => n.classList.remove('is-ringing'), 1500);
        });
      }
      function ring(r, vol) {
        flashBell(r);
        if (!soundOn()) return;
        if (!snd('bell_' + NOTES[r] + '5', { volume: Math.min(1, (vol || 0.3) * 2.7) })) bell(r, 0, vol);
      }
      // the lutenist answers the bell an octave lower (and the dulcimer too, once the room is won)
      function pluck(r, vol, both) {
        if (!soundOn()) return;
        if (!snd('lute_' + NOTES[r] + '4', { volume: vol })) { const a = ensureAudio(); if (a) voice('lute', HZ[r] / 2, a.ctx.currentTime, 0.4, vol * 0.3, -0.45); }
        if (both) snd('musicbox_' + NOTES[r] + '4', { volume: vol * 0.7 });
      }
      // the three players: a plucked lute, a breathy pipe, a struck dulcimer (all made here, no samples)
      function voice(kind, f, t, dur, vol, pan) {
        const a = audio;
        if (!a) return;
        const { ctx } = a;
        const out = ctx.createGain();
        let tail = out;
        if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan || 0; out.connect(p); tail = p; }
        tail.connect(a.master);
        if (kind === 'lute') {
          const o = ctx.createOscillator(), lp = ctx.createBiquadFilter();
          o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass';
          lp.frequency.setValueAtTime(f * 7, t); lp.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.5);
          out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vol, t + 0.006); out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
          o.connect(lp); lp.connect(out); o.start(t); o.stop(t + dur + 0.7);
        } else if (kind === 'pipe') {
          const o = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain();
          o.type = 'sine'; o.frequency.value = f; vib.frequency.value = 5.2; vg.gain.value = f * 0.006;
          vib.connect(vg); vg.connect(o.frequency);
          out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(vol, t + 0.08); out.gain.setValueAtTime(vol, t + dur * 0.8); out.gain.linearRampToValueAtTime(0.0001, t + dur + 0.12);
          o.connect(out); o.start(t); vib.start(t); o.stop(t + dur + 0.2); vib.stop(t + dur + 0.2);
        } else {
          out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vol, t + 0.004); out.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.9);
          [[1, 1], [2, 0.4], [3.01, 0.18]].forEach(([m, g]) => {
            const o = ctx.createOscillator(), og = ctx.createGain();
            o.type = 'triangle'; o.frequency.value = f * m; og.gain.value = g;
            o.connect(og); og.connect(out); o.start(t); o.stop(t + dur + 1);
          });
        }
      }
      // the song in the mirror, as the orchestra plays it: the lute alone, then the pipe joins, the dulcimer under both
      const SONG_BEAT = 0.5;
      let songTimers = [];   // the recorded notes of the finale, put away if she leaves the room
      function orchestraSong() {
        const a = ensureAudio();
        if (!a) return;
        const t0 = a.ctx.currentTime + 0.15;
        songTimers.forEach(clearTimeout); songTimers = [];
        for (let pass = 0; pass < 2; pass++) {
          MIRROR.forEach((n, k) => {
            const t = t0 + (pass * 6 + k) * SONG_BEAT, f = HZ[n] / 2, N = NOTES[n];
            // the lutenist: the recorded lute (stage-frame.js) when it is loaded, timed by the clock of the room's own sound
            const ms = Math.max(0, (t - a.ctx.currentTime) * 1000);
            songTimers.push(setTimeout(() => { if (modal.style.display === 'none') return; if (!snd('lute_' + N + '4', { volume: 0.42 })) voice('lute', f, a.ctx.currentTime, SONG_BEAT * 0.9, 0.12, -0.45); if (pass) snd('musicbox_' + N + '4', { volume: 0.32 }); }, ms));
            if (pass) voice('pipe', HZ[n], t, SONG_BEAT * 0.95, 0.07, 0.45);
            if (k % 2 === 0) voice('dulcimer', HZ[n] / 4, t, SONG_BEAT * 1.8, 0.07, 0.2);   // two octaves under the note it carries
          });
        }
        const tEnd = t0 + 12 * SONG_BEAT;
        [349.23 / 2, 440 / 2, 523.25 / 2, 349.23].forEach((f, i) => voice(i === 3 ? 'pipe' : 'lute', f, tEnd + i * 0.05, 1.6, i === 3 ? 0.06 : 0.1, i % 2 ? 0.3 : -0.3));
        voice('dulcimer', 174.61, tEnd, 2, 0.09, 0.2);
      }

      // ---- the voice and the status ----
      function say(text) { if (el.dispatch) el.dispatch.textContent = '"' + text + '"'; }
      // live words from the two of them on the radio strip of the room (game-radio.js); a key makes a line once a visit
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none') return;
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      function feedbackTo(node, text, kind) {
        if (!node) return;
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      const listenFeedback = (t, k) => feedbackTo(el.listenFeedback, t, k);
      // a new turn of the drum: the last notice over the scene (calm-panel.js) goes, so an old line never sits over the new song
      function clearNotice() { const t = modal.querySelector('.chasm3d-stage > .calm-toast.is-on'); if (t) t.classList.remove('is-on'); }
      const pinFeedback = (t, k) => feedbackTo(el.pinFeedback, t, k);
      let playing = null;      // null, or { mode: 'old' | 'mine', m: measure now ringing, released: bolts slid so far, song, letters, marks, hand: true when her hand turns it }
      // the crank of the drum (the room's own gesture). pos counts measures along the drum: one turn of the crank, one measure.
      const crank = { pos: 0, want: 0, vel: 0, amt: 0, travel: 0, held: false, pid: null, pa: null, moved: 0, idle: 0, lockUntil: 0, hover: false, toy: null, toyT: 0, ui: null };
      // Act I: the players' loop (a clock that only runs while the room is in front of her), Act II: the lutenist's foot
      const MIME_REST = 3.6, MIME_M = 4.6, MIME_LOOP = MIME_REST + 6 * MIME_M, STROKES = [0.5, 2.2], ANSWER_MS = 1000, GEST_S = 1.6;
      // a turn of the crank for each tap of his foot: a natural swing of the arm, not a crawl (it was 4.5 s a turn, and her
      // hand could not hold it); a turn may come a good deal early or late and still count (Operator, 11-12-2026)
      const PER = [2.4, 2.0, 1.7], TOL_FAST = [0.4, 0.38, 0.35], TOL_SLOW = [0.6, 0.55, 0.5], COUNT_IN = 3, COUNT_AGAIN = 2;
      const TOL = TOL_FAST;
      const mime = { clock: 0, m: -1, loops: 0, stroke: -1, closed: {}, busy: false, said: {} };
      const tempo = { beat0: 0, beatN: -1, countUntil: 0, ratio: 0, lastWord: '', verseMisses: 0, offered: false };
      const per = () => PER[Math.min(2, verse())];
      function statusLine() {
        if (!el.status) return;
        const a = act();
        el.status.textContent = isDone() ? (crank.toy ? (crank.toy.dir > 0 ? 'The song in the mirror' : 'The old song') + ' · measure ' + ROMAN[crank.toy.m] : '✦ The door is open · Fragment IV')
          : playing && !playing.hand ? (playing.mode === 'old' ? 'The old song' : 'Your pins') + ' · measure ' + ROMAN[Math.max(0, playing.m)]
          : playing ? 'Verse ' + (playing.v + 1) + ' of 3 · measure ' + ROMAN[Math.max(0, playing.m)] + (playing.next > 6 ? ' · again' : '')
          : a === 2 ? (performance.now() < tempo.countUntil && !noTempo() ? 'Verse ' + (verse() + 1) + ' of 3 · his foot counts you in' : 'Verse ' + (verse() + 1) + ' of 3 · ' + (noTempo() ? 'no tempo' : 'turn in time with his foot'))
          : mime.loops < 1 ? 'The players remember · watch them once through'
          : mime.m < 0 ? 'The players rest a moment' : 'Measure ' + ROMAN[mime.m] + ' under the carriage';
      }
      // the score over the scene: what the drum rings, measure by measure (everything heard is also seen)
      let scoreCells = null;
      function buildScore() {
        if (scoreCells || !el.score) return;
        el.score.innerHTML = '<span class="orch3d-score-label"></span><span class="orch3d-score-row">' + ROMAN.map((n) => '<i><small>' + n + '</small><b>·</b></i>').join('') + '</span>';
        scoreCells = Array.prototype.slice.call(el.score.querySelectorAll('i'));
      }
      function paintScore(label, letters, marks) {
        buildScore();
        if (!scoreCells) return;
        el.score.querySelector('.orch3d-score-label').textContent = label || '';
        scoreCells.forEach((c, k) => {
          c.querySelector('b').textContent = letters[k] || '·';
          c.className = marks && marks[k] ? 'is-' + marks[k] : (letters[k] ? 'is-on' : '');
        });
        el.score.classList.toggle('is-on', !!label);
      }
      // Act I: the old song as far as she has pinned it right (the only letters the room writes before she earns them: none)
      function oldSongLetters() { const r = act() >= 2 ? [0, 1, 2, 3, 4, 5] : mimeRight(); return ORIGINAL.map((x, m) => (r.indexOf(m) >= 0 ? NOTES[x] : '')); }
      function paintOldSong(fresh) {
        if (!el.oldsong) return;
        const L = oldSongLetters();
        el.oldsong.innerHTML = '<span class="oo-label">The old song</span>' + ROMAN.map((n, m) => '<i class="' + (L[m] ? 'is-on' : '') + (fresh === m ? ' is-new' : '') + (act() === 1 && mime.m === m && mime.loops >= 1 ? ' is-open' : '') + '"><small>' + n + '</small><b>' + (L[m] || '·') + '</b></i>').join('');
        el.oldsong.setAttribute('aria-label', 'The old song, as you have pinned it: ' + ROMAN.map((n, m) => 'measure ' + n + ' ' + (L[m] || 'not yet')).join(', '));
        if (el.oldsong2) { el.oldsong2.innerHTML = '<span class="oo-label">The old song</span>' + ROMAN.map((n, m) => '<i class="is-on"><small>' + n + '</small><b>' + (L[m] || '·') + '</b></i>').join(''); el.oldsong2.setAttribute('aria-label', el.oldsong.getAttribute('aria-label')); }
      }
      let boltPips = null;
      function paintBolts(n, glowLast) {
        if (!el.bolts) return;
        if (!boltPips) boltPips = Array.prototype.slice.call(el.bolts.querySelectorAll('b'));
        boltPips.forEach((b, k) => { b.classList.toggle('is-on', k < n); b.classList.toggle('is-new', !!glowLast && k === n - 1); });
        el.bolts.setAttribute('data-n', String(n));
      }
      const boltsNow = () => (isDone() ? 6 : playing && playing.mode === 'mine' ? playing.released : act() === 2 ? 2 * verse() + (tempo.resume && tempo.resume.v === verse() ? 1 : 0) : 0);

      // ---- the drum, unrolled, in the panel: six measures across, the six bells down (A at the top), letters on both rims ----
      let cells = [], cursor = { m: 0, r: 2 };
      function buildGrid() {
        if (!el.drum || cells.length) return;
        const head = document.createElement('div');
        head.className = 'orch-grid-row orch-grid-head';
        head.setAttribute('role', 'row');
        head.innerHTML = '<span class="orch-rim" role="columnheader" aria-label="Left rim">◖</span>' + ROMAN.map((n) => '<span class="orch-col" role="columnheader">' + n + '</span>').join('') + '<span class="orch-rim" role="columnheader" aria-label="Right rim">◗</span>';
        el.drum.appendChild(head);
        for (let r = 5; r >= 0; r--) {
          const row = document.createElement('div');
          row.className = 'orch-grid-row';
          row.setAttribute('role', 'row');
          const lab = (side) => { const s = document.createElement('span'); s.className = 'orch-letter'; s.setAttribute('role', 'rowheader'); s.textContent = NOTES[r]; s.title = 'Bell ' + NOTES[r] + ' · ' + side + ' rim'; return s; };
          row.appendChild(lab('left'));
          for (let m = 0; m < 6; m++) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'orch-cell';
            b.setAttribute('role', 'gridcell');
            b.dataset.m = String(m); b.dataset.r = String(r);
            b.tabIndex = -1;
            b.innerHTML = '<i class="orch-rust" aria-hidden="true"></i><i class="orch-pin" aria-hidden="true"></i>';
            b.addEventListener('click', () => { cursor = { m, r }; setPin(m, r); });
            b.addEventListener('focus', () => { cursor = { m, r }; paintGrid(); hoverFromPanel(m, r); });
            b.addEventListener('pointerenter', () => hoverFromPanel(m, r));
            b.addEventListener('pointerleave', () => hoverFromPanel(-1, -1));
            row.appendChild(b);
            cells.push(b);
          }
          row.appendChild(lab('right'));
          el.drum.appendChild(row);
        }
        el.drum.addEventListener('keydown', (e) => {
          const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
          if (mv) {
            e.preventDefault();
            cursor = { m: Math.max(0, Math.min(5, cursor.m + mv[0])), r: Math.max(0, Math.min(5, cursor.r + mv[1])) };
            focusCell();
          } else if (e.key === 'Home' || e.key === 'End') {
            e.preventDefault(); cursor.m = e.key === 'Home' ? 0 : 5; focusCell();
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault(); setPin(cursor.m, cursor.r);
          }
        });
        el.drum.addEventListener('focusout', () => setTimeout(() => { if (!el.drum.contains(document.activeElement)) hoverFromPanel(-1, -1); }, 0));
      }
      const cellAt = (m, r) => cells.find((c) => +c.dataset.m === m && +c.dataset.r === r);
      function focusCell(still) { const c = cellAt(cursor.m, cursor.r); if (c) c.focus({ preventScroll: !!still }); }
      // the side panel scrolls to the top of Part II, its title clear of the sticky tabs (on a phone the panel is not its own scroller)
      function showPinStep() {
        const p = el.pinStep && el.pinStep.closest('.chasm3d-panel');
        if (!p || p.scrollHeight <= p.clientHeight + 2 || getComputedStyle(p).overflowY === 'visible') { const c = cellAt(cursor.m, cursor.r); if (c) c.scrollIntoView({ block: 'nearest' }); return; }
        const tabs = p.querySelector('.calm-tabs'), lift = tabs && getComputedStyle(tabs).position === 'sticky' ? tabs.offsetHeight : 0;
        const top = el.pinStep.getBoundingClientRect().top - p.getBoundingClientRect().top + p.scrollTop - lift - 8;
        p.scrollTo({ top: Math.max(0, top), behavior: reduced() ? 'auto' : 'smooth' });
      }
      // the measure under the carriage that takes a pin now (Act I), or -1
      const openMeasure = () => (act() === 1 && mime.loops >= 1 && mime.m >= 0 && !mime.closed[mime.m] && pins[mime.m] < 0 ? mime.m : -1);
      function paintGrid(justM) {
        const a = act(), open = openMeasure();
        if (el.drum) el.drum.querySelectorAll('.orch-grid-head .orch-col').forEach((n, k) => n.classList.toggle('is-now', a === 1 && !isDone() && mime.m === k));
        const lockedOut = isDone() || !!playing || (a === 1 && (mime.loops < 1 || mime.busy));
        cells.forEach((c) => {
          const m = +c.dataset.m, r = +c.dataset.r, pin = pins[m] === r;
          c.classList.toggle('has-pin', pin);
          c.classList.toggle('has-rust', false);
          c.classList.toggle('is-open', a === 1 && mime.loops >= 1 && m === mime.m);
          c.classList.toggle('is-ringing', !!playing && playing.m === m && pin);
          c.classList.toggle('is-moved', pin && justM === m);
          const gold = quillRing && quillOn() && !isDone() && a === 2 && m === 0 && r === MIRROR[0];
          c.classList.toggle('is-quill', gold);
          c.tabIndex = m === cursor.m && r === cursor.r ? 0 : -1;
          c.disabled = lockedOut || (a === 1 && m !== open && !pin);
          c.setAttribute('aria-label', 'Measure ' + ROMAN[m] + ', bell ' + NOTES[r] + (pin ? ': the pin of this measure is here' : ': empty')
            + (a === 1 && m === mime.m && mime.loops >= 1 ? '. Under the carriage now' : '') + (gold ? '. The lutenist’s quill rang this note' : ''));
          c.setAttribute('aria-selected', pin ? 'true' : 'false');
        });
      }

      // ---- the pins ----
      function setPin(m, r) {
        if (isDone() || playing || m < 0 || m > 5 || r < 0 || r > 5) return false;
        if (act() === 1) return mimeTry(m, r);
        if (pins[m] === r) { if (!cue('tick', { f: 1500, v: 0.05 }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick(); scenePinNudge(m); return false; }
        const from = pins[m];
        pins[m] = r;
        set(KEYS.pins, JSON.stringify(pins));
        if (!snd('pin_click', { volume: 0.6 }) && !cue('click') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        ring(r, 0.12);   // the bell answers softly as the pin goes in
        scenePinMove(m, from, r);
        if (el.pinFeedback && el.pinFeedback.classList.contains('is-error')) pinFeedback('', '');
        paintScore('', []);
        paintGrid(m);
        statusLine();
        syncInvite();
        return true;
      }
      function resetPins() {
        if (playing || act() !== 2) return;
        ORIGINAL.forEach((r, m) => { if (pins[m] !== r) scenePinMove(m, pins[m], r); });
        pins = ORIGINAL.slice();
        set(KEYS.pins, JSON.stringify(pins));
        cue('brassTurn');
        pinFeedback('Every pin back where the players’ old song had it.', '');
        paintScore('', []);
        render();
      }

      // =====================================================================
      // ACT I. The players mime their old song on a loop; the carriage stops over one measure at a time. She pins the measure
      // under the carriage: the pin makes its own player answer and rings its bell. Right, it stays and its letter is written;
      // wrong, it springs out and that measure waits for the next time round. The first loop of every visit is to watch.
      // =====================================================================
      let mimeTimer = 0, mimeLast = 0;
      const mimePaused = () => modal.style.display === 'none' || !!(cine && cine.active) || !!(el.howto && !el.howto.hidden) || !!(reward && reward.isOpen());
      const gestureOf = (r, answer) => ({ p: PLAYER_OF(r), high: HIGH_OF(r), t: performance.now(), answer: !!answer });
      function watchLine() {
        if (!el.watch) return;
        const g = view.gesture, a = act();
        if (a !== 1) { el.watch.textContent = ''; return; }
        let t = mime.loops < 1 ? 'Watch the players once all the way through: ' : '';
        t += mime.m < 0 ? (mime.loops < 1 && mime.clock < MIME_REST ? 'they lift their hands…' : 'the players rest, and begin again from measure I.')
          : 'Measure ' + ROMAN[mime.m] + (mime.loops >= 1 ? (pins[mime.m] >= 0 ? ' · pinned' : mime.closed[mime.m] ? ' · it has passed you by this time' : ' · under the carriage: set its pin') : '');
        el.watch.textContent = t;
        // for a reader of the screen, and on a machine without the 3D room, the gesture in words
        let sr = el.watch.querySelector('.orch-sr');
        if (g && performance.now() - g.t < 1800 && mime.m >= 0 && !g.answer) {
          if (!sr) { sr = document.createElement('span'); sr.className = W ? 'orch-sr' : 'orch-sr is-shown'; }
          sr.textContent = ' ' + GESTURE_WORDS[g.p][g.high ? 1 : 0];
          el.watch.appendChild(sr);
        }
      }
      function mimeStart() {
        if (act() !== 1) return;
        Object.assign(mime, { clock: 0, m: -1, loops: 0, stroke: -1, closed: {}, busy: false });
        mimeLast = performance.now();
        clearInterval(mimeTimer);
        mimeTimer = setInterval(mimeTick, 60);
      }
      function mimeStop() { clearInterval(mimeTimer); mimeTimer = 0; mime.m = -1; }
      function mimeTick() {
        const now = performance.now(), dt = Math.min(0.25, (now - mimeLast) / 1000);
        mimeLast = now;
        if (act() !== 1 || modal.style.display === 'none') { mimeStop(); return; }
        if (mimePaused()) return;
        mime.clock += dt;
        const loops = Math.floor(mime.clock / MIME_LOOP), pos = mime.clock - loops * MIME_LOOP;
        const m = pos < MIME_REST ? -1 : Math.min(5, Math.floor((pos - MIME_REST) / MIME_M)), sub = m < 0 ? 0 : pos - MIME_REST - m * MIME_M;
        let changed = false;
        if (loops !== mime.loops) {
          mime.loops = loops; changed = true;
          if (loops === 1 && !mime.said.loop) { mime.said.loop = true; talk({ who: 'Aurelia', text: 'There, the whole of it. Now, as each measure comes round under the carriage, give it its pin.' }); }
        }
        if (m !== mime.m) {
          mime.m = m; mime.stroke = -1; changed = true;
          if (m >= 0) {
            delete mime.closed[m];
            if (W) W.carX = bandX(m);   // only the carriage slides: the drum stays still under her pointer while she aims
            if (!cue('tick', { f: 900, v: 0.04 }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
          }
        }
        if (m >= 0) {
          const k = STROKES.filter((s) => sub >= s).length - 1;
          if (k > mime.stroke) {
            mime.stroke = k;
            const r = ORIGINAL[m];
            view.gesture = gestureOf(r, false);
            view.musician = now;
            // a pinned measure plucks its bell as the players play it: the song grows as she pins it
            // every measure rings its own bell as the players play it, and that bell swings and glows: she can hear and see
            // which note it is (Operator, 10-12: with silent measures the room could not be played); a pinned one also plucks
            ring(r, pins[m] === r ? 0.24 : 0.2);
            if (W) { const b = W.bellsArr[r]; if (b) b.t = now; }
            if (pins[m] === r) { pluck(r, 0.22); if (W) { const p = W.pinsW[m]; if (p) p.flash = 1; } }
            changed = true;
          }
        }
        if (changed) { watchLine(); paintOldSong(); paintGrid(); statusLine(); }
      }
      const MIME_RIGHT = [
        { who: 'Hermes', text: 'It stayed! The pin sits, and the old fellow nods. One measure of their song back where it lived.' },
        { who: 'Aurelia', text: 'Two. You read their hands better than I do, little bird.' },
        { who: 'Hermes', text: 'Half the song stands in the drum. Listen to it growing as they play.' },
        { who: 'Aurelia', text: 'Four. The lutenist has stopped frowning, I swear it.' },
        { who: 'Hermes', text: 'One more, Silvia. They are waiting for it.' }
      ];
      const MIME_WRONG = {
        1: { who: 'Hermes', text: 'Out it springs. Did you see who answered your pin? Not the one who moved for that measure.' },
        3: { who: 'Aurelia', text: 'Each of them answers two bells, no more. Find which two, and the rest is watching.' },
        6: { who: 'Hermes', text: 'Slowly. Watch the whole loop with your hands in your lap, then choose.' }
      };
      function mimeTry(m, r) {
        if (mime.busy) return false;
        if (mime.loops < 1) { listenFeedback('Watch them once all the way through first, Silvia. Then pin each measure as it comes round.', ''); return false; }
        if (pins[m] >= 0) { scenePinNudge(m); return false; }
        if (m !== mime.m || mime.closed[m]) {
          listenFeedback(mime.closed[m] && m === mime.m ? 'That measure has passed you by this time. Wait for the players to come round to it again.'
            : 'Only the measure under the carriage takes a pin' + (mime.m >= 0 ? ': now it is measure ' + ROMAN[mime.m] + '.' : '. The players are resting.'), '');
          scenePinNudge(m);
          return false;
        }
        mime.busy = true;
        pins[m] = r;
        if (!snd('pin_click', { volume: 0.6 }) && !cue('click') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        scenePinMove(m, -1, r);
        ring(r, 0.26); pluck(r, 0.28);
        if (W) { const b = W.bellsArr[r]; if (b) b.t = performance.now(); }
        view.gesture = gestureOf(r, true);   // the pin makes its own player answer
        listenFeedback('The pin goes in, and the ' + ['lutenist', 'flautist', 'dulcimer player'][PLAYER_OF(r)] + ' answers…', '');
        paintGrid(m);
        playTimers.push(setTimeout(() => {
          mime.busy = false;
          if (act() !== 1 || modal.style.display === 'none') return;
          if (r === ORIGINAL[m]) {
            const list = mimeRight().concat([m]).filter((x, i, a) => a.indexOf(x) === i);
            set(KEYS.mime, JSON.stringify(list));
            cue('archLock', { step: list.length }) || cue('click');
            if (W && W.fx && W.fx.sparks && !reduced()) { const v = W.radial(m, r, 0.05, new W.T.Vector3()); W.spin.localToWorld(v); W.fx.sparks.emit({ x: v.x, y: v.y, z: v.z }, 14, { color: 0xffe0a0, size: [0.01, 0.026], speed: [0.1, 0.35], up: [0.15, 0.35], life: [0.4, 0.9], alpha: 0.9, gravity: -0.4, spread: 0.05 }); }
            listenFeedback('His hand moved as theirs did. The pin stays, and measure ' + ROMAN[m] + ' of the old song is ' + NOTES[r] + '.', 'ok');
            paintOldSong(m);
            if (list.length < 6) talk(MIME_RIGHT[list.length - 1]);
            if (list.length >= 6) { mimeDone(); return; }
          } else {
            pins[m] = -1;
            mime.closed[m] = true;
            if (W && W.pinsW[m]) W.pinsW[m].pop = performance.now();
            cue('wrong');
            if (W && W.fx && W.fx.gait) W.fx.gait.react('flinch');
            const n = addMiss('pin');
            if (n % 2 === 0) mimeHints.fail();
            listenFeedback('His gesture is not theirs for measure ' + ROMAN[m] + '. The pin springs out. Wait for the players to come round to it again.', 'error');
            if (MIME_WRONG[n]) talk(MIME_WRONG[n]);
          }
          paintGrid(); statusLine(); watchLine(); render();
        }, ANSWER_MS));
        return true;
      }
      // all six stand: Hermes winds the drum, and the old song plays for the first time in fifty years
      function mimeDone() {
        mimeStop();
        pins = ORIGINAL.slice();
        set(KEYS.pins, JSON.stringify(pins));
        set(KEYS.act, '2');
        set(KEYS.heard, 'true');
        mimeHints.refresh();
        talk({ who: 'Hermes', text: 'Six pins, their whole song. Stand back, Silvia. I am winding the key.' }, 's23-act1-done');
        render();
        oldPending = true;   // his foot waits until the old song has played
        playTimers.push(setTimeout(() => { oldPending = false; if (modal.style.display !== 'none') turnDrum('old', true); }, 1800));
      }

      // ---- the drum turns by itself: the old song (after Act I, and "Hear the old song again") ----
      let playTimers = [], oldPending = false;
      function clearPlay() { playTimers.forEach(clearTimeout); playTimers = []; oldPending = false; }
      // one measure rings: its bell, its letter on the score, its player
      function strike(m, k) {
        const r = playing.song[m];
        playing.m = m;
        ring(r, 0.3);
        sceneBell(m, r);
        view.gesture = gestureOf(r, true);
        const at = k == null ? m : ((k % 6) + 6) % 6;
        if (k != null && (k === 6 || (k === 0 && playing.base < 0))) playing.letters = [];
        playing.letters[at] = NOTES[r];
        paintScore(playing.mode === 'old' ? 'The old song' : playing.mode === 'pins' ? 'Your pins' : k < 0 ? 'Practice · find his beat' : 'Verse ' + (playing.v + 1) + (k >= 6 ? ' · again' : ''), playing.letters, null);
        paintGrid();
        statusLine();
      }
      function turnDrum(mode, first) {
        if (playing || isDone() || (mode !== 'old' && mode !== 'pins') || act() !== 2) return;
        const song = mode === 'pins' ? pins.slice() : ORIGINAL.slice();
        playing = { mode, m: -1, released: 0, song, letters: [], marks: [] };
        clearPlay();
        clearNotice();
        crankLetGo(true);
        crank.pos = crank.want = 0;
        ensureAudio();
        const ms = NOTE_S * 1000 * 1.25;
        if (!snd('clockwork_wind', { volume: 0.55 })) cue('brassTurn');
        sceneWind(mode);
        paintScore(mode === 'pins' ? 'Your pins' : 'The old song', []);
        if (mode === 'pins') pinFeedback('The drum plays your pins once, slowly: listen, and read the letters over the scene.', '');
        else pinFeedback(first ? 'Hermes winds the key. The drum rolls, and the players play their old song, measure by measure.' : 'Hermes turns the key once more: the players’ old song.', '');
        mood();
        render();
        for (let m = 0; m < 6; m++) playTimers.push(setTimeout(() => { if (playing && playing.mode === mode) { strike(m); pluck(song[m], 0.28); } }, 900 + m * ms));
        playTimers.push(setTimeout(() => endOld(first), 900 + 6 * ms));
      }
      function endOld(first) {
        if (!playing || playing.hand) return;
        const wasPins = playing.mode === 'pins', heardPins = playing.song.slice();
        playing = null;
        sceneStill();
        if (first) {
          say('Their old song, Silvia, for the first time in fifty years. The players lifted their hands, and the door at the back did not even creak. Your page says the gate wants its reflection. And listen: the lutenist is tapping his foot.');
          pinFeedback('The old song played, and not one bolt stirred. Now move the pins on the drum chart to the song your page asks for, then turn the crank on his taps.', '');
          talk({ who: 'Aurelia', text: 'He keeps time with his foot, see? Whatever we play, we play it at his pace.' }, 's23-act2');
          startTempo(0);
          const focusFirst = () => { if (modal.style.display !== 'none' && !(el.howto && !el.howto.hidden)) { showPinStep(); focusCell(true); } };
          setTimeout(focusFirst, 400);
        } else if (wasPins) {
          const L = heardPins.map((r) => NOTES[r]).join(' ');
          if (heardPins.join() === ORIGINAL.join()) pinFeedback('Your pins play ' + L + ': still the players’ old song. Your page says the door wants something else of it.', '');
          else if (heardPins.join() === MIRROR.join()) { pinFeedback('Your pins play ' + L + '. Aurelia looks at the door: “It is listening.” Now turn the crank, one turn on each tap of his foot.', 'ok'); talk({ who: 'Aurelia', text: 'That one. The door is listening, I swear it. Now the crank, little bird, on his taps.' }); }
          else pinFeedback('Your pins play ' + L + '. The old song was ' + ORIGINAL.map((r) => NOTES[r]).join(' ') + '. Is yours the one your page asks for?', '');
        } else pinFeedback('', '');
        mood();
        render();
      }

      // ---- the satchel: the gilded feather as the lutenist's quill (the Operator's decision of 4 Dec 2026) ----
      // Old lutes were played with a quill. Hermes lends the lutenist the gilded feather (the one Silvia may have kept at the
      // masks): he plucks E twice, where the old song ends and again for measure I, and a gold ring stays on that one hole of
      // the drum. One note, never the song. The feather is NOT spent: Hermes puts it back in the satchel.
      const QUILL = 'gilded_feather', QUILL_RING_MS = 2400, QUILL_HOLD_S = 8;
      const RU = () => window.RelicUse;
      const quillOn = () => get(KEYS.feather) === 'used';
      let quillAsked = false, quillRing = false, quillTimer = 0, quillTimers = [];
      function quillFits() {
        return modal.style.display !== 'none' && heard() && !isDone() && !playing && !quillOn()
          && !(cine && cine.active) && !(el.howto && !el.howto.hidden) && !(reward && reward.isOpen());
      }
      function quillClear() { clearTimeout(quillTimer); quillTimers.forEach(clearTimeout); quillTimers = []; }
      function quillPluck(m, mark) {
        const r = MIRROR[0];
        pluck(r, 0.45); ring(r, 0.16);
        if (W) {
          const b = W.bellsArr[r]; if (b) b.t = performance.now();
          // a burst of gold at that hole of the drum (the stage may be out of the picture on a phone; the drum never is)
          if (W.fx && W.fx.sparks && !reduced()) {
            const v = W.radial(m, r, 0.02, new W.T.Vector3()); W.spin.localToWorld(v);
            W.fx.sparks.emit({ x: v.x, y: v.y, z: v.z }, 18, { color: 0xffd890, size: [0.012, 0.03], speed: [0.1, 0.4], up: [0.15, 0.4], life: [0.5, 1.1], alpha: 0.95, gravity: -0.4, spread: 0.06 });
          }
        }
        view.musician = performance.now();
        const letters = [], marks = [];
        letters[m] = NOTES[r]; marks[m] = mark;
        paintScore('The lutenist’s quill', letters, marks);
      }
      function useQuill() {
        if (!quillFits()) return false;
        set(KEYS.feather, 'used');
        quillClear();
        clearNotice();
        view.quillT = performance.now();
        if (!cue('shimmer', { deg: 23 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        if (W && W.quill && W.fx && W.fx.sparks && !reduced()) {
          const at = W.quill.getWorldPosition(new W.T.Vector3());
          W.fx.sparks.emit({ x: at.x, y: at.y, z: at.z }, 14, { color: 0xffd890, size: [0.012, 0.03], speed: [0.1, 0.35], up: [0.1, 0.3], life: [0.5, 1.1], alpha: 0.9, gravity: -0.3, spread: 0.2 });
        }
        subtitle('Hermes slips the gilded feather between the lutenist’s pearwood fingers. A quill again, as old lutes were played.', 5, 'act');
        say((get('order_masks_feather') === 'declined' ? 'The feather you kept at the masks, Silvia! ' : 'The gilded feather of my last pigeon, Silvia. ')
          + 'In his fingers it is a quill again. Listen: he plucks E, the note the old song ends on, and then gives it to measure I. The rest is yours. The feather goes back in the satchel after.');
        render();
        quillTimers.push(setTimeout(() => quillPluck(5, ''), 1100));
        quillTimers.push(setTimeout(() => {
          quillPluck(0, 'ok');
          quillRing = true;
          paintGrid();
          const c = cellAt(0, MIRROR[0]);
          if (c) { c.classList.remove('is-quill-new'); void c.offsetWidth; c.classList.add('is-quill-new'); }
          pinFeedback('The quill rang E twice: once where the old song ends, at measure VI, and once for measure I. A gold ring marks that hole on the drum.', 'ok');
          render();
        }, QUILL_RING_MS));
        quillTimers.push(setTimeout(() => subtitle('Hermes takes the feather back from the lutenist and slips it into the satchel.', 4, 'act'), QUILL_HOLD_S * 1000 - 600));
        return true;
      }
      function askQuill() {
        const ru = RU();
        if (!ru || ru.isOpen() || !quillFits()) return;
        if (crank.held) return;   // her hand is on the crank again: the tray would fall over it mid-turn (the next stuck song may ask)
        quillAsked = true;
        ru.ask({
          who: 'Hermes asks',
          ask: 'Look at the lutenist, Silvia: his fingers are bare. Old lutes were played with a quill, a feather with a fine tip. Give him one, and he might pluck us one true note. Have we anything?',
          want: QUILL,
          wrong: {
            tuning_pebble: 'The pebble would only knock on his lute. Something light, Silvia, with a fine tip.',
            signal_mirror: 'A mirror cannot pluck a string. Something light, with a fine tip.',
            surveyor_compass: 'The needle would scratch his strings. Something softer.'
          },
          cancel: 'Not now',
          onRight: () => { useQuill(); },
          onCancel: () => {
            set(KEYS.feather, get(KEYS.feather) === 'asked' ? 'declined' : 'asked');
            say('Bare fingers, then. If you think of a quill, hand it to me from the satchel.');
          }
        });
      }
      // after a song that stuck: once a visit, and on a later visit once more at most
      function quillAskSoon() {
        const ru = RU(), st = get(KEYS.feather) || '';
        if (quillAsked || st === 'used' || st === 'declined' || !ru || !ru.has(QUILL)) return;
        clearTimeout(quillTimer);
        quillTimer = setTimeout(askQuill, 2600);
      }
      if (window.RelicUse) window.RelicUse.register(QUILL, () => useQuill());

      // =====================================================================
      // THE CRANK. She takes the brass wheel at the drum and turns it with a circular drag: the drum turns with her hand,
      // one turn for one measure, and each pin plucks the comb under the front of the drum as it comes down, so the tune
      // plays at the speed of her hand. A ratchet lets it go forward only (backward the drum would play the answer). Let go,
      // and the flywheel runs on a little and falls into its notch. Once the room is won the pawl is lifted: forward the drum
      // plays the song in the mirror, backward it gives the old song back.
      // =====================================================================
      const MAX_TPS = 2.6, TEETH = 6;
      const strikeAt = (r) => (rowPhi(r) + 1.11) / (Math.PI * 2);   // the part of a turn after which the pin of row r reaches the comb
      const crankBusy = () => !!(playing && !playing.hand);
      const crankFree = () => modal.style.display !== 'none' && act() >= 2 && !(cine && cine.active) && !(el.howto && !el.howto.hidden) && !crankBusy()
        && !(reward && reward.isOpen()) && performance.now() >= crank.lockUntil && (isDone() || performance.now() >= tempo.countUntil);
      const crankCap = () => (isDone() ? Infinity : playing && playing.hand ? 12 - playing.base : 12);   // a verse: the song twice round the drum (and a practice pass before, or only the second half on a retry)
      function crankNotch() {   // the notch the wheel falls into: on this side of the pin, so no note rings by itself
        const c = crank, m = Math.floor(c.pos + 1e-6);
        if (playing && playing.hand) return Math.abs(c.pos - Math.round(c.pos)) < 0.01 ? Math.round(c.pos) : m;   // let go in a verse, the wheel settles back: it never runs on into the next turn by itself (that would be judged as her hand)
        if (!isDone()) return Math.round(c.pos);
        return c.pos - m >= strikeAt(MIRROR[((m % 6) + 6) % 6]) ? m + 1 : m;
      }
      function crankAngle(e) {   // where her hand is round the wheel, as she sees it (it grows clockwise); null on the hub itself
        const r = crank.ui.btn.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        return dx * dx + dy * dy < 81 ? null : Math.atan2(dy, dx);
      }
      function crankGrab(e) {
        const c = crank;
        if (c.held || !c.ui || (e.button != null && e.button > 0)) return;
        if (!crankFree()) return;
        e.preventDefault();
        c.held = true; c.pid = e.pointerId; c.want = c.pos; c.idle = 0; c.moved = 0;
        try { c.ui.btn.setPointerCapture(e.pointerId); } catch (err) {}
        c.pa = crankAngle(e);
        ensureAudio();
        if (!snd('pin_click', { volume: 0.3, rate: 0.8 })) cue('tick', { f: 1100, v: 0.05 });
        if (W && W.fx && W.fx.gait) W.fx.gait.react('nod');
        c.ui.btn.classList.add('is-held');
        c.ui.btn.classList.remove('is-teach');
      }
      // every sample of the hand since the last frame, not only the last one: on a slow machine Chrome sends one move a frame, and
      // a quick turn then jumped more than 2.2 radians between two moves, which was dropped as 'a jump across the hub' (the drum stood)
      function crankMove(e) {
        const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
        if (list && list.length > 1) list.forEach(crankMoveOne); else crankMoveOne(e);
      }
      function crankMoveOne(e) {
        const c = crank;
        if (!c.held || e.pointerId !== c.pid || performance.now() < c.lockUntil) return;
        const a = crankAngle(e), last = c.pa;
        c.pa = a;
        if (a == null || last == null) return;
        let d = a - last;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        if (Math.abs(d) > 2.2) return;                 // a jump across the hub is not a turn
        let turns = d / (Math.PI * 2);
        if (!isDone()) turns = Math.abs(turns);       // either way round her hand goes, the drum goes forward (a wheel that stood still under her hand felt broken)
        c.moved += Math.abs(turns);
        c.want = clamp(c.want + turns, c.pos - 0.6, c.pos + 0.6);   // a hand faster than the flywheel slips
        if (!isDone()) c.want = Math.min(crankCap(), c.want);
      }
      function crankLetGo(quiet) {
        const c = crank;
        if (!c.held) return;
        c.held = false; c.pa = null;
        try { c.ui.btn.releasePointerCapture(c.pid); } catch (err) {}
        c.pid = null;
        c.ui.btn.classList.remove('is-held');
        // the flywheel runs on a little before it falls into its notch
        c.want = reduced() || quiet ? c.pos : c.pos + clamp(c.vel * 0.16, isDone() ? -0.5 : 0, 0.5);
        if (!isDone()) c.want = Math.min(crankCap(), c.want);
        if (!quiet && c.moved < 0.02) crankTeach(true);   // a tap on the wheel: show the motion again
      }
      // the keyboard on the wheel: one press, one measure
      function crankKey(dir) {
        const c = crank;
        if (c.held || !crankFree()) return;
        if (!isDone()) dir = 1;
        ensureAudio();
        c.want = dir > 0 ? Math.floor(c.want + 1e-6) + 1 : Math.ceil(c.want - 1e-6) - 1;
        if (!isDone()) c.want = Math.min(crankCap(), c.want);
      }
      function crankSeen() {
        if (get(GESTURE_KEY) !== 'seen') set(GESTURE_KEY, 'seen');
        if (crank.ui) crank.ui.btn.classList.remove('is-teach', 'is-hint');
      }
      // the ghost hand: it turns the wheel once in the air, and the arrow of light stays until she has done it herself
      function crankTeach(again) {
        const u = crank.ui;
        if (!u || crank.held || !crankFree()) return;
        if (!again && get(GESTURE_KEY) === 'seen') return;
        u.btn.classList.add('is-hint');
        u.btn.classList.remove('is-teach');
        if (!reduced()) { void u.btn.offsetWidth; u.btn.classList.add('is-teach'); }
        clearTimeout(crankTeach.t);
        crankTeach.t = setTimeout(() => { u.btn.classList.remove('is-teach'); if (get(GESTURE_KEY) === 'seen') u.btn.classList.remove('is-hint'); }, 4200);
      }
      // ---- ACT II: a verse under her hand. Twelve turns (the song twice); each good pass slides a bolt. Each turn is timed
      //      against the lutenist's foot (unless she chose no tempo); the song is judged at the right rim, never measure by measure ----
      function handBegin() {
        if (playing || isDone() || act() !== 2) return;
        const now = performance.now();
        // (11-12, the Operator's choice) a slip after the verse's first bolt costs only the second half: she turns the song once
        // more from there; and the very first verse of a visit begins with a practice pass that is not judged, to find his beat
        const resume = tempo.resume && tempo.resume.v === verse() ? tempo.resume : null;
        tempo.resume = null;
        const practice = !resume && verse() === 0 && !view.practiced && !noTempo();
        const base = resume ? 6 : practice ? -6 : 0;
        playing = { mode: 'mine', m: -1, released: 2 * verse() + (resume ? 1 : 0), hand: true, next: base, base, practice, v: verse(), song: pins.slice(), letters: [], marks: [], lastCross: now, turn: base };
        clearNotice();
        if (!snd('clockwork_wind', { volume: 0.45 })) cue('brassTurn');
        sceneWind('mine');
        paintScore(practice ? 'Practice · find his beat' : 'Verse ' + (playing.v + 1) + (resume ? ' · again' : ''), []);
        pinFeedback(practice ? 'A practice pass: this time round nothing is judged. Find his beat, one turn on each tap.' : resume ? 'The first bolt of this verse held: turn the song once more.' : '', '');
        if (!view.saidVerse) { view.saidVerse = true; talk({ who: 'Hermes', text: 'That is it. One turn for each tap of his foot. Not faster, not slower. Breathe with him.' }); }
        mood();
        render();
      }
      function handStrike(k) {
        const pl = playing, m = ((k % 6) + 6) % 6, r = pl.song[m];
        strike(m, k);
        // (11-12) the orchestra grows with her: the bells alone in the first verse, the lute joins in the second, the flute in the third
        if (pl.v >= 1 && k >= 0) pluck(r, 0.3);
        if (pl.v >= 2 && k >= 0 && soundOn()) { const a = ensureAudio(); if (a) voice('pipe', HZ[r], a.ctx.currentTime + 0.02, Math.min(0.9, PER[pl.v] * 0.45), 0.07, 0.45); }
        crankSeen();
      }
      // the drum has finished turn k (it crossed into k+1): was it in time, and at the right rim, was it the right song?
      function judgeTurn(k, now) {
        const pl = playing;
        const d = (now - pl.lastCross) / 1000, P = PER[pl.v];
        pl.lastCross = now;
        pl.lastDur = d;
        if (k < 0) {   // the practice pass: the gauge tells her, nothing else
          tempo.ratio = P / Math.max(0.05, d);
          const fine = k === pl.base || (d / P >= 1 - TOL_FAST[pl.v] && d / P <= 1 + TOL_SLOW[pl.v]);
          tempo.okT = now; tempo.okWord = fine ? 'practice · in time' : d < P ? 'practice · a little fast' : 'practice · a little slow';
          if (k === -1) {
            view.practiced = true;
            pinFeedback('Practice done. From the next turn on, every turn counts: keep his time.', 'ok');
            talk({ who: 'Aurelia', text: 'You have his beat. Now it counts, little bird. Keep going, just like that.' });
          }
          return true;
        }
        if (!noTempo()) {
          tempo.ratio = P / Math.max(0.05, d);
          const ok = k === Math.max(0, pl.base) ? d <= P * 2.2 :   // the first turn starts the clock: it cannot be early (a press turned it in 0.4 s and was called too fast)
            d / P >= 1 - TOL_FAST[pl.v] && d / P <= 1 + TOL_SLOW[pl.v];
          if (ok) { tempo.okT = now; tempo.okWord = d / P < 0.85 ? 'in time · a touch quick' : d / P > 1.2 ? 'in time · a touch slow' : 'in time ✓'; }
          if (!ok) { tempoMiss(d < P ? 'fast' : 'slow'); return false; }
        }
        if (k === 5 || k === 11) {
          if (pl.song.join() !== MIRROR.join()) { songRefused(); return false; }
          pl.released = 2 * pl.v + (k === 5 ? 1 : 2);
          paintBolts(pl.released, true);
          sceneBolt(pl.released - 1);
          playTimers.push(setTimeout(() => cue('archLock', { step: pl.released }) || cue('click'), 200));
          if (k === 5) talk(pl.v === 0 ? { who: 'Aurelia', text: 'A bolt! Did you hear it slide? Again, the same, all the way round.' } : null);
          if (k === 11) { verseDone(pl); return false; }
        }
        return true;
      }
      // the hand let go, or ran ahead: the verse is lost, its bolts drop back; his foot counts her in again
      function endVerse() {
        const pl = playing, c = crank;
        playing = null;
        crankLetGo(true);
        c.lockUntil = performance.now() + 600;
        c.pos = c.want = Math.round(c.pos);
        playTimers.push(setTimeout(() => { if (!playing) { crank.pos = crank.want = 0; } }, 600));
        paintBolts(boltsNow());
        return pl;
      }
      const TEMPO_FAST = [
        'Too fast: the hammer swung before the bell came round, and this verse’s bolts dropped back. One turn for each tap of his foot.',
        'Your hand ran ahead of his foot. The hammer struck air, and the verse begins again.'
      ];
      const TEMPO_SLOW = [
        'Too slow: the drum ran down between his taps, and the hammer missed. This verse’s bolts dropped back. Keep the wheel turning.',
        'The drum lagged behind his foot, and the hammer missed its bell. The verse begins again.'
      ];
      function tempoMiss(kind) {
        const keep = playing && playing.hand && playing.released >= 2 * playing.v + 1;
        if (keep) tempo.resume = { v: playing.v };
        const pl = endVerse();
        view.missT = performance.now();
        sceneJam();
        cue('wrong');
        if (!snd('clockwork_run', { volume: 0.3, rate: 1.4 })) cue('brassTurn');
        const n = addMiss('tempo');
        tempo.verseMisses++;
        const list = kind === 'fast' ? TEMPO_FAST : TEMPO_SLOW;
        pinFeedback(keep ? (kind === 'fast' ? 'A little too fast, and the hammer struck air. But the first bolt of this verse holds: turn the song once more.' : 'A little too slow, and the hammer missed. But the first bolt of this verse holds: turn the song once more.') : list[(n - 1) % list.length], 'error');
        if (tempo.verseMisses === 1) talk(kind === 'fast' ? { who: 'Hermes', text: 'Easy, Silvia! Not a race. Watch his foot, and let the wheel come round with it.' } : { who: 'Aurelia', text: 'Do not let it stop, little bird. A drum that rests forgets its song.' });
        if (tempo.verseMisses >= 3 && !tempo.offered && !noTempo()) {
          tempo.offered = true;
          if (el.tempo) el.tempo.classList.add('is-offer');
          talk({ who: 'Hermes', text: 'My old hands hate his tempo too. Press “No tempo”, and we will step the drum one measure at a time.' });
        }
        countIn(pl ? pl.v : verse(), true);
        render();
      }
      const SONG_NO = [
        'The drum played your song through to the right rim. The bolts did not stir: the door does not know that song.',
        'Your song rang out to the last measure, and the door stayed as it was.',
        'The players played it gladly. The door did not answer.'
      ];
      function songRefused() {
        tempo.resume = null;
        const pl = endVerse();
        cue('wrong');
        sceneJam();
        const n = addMiss('song');
        pinHints.fail();
        const same = pl.song.join() === ORIGINAL.join();
        let line = same ? 'That was the players’ old song, note for note. The door knows it by heart and does not care for it.' : SONG_NO[(n - 1) % SONG_NO.length];
        if (!same && pinHints.level() >= 2) {
          const bad = pl.song.findIndex((r, m) => r !== MIRROR[m]);
          line += bad < 3 ? ' Aurelia frowns: “Something in the first half.”' : ' Aurelia tilts her head: “The start is right. Something in the second half.”';
        }
        pinFeedback(line, 'error');
        say(same ? 'The old song again, Silvia. The players liked it. The door did not move an inch.' : n % 2 ? 'It is a song, and a pretty one. Not the one the door wants. Your page says how to read the old one.' : 'Not that one either. Mirror, Silvia. The last note struck is the first to unlock.');
        quillAskSoon();
        countIn(pl.v, true);
        render();
      }
      const VERSE_DONE = [
        { who: 'Hermes', text: 'Two bolts! The first verse, clean. Listen: his foot is quicker now. He wants it again, livelier.' },
        { who: 'Aurelia', text: 'Four bolts. One verse left, the fastest. Do not think, Silvia. Just keep his time.' }
      ];
      function verseDone(pl) {
        tempo.resume = null;
        endVerse();
        const v = pl.v + 1;
        set(KEYS.verse, String(v));
        tempo.verseMisses = 0;
        paintBolts(2 * v, true);
        if (v >= 3) { completeStation(); return; }
        if (!cue('shimmer', { deg: 23 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        if (!reduced()) view.peekT = performance.now();
        pinFeedback('Verse ' + v + ' of 3, in time: two more bolts slid back. The lutenist’s foot quickens for the next.', 'ok');
        talk(VERSE_DONE[v - 1]);
        countIn(v);
        render();
      }
      // the lutenist's foot: it taps at the verse's tempo; after a verse or a miss it counts four taps before the crank is free
      function startTempo(v) { countIn(v); }   // every verse, the first too, begins on his taps
      function countIn(v, again) {
        const P = PER[Math.min(2, v)] * 1000, now = performance.now();
        tempo.beat0 = now + 900;
        tempo.beatN = -1;
        // without his tempo there is nothing to count: a breath, and the wheel is hers again
        tempo.countUntil = noTempo() ? now + 900 : tempo.beat0 + (again ? COUNT_AGAIN : COUNT_IN) * P - P * 0.5;
        crank.lockUntil = Math.max(crank.lockUntil, now + 600);
      }
      // every frame (or every tick without the 3D room): the foot, its tick, and the gauge of her speed against his
      function tempoTick(now) {
        if (act() !== 2 || oldPending || modal.style.display === 'none') { if (el.gauge) el.gauge.classList.remove('is-on'); return; }
        const P = per() * 1000;
        if (!tempo.beat0) startTempo(verse());
        const n = Math.floor((now - tempo.beat0) / P), ph = (now - tempo.beat0) / P - n;
        if (n !== tempo.beatN && n >= 0) {
          tempo.beatN = n;
          if (!(playing && playing.mode === 'old') && !mimePaused() && !noTempo()) cue('tick', { f: now < tempo.countUntil ? 980 : 640, v: now < tempo.countUntil ? 0.07 : 0.04 });
          view.footT = now;
          if (now < tempo.countUntil + P * 0.6) statusLine();
        }
        // (11-12) his beat on the crank itself: a ring of light fills over each tap and flashes on it; close the turn as it closes
        const u = crank.ui;
        if (u) {
          const beatOn = !isDone() && !noTempo() && !(playing && !playing.hand) && n >= 0;
          if (beatOn !== !!u.beatOn) { u.beatOn = beatOn; u.btn.classList.toggle('is-beat', beatOn); }
          if (beatOn) { u.btn.style.setProperty('--beat', ph.toFixed(3)); u.btn.classList.toggle('is-tap', ph < 0.14); }
        }
        paintStreak();
        if (!el.gauge) return;
        el.gauge.classList.toggle('is-on', !noTempo() && !(playing && !playing.hand));
        el.gauge.classList.toggle('is-tap', n >= 0 && ph < 0.18);
        const counting = now < tempo.countUntil;
        if (counting !== !!tempo.wasCounting) { tempo.wasCounting = counting; if (!counting) { render(); statusLine(); if (!playing) crankTeach(false); } }   // the wheel and its button are hers again
        el.gauge.classList.toggle('is-count', counting);
        // her speed now: the wheel's turns a second against his taps a second (1 = in time)
        // (a button press spins the wheel quickly and then it rests: its speed this instant said 'too fast' though she was in time)
        const vv = Math.min(2, verse()), lo = 1 / (1 + TOL_SLOW[vv]), hi = 1 / (1 - TOL_FAST[vv]);
        let r = 0;
        if (playing && playing.hand) {
          const pl = playing, el2 = (now - pl.lastCross) / 1000, frac = crank.pos + pl.base - pl.turn;
          const est = frac > 0.25 ? el2 / frac : pl.lastDur ? Math.max(pl.lastDur, el2) : Math.max(per(), el2);
          r = per() / Math.max(0.05, est);
        }
        const x = (v) => clamp((v - 0.4) / 1.2, 0, 1) * 100;
        const word = counting ? 'listen… ' + Math.max(1, Math.ceil((tempo.countUntil - now) / P)) : !(playing && playing.hand) ? (noTempo() ? 'his tempo' : 'turn now, on his tap') : r < lo ? 'too slow' : r > hi ? 'too fast' : (tempo.okT && now - tempo.okT < 1200 ? tempo.okWord : 'in time');
        if (el.gauge.__z !== vv + 1) {
          el.gauge.__z = vv + 1;
          const z = el.gauge.querySelector('.ot-zone'); if (z) { z.style.left = x(lo).toFixed(1) + '%'; z.style.width = (x(hi) - x(lo)).toFixed(1) + '%'; }
        }
        const nd = el.gauge.querySelector('.ot-needle');
        if (nd) nd.style.left = (playing && playing.hand ? x(r || 0.4) : 50).toFixed(1) + '%';
        if (word !== tempo.lastWord) {
          tempo.lastWord = word;
          const w = el.gauge.querySelector('.ot-word'); if (w) w.textContent = word;
          el.gauge.setAttribute('data-word', word.indexOf('in time') >= 0 ? 'intime' : word.indexOf('turn now') === 0 ? 'turnnow' : word.replace(/[^a-z]/g, ''));
        }
      }
      // (11-12) the streak: a candle over the scene for every turn of this verse in time, twelve in all
      let streakEl = null, streakN = -1;
      function paintStreak() {
        if (!streakEl) {
          const hud = el.stage && el.stage.querySelector('.chasm3d-hud');
          if (!hud) return;
          streakEl = document.createElement('div');
          streakEl.className = 'orch3d-streak'; streakEl.setAttribute('aria-hidden', 'true');
          streakEl.innerHTML = Array.from({ length: 12 }, (_, i) => '<i' + (i === 6 ? ' class="is-half"' : '') + '></i>').join('');
          hud.appendChild(streakEl);
        }
        const on = act() === 2 && !isDone() && !!(playing && playing.hand);
        const lit = on ? Math.max(0, Math.min(12, playing.turn)) : 0;
        streakEl.classList.toggle('is-on', on && playing.turn >= 0);
        if (lit === streakN) return;
        const grew = lit > streakN;
        streakN = lit;
        streakEl.querySelectorAll('i').forEach((c, i) => { c.classList.toggle('is-lit', i < lit); c.classList.toggle('is-new', grew && i === lit - 1); });
        view.streak = lit;
      }
      function toyStrike(m, dir, now) {
        const c = crank, r = MIRROR[m];
        const k = dir > 0 ? m : 5 - m;   // its place in the song she hears: backward, the last measure of the drum comes first
        if (!c.toy || c.toy.dir !== dir || k <= c.toy.m) c.toy = { dir, m: -1, letters: [] };
        const t = c.toy;
        t.letters[k] = NOTES[r]; t.m = k;
        c.toyT = now;
        ring(r, 0.3);
        pluck(r, 0.36, true);
        if (W) { const b = W.bellsArr[r]; if (b) b.t = now; const p = W.pinsW[m]; if (p) p.flash = 1; }
        view.musician = now;
        paintScore(dir > 0 ? 'In the mirror' : 'The old song', t.letters, dir > 0 ? ROMAN.map((n, i) => (t.letters[i] ? 'ok' : '')) : null);
        statusLine();
        crankSeen();
      }
      function toyRest() {
        const c = crank;
        c.toy = null;
        c.pos = c.want = 0;
        paintScore('In the mirror', MIRROR.map((r) => NOTES[r]), MIRROR.map(() => 'ok'));
        statusLine();
      }
      // the drum has turned from prev to cur: the pawl clicks over the ratchet, and every pin that reached the comb plucks it
      function crankAdvance(prev, cur, now) {
        const c = crank, fwd = cur > prev;
        if (Math.floor(cur * TEETH) !== Math.floor(prev * TEETH)) {
          const v = Math.min(1, Math.abs(c.vel) / MAX_TPS);
          if (!snd('pin_click', { volume: 0.09 + 0.1 * v, rate: 1.5 + 0.5 * v })) cue('tick', { f: 1500 + 500 * v, v: 0.03 });
        }
        if (!isDone()) {
          if (!fwd || act() !== 2) return;
          if (!playing && cur > 0.03 && now >= c.lockUntil && now >= tempo.countUntil) handBegin();
          const pl = playing;
          if (!pl || !pl.hand) return;
          const kk = cur + pl.base;   // the turn of the song she is on (a practice pass counts -6..-1, a second-half retry starts at 6)
          while (pl.next < 12 && kk >= pl.next + strikeAt(pl.song[((pl.next % 6) + 6) % 6])) { handStrike(pl.next); pl.next++; }
          while (playing === pl && pl.turn < 12 && kk >= pl.turn + 1 - 1e-6) { const k = pl.turn++; if (!judgeTurn(k, now)) return; }
          return;
        }
        for (let m = 0; m < 6; m++) {
          const th = m + strikeAt(MIRROR[m]);
          if (fwd ? prev < th && cur >= th : prev >= th && cur < th) toyStrike(m, fwd ? 1 : -1, now);
        }
      }
      function crankUpdate(dt, now) {
        const c = crank, rm = reduced();
        if (c.held && !crankFree()) crankLetGo(true);
        if (!c.held && Math.abs(c.want - c.pos) < 0.004) c.want = crankNotch();
        const prev = c.pos;
        let step = c.want - c.pos;
        if (Math.abs(step) > 0.0004) {
          // a press of "Turn one measure" (or a key) in a verse turns the drum at an even speed, so its measure ends the same
          // short moment after every press: the eased tail made that moment vary, and a press on his tap was judged early or late
          if (!c.held && playing && playing.hand) step = clamp(step, -2.4 * dt, 2.4 * dt);
          else if (c.held || !rm) step *= 1 - Math.exp(-dt * (c.held ? 30 : 11));   // the wheel has weight: it follows the hand a breath behind
          step = clamp(step, -MAX_TPS * dt, MAX_TPS * dt);
        }
        c.pos += step;
        c.vel += (step / Math.max(dt, 0.001) - c.vel) * Math.min(1, dt * 14);
        const sp = Math.abs(c.vel);
        c.amt += ((sp > 0.08 ? Math.min(1, sp / 0.7) : 0) - c.amt) * Math.min(1, dt * (sp > 0.08 ? 10 : 3.5));
        if (step) { c.travel += Math.abs(step); crankAdvance(prev, c.pos, now); }
        const rest = !c.held && Math.abs(c.want - c.pos) < 0.0005;
        if (playing && playing.hand) {
          // his foot does not wait: a wheel that stops (or crawls) between two taps lets the hammer miss
          const pl = playing, lim = (pl.turn === pl.base ? PER[pl.v] * 2.2 : PER[pl.v] * (1 + TOL_SLOW[pl.v])) * 1000;
          if (!noTempo() && now - pl.lastCross > lim + 150) {
            if (pl.turn < 0) {   // the drum ran down in the practice pass: no harm, he counts her in again
              endVerse();
              pinFeedback('The drum ran down in the practice pass. No harm done: his foot counts you in again.', '');
              countIn(pl.v, true);
              render();
            } else tempoMiss('slow');
          }
        } else if (!isDone()) {
          if (rest && c.pos !== 0 && Math.abs(c.pos - Math.round(c.pos)) < 0.001) c.pos = c.want = 0;   // the same face of the drum, counted afresh
        } else {
          if (c.pos >= 6) { c.pos -= 6; c.want -= 6; } else if (c.pos < 0) { c.pos += 6; c.want += 6; }
          if (rest && c.toy && now - c.toyT > 4000) toyRest();
        }
      }

      // ---- the win ----
      let justWon = false, justSet = false, rewardTimer = 0, rewardShown = false;
      function completeStation() {
        set(KEYS.done, 'true');
        set(KEYS.pins, JSON.stringify(MIRROR));
        pins = MIRROR.slice();
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        set(KEYS.verse, '3');
        pinFeedback('The third verse, in time: the sixth bolt slides back. The drum stops, and the three players lift their heads.', 'ok');
        try { if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('note2'); } catch (e) {}
        justWon = true; rewardShown = false;
        applyVictory();
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        say("Listen to them, Silvia. Pearwood and brass, and they play as if they had waited fifty years for someone to ask. The six bolts slid back and the door opened on a stair going up. Then the drum turned once more by itself, and a drawer opened in its end: Fragment IV, a winged horse in bronze, and a note in a slanted hand.");
        if (modal.style.display !== 'none') {
          justSet = true;
          sceneWin();
        } else {
          showMirror();
        }
        mood();
      }
      function grantGlyph() { try { if (window.EclipseGlyphCard) window.EclipseGlyphCard.grant('U', 's23'); } catch (e) {} }
      function applyVictory() {
        if (el.victoryText) el.victoryText.textContent = 'Silvia watched the three players mime the song they remembered and pinned it back into the empty drum, F A C A D E. Then she pinned its reflection, read from the opposite rim, and turned the crank in time with the lutenist’s foot, three verses, each faster. The six bolts slid back two by two, the clockwork orchestra played the song in the mirror, the door opened, and a drawer in the drum gave up the fourth piece of the mirror of Tower III.';
      }

      // ---- The reward (hub/js/reward-screen.js) ----
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Automaton Orchestra', className: 'orchestra-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 23 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      // the two drums, side by side: the old song and its reflection, with the rim the reading starts from
      function rewardDrums() {
        const drum = (song, x0, y0, gold, label, t0) => {
          let s = '<text x="' + (x0 + 42) + '" y="' + (y0 - 6) + '" text-anchor="middle" font-size="6.6" letter-spacing="0.6" font-family="Cinzel, serif" fill="' + (gold ? '#7a4a10' : '#7a6a54') + '">' + label + '</text>';
          s += '<rect x="' + x0 + '" y="' + y0 + '" width="84" height="54" rx="6" fill="' + (gold ? '#3a2410' : '#221812') + '" stroke="' + (gold ? '#d4a853' : '#6a5a44') + '" stroke-width="1"/>';
          for (let m = 1; m < 6; m++) s += '<line x1="' + (x0 + m * 14) + '" y1="' + (y0 + 3) + '" x2="' + (x0 + m * 14) + '" y2="' + (y0 + 51) + '" stroke="rgba(212,168,83,0.25)" stroke-width="0.6"/>';
          song.forEach((r, m) => {
            const cx = x0 + 7 + m * 14, cy = y0 + 47 - r * 8.2;
            s += '<g class="orch-rw-pin" style="--t:' + (t0 + m * 0.14).toFixed(2) + 's"><circle cx="' + cx + '" cy="' + cy + '" r="3.6" fill="' + (gold ? '#fde68a' : '#8a7a64') + '"/>'
              + '<text x="' + cx + '" y="' + (y0 + 64) + '" text-anchor="middle" font-size="8" font-weight="700" font-family="Cinzel, serif" fill="' + (gold ? '#7a4a10' : '#6a5a44') + '">' + NOTES[r] + '</text></g>';
          });
          return s;
        };
        return '<svg class="orch-rw-drums" viewBox="0 0 190 84" style="width:100%;max-width:360px;display:block;margin:12px auto 0" role="img" aria-label="The old song of the drum, ' + ORIGINAL.map((r) => NOTES[r]).join(' ') + ', and its reflection, read from the opposite rim, ' + MIRROR.map((r) => NOTES[r]).join(' ') + ', which opened the door">'
          + drum(ORIGINAL, 4, 12, false, 'THE OLD SONG', 1.2) + '<path d="M93 39 L99 39 M96 36 L99 39 L96 42" stroke="#d4a853" stroke-width="1.2" fill="none"/>' + drum(MIRROR, 102, 12, true, 'IN THE MIRROR', 2.3) + '</svg>';
      }
      function rewardMap() {
        const g = window.EclipseGlyphCard && window.EclipseGlyphCard.html ? window.EclipseGlyphCard.html('U') : '';
        return rewardDrums() + (g ? '<div class="orch-rw-glyphbox"><div class="rw-label">A new glyph</div>' + g + '</div>' : '');
      }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none') return;
        if (cine && cine.active) cine.skip();
        view.winT = 0;   // the film is over (or skipped): the door stands open and the note lies in the drum from here on
        rewardShown = true;
        mood();          // the orchestra has finished: the stage music comes back
        grantGlyph();
        const mc = missCount(), notes = pinHints.level() + mimeHints.level();
        reward.show({
          kicker: 'Station 23 · The Automaton Orchestra', title: 'The Orchestra Plays',
          sub: 'Silvia read the players’ hands, pinned their old song, turned its reflection in time with the lutenist’s foot, and the clockwork orchestra played the song in the mirror.',
          mapLabel: 'The drum, and its reflection', map: rewardMap(),
          stats: [[mc.pin, 'pin that sprang out', 'pins that sprang out'], [mc.song, 'song the door refused', 'songs the door refused'], [mc.tempo, 'verse out of time', 'verses out of time'], [notes, 'note from Hermes', 'notes from Hermes']],
          flawless: mc.pin + mc.song + mc.tempo === 0 && notes === 0 ? '✦ Every pin and every verse at the first try ✦' : '',
          relics: [
            { id: FRAG.id, img: FRAG.img, name: 'Fragment IV', desc: 'Four ninths of the mirror of Tower III', isNew: justWon },
            { id: KEY_RELIC.id, img: KEY_RELIC.img, name: 'The Lutenist’s Key', desc: 'The winding key of the clockwork players', isNew: justWon }
          ],
          blocks: [
            { label: 'In the drawer of the drum', lines: ['A piece of mirror with a winged horse in it, in bronze, rearing.', 'Nothing in this tower looks like it.'] },
            { label: 'Beside it, in a slanted hand', lines: ['“' + NOTE_TEXT + '”', 'Sealed with a circle of ash, cut by a line.'] }
          ].concat(quillOn() ? [{ label: 'The satchel lent', lines: ['The gilded feather, for one note the lutenist’s quill. It is back in the satchel.'] }] : []),
          next: 'Next · Hermes on the Field Wire', stay: 'Stay in the music room'
        });
      }
      function openRelic(id, then) {
        if (typeof window.openItemAcquiredModal !== 'function') { if (then) then(); return; }
        window.openItemAcquiredModal(RELIC_FALLBACK[id] ? { ...RELIC_FALLBACK[id], id } : { id }, then);
      }
      function leaveForWire() {
        justSet = false;
        closeModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
          else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ Fragment IV is in the mirror of Tower III ✦ Hermes is waiting for you on the Field Wire.');
        };
        if (justWon) { justWon = false; setTimeout(() => openRelic(FRAG.id, () => setTimeout(() => openRelic(KEY_RELIC.id, go), 220)), 260); }
        else go();
      }
      // the relic cards ask hub-core for the definition; until it has one, the card shows the words above
      function patchRelicCard(e) {
        const relic = e.target.closest && e.target.closest('.orchestra-reward [data-relic]');
        if (!relic) return;
        const id = relic.getAttribute('data-relic');
        if (!RELIC_FALLBACK[id] || typeof window.openItemAcquiredModal !== 'function') return;
        e.stopPropagation(); e.preventDefault();
        relic.classList.remove('is-new'); justWon = false;
        openRelic(id);
      }
      modal.addEventListener('click', patchRelicCard, true);

      // while her pins are still the old song, the chart glows: the next thing to do is to move them
      function syncInvite() {
        const wrap = el.drum && el.drum.closest('.orchestra-drum-wrap');
        if (wrap) wrap.classList.toggle('is-invite', act() === 2 && !isDone() && !playing && pins.join() === ORIGINAL.join());
      }
      function render() {
        const done = isDone(), h = heard(), a = act(), hand = !!(playing && playing.hand);
        pinHints.refresh(); mimeHints.refresh();
        if (el.listenStep) el.listenStep.classList.toggle('is-done', a >= 2);
        if (el.pinStep) el.pinStep.classList.toggle('is-locked', a < 2);
        if (el.stage) el.stage.classList.toggle('is-act1', a === 1 && !done);   // (the radio and the notices sit elsewhere on a phone in Act I)
        if (el.play) { el.play.disabled = done || a < 2 || (!!playing && !hand); el.play.textContent = noTempo() ? '⏭ Turn one measure' : '⏭ Turn one measure, on his tap'; }
        if (el.reset) el.reset.disabled = !!playing || done || a < 2 || pins.join() === ORIGINAL.join();
        if (el.again) el.again.disabled = !!playing || done || a < 2;
        if (el.mine) el.mine.disabled = !!playing || done || a < 2;
        syncInvite();
        if (el.tempo) { el.tempo.disabled = done || a < 2 || !!playing; el.tempo.setAttribute('aria-pressed', noTempo() ? 'true' : 'false'); el.tempo.textContent = noTempo() ? '⏱ No tempo: on · any speed, one measure at a time' : '⏱ No tempo: off'; }
        if (el.verses) {
          const v = verse();
          el.verses.innerHTML = [0, 1, 2].map((k) => '<span class="ov-verse' + (k < v ? ' is-done' : k === v && !done ? ' is-now' : '') + '"><b>Verse ' + (k + 1) + '</b><small>' + (noTempo() ? 'no tempo' : ['slow', 'quicker', 'quickest'][k]) + '</small><i></i><i></i></span>').join('');
          el.verses.style.display = a === 2 || done ? '' : 'none';
        }
        if (el.sound) el.sound.textContent = soundOn() ? '🔊 His foot ticks on every tap; each bell rings as its measure comes round.' : '🔇 The sound is off: watch his foot and the gauge under the bolts; each bell glows as it rings.';
        paintOldSong(); watchLine();
        if (el.hint) {
          const hint = done ? '' : h && quillRing && quillOn() ? '✦ The lutenist’s quill rang E for measure I: the gold ring on the drum.' : '';
          el.hint.style.display = hint ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        if (el.pinFeedback) el.pinFeedback.style.display = done ? 'none' : '';
        paintGrid();
        statusLine();
        syncWorld();
        mood();
      }
      // the game is played by ear: while it is unsolved the background (music and room) stays silent, so only the
      // orchestra is heard (Operator, 10-12: the stage music covered the song and the room could not be played).
      // Once won, the stage music comes back after the last song.
      // (11-12: the game's music and the background take turns. While the drum plays, or her hand turns it, the background is
      // silent; while the room waits for her, the stage music comes back very soft under it, so the room is never dead.)
      function mood() {
        const amb = window.EclipseAmbience;
        if (amb && amb.intensity) amb.intensity(isDone() ? 0.6 : heard() ? 0.3 + 0.05 * boltsNow() : 0.25);
        if (!amb || !amb.hush || modal.style.display === 'none') return;
        const songOn = !!playing || !!(view.winT && performance.now() - view.winT < 16000);
        amb.hush(songOn ? true : isDone() ? false : 'soft');
      }

      if (el.again) el.again.addEventListener('click', () => turnDrum('old'));
      if (el.mine) el.mine.addEventListener('click', () => turnDrum('pins'));
      // the second way to turn: one press, one measure (in time with his foot, or at any speed with no tempo)
      // (a second press within half a tap of the first is a slip of the finger, not a turn: it is let go)
      let lastPress = 0;
      function pressTurn() {
        if (!crankFree()) return false;
        const now = performance.now();
        if (playing && playing.hand && !noTempo() && now - lastPress < per() * 500) return false;
        lastPress = now;
        crankKey(1); crankSeen();
        return true;
      }
      if (el.play) el.play.addEventListener('click', pressTurn);
      // (11-12) the space bar turns one measure on his tap, wherever she is in the room (not while a hole of the chart has the key)
      document.addEventListener('keydown', (e) => {
        if (e.key !== ' ' || e.repeat || modal.style.display === 'none' || act() !== 2 || isDone()) return;
        const t = e.target;
        if (t && (t.closest && (t.closest('#orchestra-drum') || t.closest('button') || t.closest('input, textarea, [contenteditable]')))) return;
        if (!modal.contains(t) && t !== document.body) return;
        e.preventDefault();
        pressTurn();
      });
      if (el.reset) el.reset.addEventListener('click', resetPins);
      if (el.tempo) el.tempo.addEventListener('click', () => {
        if (playing || act() !== 2 || isDone()) return;
        set(KEYS.notempo, noTempo() ? 'false' : 'true');
        el.tempo.classList.remove('is-offer');
        tempo.verseMisses = 0;
        if (noTempo()) { tempo.countUntil = 0; crank.lockUntil = 0; talk({ who: 'Hermes', text: 'No tempo, then. Step the drum one measure at a time, as slowly as you like. The door will not mind.' }); }
        else countIn(verse());
        pinFeedback(noTempo() ? 'No tempo: turn the crank at any speed, or press “Turn one measure”, one measure at a time.' : 'His tempo again: one turn for each tap of his foot.', '');
        render();
      });

      // =====================================================================
      // The music room in 3D. x across the stage (left to right as she looks), y up, z toward her.
      // =====================================================================
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const CY = 0.74, CZ = 0.6, R = 0.52, DL = 2.64, BAND = 0.4;     // the drum: axle height, its z, radius, length, one measure
      const PHI0 = -0.02, DPHI = 0.22;                                   // the rows: the angle of bell C, and the step to the next bell
      const STAGE_Y = 1.45, STAGE_Z = -0.62;                            // the top of the stage boards and their front edge
      const DOOR_X = 0.45, DOOR_Y = STAGE_Y + 0.3, DOOR_W = 1.3, DOOR_H = 2.4, BACK_Z = -5.4;
      const bandX = (m) => -1.0 + m * BAND;
      const rowPhi = (r) => PHI0 + r * DPHI;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);   // the figures of the kit face -z
      const shortTurn = (from, to) => { let d = to - from; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const view = { snapNext: true, phase: '', winT: 0, endTimers: [], hover: [-1, -1], panelHover: [-1, -1], wind: 0, jamT: 0, musician: 0, songT: 0, pinsIn: false, quillT: 0, gesture: null, footT: 0, missT: 0, saidVerse: false };

      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.canvas) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.1; }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene();
        scene.background = new T.Color(0x07050a);
        scene.fog = new T.Fog(0x07050a, 13, 28);
        const camera = new T.PerspectiveCamera(42, 16 / 10, 0.05, 80);
        const paint = SC.paint();
        if (SC.env) SC.env(renderer, scene, { mode: 'stage' });
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const flameMap = SC.tex.flame ? SC.tex.flame() : glowTex;
        const glow = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const flame = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: flameMap, color: color || 0xffb070, transparent: true, opacity: op == null ? 0.85 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };
        const rep = (t, rx, ry) => {
          const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry);
          if (t.userData && t.userData.__pbr) c.userData = { __pbr: t.userData.__pbr };
          return c;
        };
        const shell = new T.Group(); scene.add(shell);        // nothing in here ever moves: baked into a few draws at the end
        const dress = new T.Group(); scene.add(dress);

        // ---- light: a cool breath from the round window, a chandelier over the drum, footlights, two sconces ----
        const hemi = new T.HemisphereLight(0x5a5070, 0x140a06, 0.34); scene.add(hemi);
        const moon = new T.DirectionalLight(0x8a9ad0, 0.3);
        moon.position.set(DOOR_X - 1, 9, -9); moon.target.position.set(0, 0, 1);
        if (!lowPower) {
          moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
          Object.assign(moon.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
          moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
        }
        scene.add(moon); scene.add(moon.target);
        const chand = new T.SpotLight(0xffd29a, 1.8, 12, 0.62, 0.75, 1.4);
        chand.position.set(0.1, 4.6, CZ + 0.9); chand.target.position.set(0, CY, CZ - 0.2);
        chand.castShadow = true; chand.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048); chand.shadow.bias = -0.0004; chand.shadow.radius = 3;
        scene.add(chand); scene.add(chand.target);
        const foot = new T.PointLight(0xffb060, 1.1, 6.5, 1.6); foot.position.set(0, STAGE_Y + 0.35, STAGE_Z + 0.1); scene.add(foot);
        const sconceL = new T.PointLight(0xffa860, 0.9, 7, 1.7); sconceL.position.set(-5.4, 2.8, -1.2); scene.add(sconceL);
        const sconceR = new T.PointLight(0xffa860, 0.9, 7, 1.7); sconceR.position.set(5.4, 2.8, -1.2); scene.add(sconceR);

        // ---- the hall: flagstones, walls of the tower's cut stone with pilasters and a cornice, a coffered ceiling ----
        const flags0 = SC.tex.masonry(31, 6, 3);
        const floor = new T.Mesh(new T.PlaneGeometry(12.4, 13), paint({ map: rep(flags0.map, 4, 4), bumpMap: rep(flags0.bump, 4, 4), bumpScale: 0.45, color: 0x625246, roughness: 0.68 }));
        floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.6); floor.receiveShadow = true; shell.add(floor);
        const ashlTex = SC.tex.ashlar(23, 6, 4, [132, 114, 118]);
        const wallMat = (rx, ry, c) => paint({ map: rep(ashlTex, rx, ry), color: c || 0x746266, roughness: 0.84, envMapIntensity: 0.55 });
        // the back wall, with the doorway cut through it (the little room behind shows when the door swings in)
        const backShape = new T.Shape([new T.Vector2(-6.2, 0), new T.Vector2(6.2, 0), new T.Vector2(6.2, 8.2), new T.Vector2(-6.2, 8.2)]);
        const dl = DOOR_X - DOOR_W / 2, dr = DOOR_X + DOOR_W / 2;
        backShape.holes.push(new T.Path([new T.Vector2(dl, DOOR_Y), new T.Vector2(dl, DOOR_Y + DOOR_H), new T.Vector2(dr, DOOR_Y + DOOR_H), new T.Vector2(dr, DOOR_Y)]));
        const back = new T.Mesh(new T.ShapeGeometry(backShape), paint({ map: rep(ashlTex, 0.32, 0.32), color: 0x746266, roughness: 0.84, envMapIntensity: 0.55 }));
        back.position.set(0, 0, BACK_Z); back.receiveShadow = true; shell.add(back);
        [-1, 1].forEach((sd) => {
          const w = new T.Mesh(new T.PlaneGeometry(13, 8.2), wallMat(4.4, 2.6, 0x6c5c60));
          w.rotation.y = -sd * Math.PI / 2; w.position.set(sd * 6.2, 4.1, 0.6); w.receiveShadow = true; shell.add(w);
        });
        const stoneTrim = paint({ map: rep(SC.tex.marble(0xb09f94, 0x62524c, 23), 1, 1), color: 0x9c8b80, roughness: 0.58, envMapIntensity: 0.65 }, 0xffc890, 0.12);
        const darkTrim = paint({ map: rep(SC.tex.marble(0x52464e, 0x2c222a, 23), 1, 1), color: 0x483c44, roughness: 0.62 });
        [-1, 1].forEach((sd) => {
          [-3.6, -0.2, 3.2].forEach((z) => {
            solid(new T.BoxGeometry(0.34, 6.6, 0.55), stoneTrim, sd * 6.0, 3.3, z, shell);
            solid(new T.BoxGeometry(0.5, 0.26, 0.75), darkTrim, sd * 5.95, 6.7, z, shell);
            solid(new T.BoxGeometry(0.5, 0.3, 0.75), darkTrim, sd * 5.95, 0.15, z, shell);
          });
          solid(new T.BoxGeometry(0.4, 0.34, 13), stoneTrim, sd * 6.0, 7.0, 0.6, shell);
        });
        solid(new T.BoxGeometry(12.4, 0.34, 0.4), stoneTrim, 0, 7.0, BACK_Z + 0.2, shell);
        const coffer = P.canvasTex(256, 256, (g, w) => {
          g.fillStyle = '#20140e'; g.fillRect(0, 0, w, w);
          g.fillStyle = '#100a08'; g.fillRect(w * 0.12, w * 0.12, w * 0.76, w * 0.76);
          g.strokeStyle = 'rgba(200,150,80,0.35)'; g.lineWidth = 4; g.strokeRect(w * 0.18, w * 0.18, w * 0.64, w * 0.64);
          g.fillStyle = 'rgba(210,160,90,0.5)'; g.beginPath(); g.arc(w / 2, w / 2, w * 0.08, 0, Math.PI * 2); g.fill();
        }, [6, 6]);
        const ceil = new T.Mesh(new T.PlaneGeometry(12.4, 13), paint({ map: coffer, color: 0x9a8070 }));
        ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 7.2, 0.6); shell.add(ceil);

        // ---- the round window over the door: a cool disc, its mullions, and the light that falls from it ----
        const ocY = 4.9, ocR = 0.62;
        const ocGlass = new T.Mesh(new T.CircleGeometry(ocR, 40), new T.MeshBasicMaterial({ color: 0x4a5a90, toneMapped: false }));
        ocGlass.position.set(DOOR_X, ocY, BACK_Z + 0.01); shell.add(ocGlass);
        const ocRing = solid(new T.TorusGeometry(ocR + 0.05, 0.09, 10, 40), stoneTrim, DOOR_X, ocY, BACK_Z + 0.04, shell); ocRing.castShadow = false;
        for (let k = 0; k < 4; k++) { const mu = solid(new T.BoxGeometry(ocR * 2, 0.04, 0.05), darkTrim, DOOR_X, ocY, BACK_Z + 0.04, shell); mu.rotation.z = k * Math.PI / 4; mu.castShadow = false; }
        const ocHalo = glow(0x8098e0, 0.25); ocHalo.scale.set(2.4, 2.4, 1); ocHalo.position.set(DOOR_X, ocY, BACK_Z + 0.08); scene.add(ocHalo);
        let shafts = null;
        try { shafts = SC.beams(scene, { count: lowPower ? 2 : 3, x0: DOOR_X - 1.1, dx: 0.9, y: 3.4, z: -3.2, tilt: -0.22, opacity: 0.07, seed: 23 }); } catch (e) { shafts = null; }

        // ---- the stage: cedar boards, a panelled front with an open bay where the bells hang, footlights ----
        const cedar = SC.tex.wood(0x7a4a2c, 23);
        const boards = paint({ map: rep(cedar, 2, 6), color: 0xb08060 });
        const panelWood = paint({ map: rep(SC.tex.wood(0x4a2a18, 7), 1, 2), color: 0x8a6048 });
        const darkWood = paint({ map: rep(SC.tex.wood(0x2a160c, 9), 1, 2), color: 0x6a4a3a });
        const stageD = STAGE_Z - BACK_Z;
        const top = solid(new T.BoxGeometry(8.6, 0.1, stageD), boards, 0, STAGE_Y - 0.05, (STAGE_Z + BACK_Z) / 2, shell);
        top.material.map.rotation = 0;
        [-1, 1].forEach((sd) => {
          solid(new T.BoxGeometry(1.9, STAGE_Y - 0.12, 0.12), panelWood, sd * 3.35, (STAGE_Y - 0.12) / 2, STAGE_Z, shell);
          // three sunk panels each side, with a moulding
          for (let k = 0; k < 2; k++) {
            const pn = solid(new T.BoxGeometry(0.72, 0.8, 0.03), darkWood, sd * (2.85 + k * 0.95), 0.68, STAGE_Z + 0.07, shell); pn.castShadow = false;
          }
          solid(new T.BoxGeometry(0.2, STAGE_Y, 0.22), darkWood, sd * 2.32, STAGE_Y / 2, STAGE_Z, shell);
        });
        // the open bay: dark under the boards, the soundboard across its top
        const bayBack = new T.Mesh(new T.PlaneGeometry(4.6, STAGE_Y), new T.MeshLambertMaterial({ color: 0x0c0806 }));
        bayBack.position.set(0, STAGE_Y / 2, STAGE_Z - 1.35); shell.add(bayBack);
        [-1, 1].forEach((sd) => { const cheek = new T.Mesh(new T.PlaneGeometry(1.35, STAGE_Y), new T.MeshLambertMaterial({ color: 0x140c08 })); cheek.rotation.y = -sd * Math.PI / 2; cheek.position.set(sd * 2.3, STAGE_Y / 2, STAGE_Z - 0.67); shell.add(cheek); });
        const sb = solid(new T.BoxGeometry(4.64, 0.2, 0.16), panelWood, 0, STAGE_Y - 0.2, STAGE_Z, shell);
        sb.castShadow = true;
        [-1, 1].forEach((sd) => { const scr = solid(new T.TorusGeometry(0.11, 0.035, 8, 18, Math.PI * 1.5), darkWood, sd * 2.1, STAGE_Y - 0.36, STAGE_Z + 0.04, shell); scr.rotation.z = sd > 0 ? 0 : Math.PI / 2; });
        const lip = solid(new T.BoxGeometry(8.7, 0.08, 0.2), darkWood, 0, STAGE_Y, STAGE_Z + 0.02, shell); lip.castShadow = false;
        // footlights: turned brass cups with a small flame each
        const brassKit = SC.tex.metal('brass', 23), bronzeKit = SC.tex.metal('bronze', 23), ironKit = SC.tex.metal('iron', 23);
        const brass = paint({ map: brassKit.map, color: 0xc29242, metalness: 0.86, roughness: 0.28, emissive: 0x120802, envMapIntensity: 0.95 }, 0xffd890, 0.16);
        // the drum's fittings in real metal, so the chandelier gives them a rich brushed metallic gleam
        const brassStd = new T.MeshStandardMaterial({ map: brassKit.map, normalMap: brassKit.normal, roughnessMap: brassKit.rough, color: 0xc29248, metalness: 0.86, roughness: 0.3, emissive: 0x140a02, envMapIntensity: 0.95 });
        const footFlames = [];
        const footCupGeo = new T.LatheGeometry([[0.001, 0], [0.042, 0], [0.046, 0.015], [0.036, 0.03], [0.062, 0.07], [0.068, 0.08], [0.001, 0.075]].map((q) => new T.Vector2(q[0], q[1])), 16);
        [-3.9, -3.1, -2.6, 2.6, 3.1, 3.9].forEach((x) => {
          solid(footCupGeo, brass, x, STAGE_Y + 0.004, STAGE_Z - 0.12, shell).castShadow = false;
          const f = flame(0xffb070, 0.9); f.scale.set(0.09, 0.16, 1); f.position.set(x, STAGE_Y + 0.15, STAGE_Z - 0.12); f.userData.ph = x * 3.1; scene.add(f); footFlames.push(f);
        });

        // ---- the proscenium: two pilasters, an entablature with the Order's half-lit disc, velvet curtains drawn aside ----
        const pilH = 5.5;
        [-1, 1].forEach((sd) => {
          const x = sd * 4.55;
          solid(new T.BoxGeometry(0.8, 0.5, 0.75), stoneTrim, x, 0.25, STAGE_Z + 0.05, shell);
          let col = null;
          try { col = SC.props.column(paint, stoneTrim, { height: pilH - 0.9, seed: 23 + sd }); } catch (e) { col = null; }
          if (col) { col.position.set(x, 0.5, STAGE_Z + 0.05); col.scale.set(0.95, 1, 0.95); SC.shadowy(col); shell.add(col); }
          else solid(new T.CylinderGeometry(0.32, 0.36, pilH - 0.9, 20), stoneTrim, x, 0.5 + (pilH - 0.9) / 2, STAGE_Z + 0.05, shell);
          solid(new T.BoxGeometry(0.9, 0.36, 0.85), stoneTrim, x, pilH - 0.2, STAGE_Z + 0.05, shell);
        });
        solid(new T.BoxGeometry(10.0, 0.9, 0.8), stoneTrim, 0, pilH + 0.42, STAGE_Z + 0.05, shell);
        solid(new T.BoxGeometry(10.3, 0.16, 0.95), darkTrim, 0, pilH + 0.95, STAGE_Z + 0.05, shell);
        const medal = new T.Group(); medal.position.set(0, pilH + 0.42, STAGE_Z + 0.47); shell.add(medal);
        solid(new T.CylinderGeometry(0.42, 0.42, 0.06, 40), brass, 0, 0, 0, medal).rotation.x = Math.PI / 2;
        const half = solid(new T.CylinderGeometry(0.34, 0.34, 0.07, 40, 1, false, 0, Math.PI), paint({ color: 0x1a1214 }), 0, 0, 0.01, medal);
        half.rotation.x = Math.PI / 2; half.rotation.y = Math.PI / 2;
        // the curtains: deep crimson Venetian velvet in heavy folds, gathered at the sides, a scalloped valance
        const velvet = rep(SC.tex.velvet(0x741422, 23), 2, 3);
        const velvetMat = paint({ map: velvet, color: 0xc03248, side: T.DoubleSide, roughness: 0.9 }, 0xff9070, 0.18);
        [-1, 1].forEach((sd) => {
          const geo = new T.PlaneGeometry(1.25, pilH - 0.1, 36, 18), p = geo.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const x = p.getX(i), y = p.getY(i), v = (y + (pilH - 0.1) / 2) / (pilH - 0.1), u = (x + 0.625) / 1.25;
            // gathered toward the pilaster at a third of the height, by a gold tie
            const pull = Math.exp(-Math.pow((v - 0.34) / 0.13, 2)) * 0.6;
            const inner = sd < 0 ? u : 1 - u;           // 1 at the edge toward the middle of the stage
            p.setX(i, x + (sd < 0 ? -1 : 1) * inner * 1.25 * pull * 0.75);
            p.setZ(i, Math.sin(u * 7 * Math.PI * 2) * 0.06 * (1 - pull) + Math.sin(u * 37) * 0.015);
          }
          geo.computeVertexNormals();
          const c = new T.Mesh(geo, velvetMat); c.castShadow = true; c.receiveShadow = true;
          c.position.set(sd * 3.6, STAGE_Y + (pilH - 0.1) / 2 - 0.05, STAGE_Z - 0.18); shell.add(c);
          const tie = solid(new T.TorusGeometry(0.16, 0.035, 8, 20), brass, sd * 3.95, STAGE_Y + (pilH - 0.1) * 0.34, STAGE_Z - 0.1, shell); tie.rotation.y = Math.PI / 2;
        });
        const valGeo = new T.PlaneGeometry(8.8, 0.75, 80, 6), vp = valGeo.attributes.position;
        for (let i = 0; i < vp.count; i++) {
          const x = vp.getX(i), y = vp.getY(i), u = (x + 4.4) / 8.8;
          const scal = y < -0.2 ? -0.12 * (1 - Math.abs(Math.sin(u * 11 * Math.PI))) : 0;
          vp.setY(i, y + scal); vp.setZ(i, Math.sin(u * 44 * Math.PI) * 0.035);
        }
        valGeo.computeVertexNormals();
        const valance = new T.Mesh(valGeo, velvetMat); valance.position.set(0, pilH - 0.32, STAGE_Z - 0.12); valance.castShadow = true; shell.add(valance);

        // ---- the door of the Orchestra at the back of the stage: two steps, a stone frame, oak with studs, six brass bolts ----
        const steps = [0, 1].map((k) => solid(new T.BoxGeometry(DOOR_W + 1.1 - k * 0.4, 0.15, 0.5 - k * 0.2), stoneTrim, DOOR_X, STAGE_Y + 0.075 + k * 0.15, BACK_Z + 0.3 - k * 0.1, shell));
        steps.forEach((s) => { s.castShadow = false; });
        [-1, 1].forEach((sd) => solid(new T.BoxGeometry(0.28, DOOR_H + 0.3, 0.3), stoneTrim, DOOR_X + sd * (DOOR_W / 2 + 0.14), DOOR_Y + (DOOR_H + 0.3) / 2, BACK_Z + 0.12, shell));
        solid(new T.BoxGeometry(DOOR_W + 0.85, 0.34, 0.36), stoneTrim, DOOR_X, DOOR_Y + DOOR_H + 0.3, BACK_Z + 0.14, shell);
        // behind it, a stair going up into the dark (the way on to the rooms above), lit from above
        const inner = new T.Mesh(new T.BoxGeometry(DOOR_W + 0.2, DOOR_H + 0.1, 1.6), paint({ color: 0x3a2418, side: T.BackSide }));
        inner.position.set(DOOR_X, DOOR_Y + DOOR_H / 2, BACK_Z - 0.8); scene.add(inner);
        const roomLight = new T.PointLight(0xffc888, 0, 4, 1.6); roomLight.position.set(DOOR_X, DOOR_Y + 2.1, BACK_Z - 1.2); scene.add(roomLight);
        const stand = new T.Group(); stand.position.set(DOOR_X, DOOR_Y, BACK_Z); scene.add(stand);
        for (let k = 0; k < 7; k++) solid(new T.BoxGeometry(DOOR_W + 0.15, 0.17 * (k + 1), 0.24), stoneTrim, 0, 0.085 * (k + 1), -0.2 - k * 0.22, stand).castShadow = false;
        let shard = null;
        const D = window.STAGE_MIRROR;
        const horseTex = P.canvasTex(256, 256, (c, w) => {
          const gr = c.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#f2f5f6'); gr.addColorStop(0.45, '#c3ced6'); gr.addColorStop(1, '#8d9ba6');
          c.fillStyle = gr; c.fillRect(0, 0, w, w);
          drawHorse(c, w, '#8a5420', 6);
        });
        if (D && D.shards && D.shards[3]) {
          const pts = D.shards[3].points, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, sc = 0.46 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
          const shape = new T.Shape(pts.map((p) => new T.Vector2((p[0] - cx) * sc, -(p[1] - cy) * sc)));
          const geo = new T.ShapeGeometry(shape);
          const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
          for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / 0.46 + 0.5; uv[i * 2 + 1] = pos.getY(i) / 0.46 + 0.5; }
          geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
          shard = new T.Mesh(geo, new T.MeshStandardMaterial({ map: horseTex, roughness: 0.12, metalness: 0.35, emissive: 0xffffff, emissiveMap: horseTex, emissiveIntensity: 0.3, side: T.DoubleSide }));
          shard.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(shape.getPoints().map((v) => new T.Vector3(v.x, v.y, 0.002))), new T.LineBasicMaterial({ color: 0xf7dc8c, toneMapped: false })));
        } else {
          shard = new T.Mesh(new T.CircleGeometry(0.23, 6), new T.MeshStandardMaterial({ map: horseTex, emissive: 0xffffff, emissiveMap: horseTex, emissiveIntensity: 0.4, side: T.DoubleSide }));
        }
        shard.scale.setScalar(0.52); shard.rotation.y = -0.75; scene.add(shard);   // placed each frame at the drawer in the drum's left end
        const shardGlow = glow(0xffd890, 0); shardGlow.scale.set(0.8, 0.8, 1); scene.add(shardGlow);
        // the door itself, hinged on its left
        const oak = paint({ map: rep(SC.tex.wood(0x4a2c1a, 31), 1, 1), color: 0x9a7058 });
        const hinge = new T.Group(); hinge.position.set(DOOR_X - DOOR_W / 2, DOOR_Y, BACK_Z + 0.06); scene.add(hinge);
        const leaf = solid(new T.BoxGeometry(DOOR_W, DOOR_H, 0.09), oak, DOOR_W / 2, DOOR_H / 2, 0, hinge);
        const iron = paint({ map: ironKit.map, color: 0x2e2a2c, metalness: 0.78, roughness: 0.42, envMapIntensity: 0.8 });
        const studs = new T.InstancedMesh(new T.SphereGeometry(0.025, 8, 6), iron, 24);
        const mtx = new T.Matrix4();
        let si = 0;
        for (let a = 0; a < 4; a++) for (let b = 0; b < 6; b++) { mtx.makeTranslation(0.2 + a * 0.3, 0.25 + b * 0.38, 0.05); studs.setMatrixAt(si++, mtx); }
        hinge.add(studs);
        [0.35, DOOR_H - 0.35].forEach((y) => solid(new T.BoxGeometry(DOOR_W * 0.8, 0.07, 0.03), iron, DOOR_W * 0.42, y, 0.06, hinge));
        // the six bolts across the door, the first at the top; each slides left out of its staple in the right jamb
        // the six bolts on the face of the door, the first at the top; each slides left out of the right jamb
        const bolts = [];
        for (let k = 0; k < 6; k++) {
          const y = DOOR_H - 0.42 - k * 0.32;
          const g = new T.Group(); g.position.set(DOOR_W - 0.17, y, 0.085); hinge.add(g);
          const bar = solid(new T.CylinderGeometry(0.026, 0.026, 0.56, 10), brass, 0, 0, 0, g); bar.rotation.z = Math.PI / 2;
          solid(new T.SphereGeometry(0.045, 10, 8), brass, -0.28, 0, 0, g);
          const halo = glow(0xffe09a); halo.scale.set(0.7, 0.28, 1); g.add(halo);
          [-0.12, 0.1].forEach((x) => solid(new T.BoxGeometry(0.05, 0.08, 0.05), iron, DOOR_W - 0.47 + x, y, 0.07, hinge).castShadow = false);
          bolts.push({ g, halo, x0: g.position.x, k: 0, t: -9 });
        }

        // ---- the bells under the soundboard: C to A, the biggest on the left, each with its hammer and its letter ----
        const bellMat = (letter) => {
          const tx = P.canvasTex(256, 128, (c, w, h) => {
            const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a3014'); gr.addColorStop(0.5, '#7a5626'); gr.addColorStop(1, '#3a2410');
            c.fillStyle = gr; c.fillRect(0, 0, w, h);
            c.strokeStyle = 'rgba(40,24,8,0.6)'; c.lineWidth = 3;
            [0.18, 0.24, 0.86].forEach((v) => { c.beginPath(); c.moveTo(0, h * v); c.lineTo(w, h * v); c.stroke(); });
            c.fillStyle = '#f3d48a'; c.font = '700 52px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText(letter, w / 2, h * 0.58);
          });
          return paint({ map: tx, color: 0xffffff }, 0xffd890, 0.22);
        };
        const bellX = (b) => -1.75 + b * 0.7, BELL_Z = STAGE_Z - 0.42, BELL_TOP = STAGE_Y - 0.3;
        const bellsArr = NOTES.map((n, b) => {
          const s = 1.45 - b * 0.1, pivot = new T.Group();
          pivot.position.set(bellX(b), BELL_TOP, BELL_Z); scene.add(pivot);
          solid(new T.CylinderGeometry(0.012, 0.012, 0.08, 6), iron, 0, -0.02, 0, pivot).castShadow = false;
          const shape = [[0, 0], [0.06, 0], [0.1, -0.05], [0.12, -0.17], [0.15, -0.27], [0.18, -0.31], [0.17, -0.32], [0, -0.3]].map(([x, y]) => new T.Vector2(x * s, y * s));
          const body = solid(new T.LatheGeometry(shape, 28), bellMat(n), 0, -0.05, 0, pivot);
          body.rotation.y = Math.PI;   // the letter (drawn at the middle of the texture) faces the hall
          const tongue = solid(new T.SphereGeometry(0.03 * s, 8, 6), iron, 0, -0.05 - 0.3 * s, 0, pivot); tongue.castShadow = false;
          const halo = glow(0xffd890); halo.scale.set(0.7 * s, 0.7 * s, 1); halo.position.set(0, -0.2 * s, 0.05); pivot.add(halo);
          const ham = new T.Group(); ham.position.set(0.24 * s, -0.08, 0.02); pivot.add(ham);
          solid(new T.CylinderGeometry(0.008, 0.008, 0.22, 5), darkWood, 0, -0.11, 0, ham).castShadow = false;
          solid(new T.SphereGeometry(0.03, 8, 6), darkWood, 0, -0.22, 0, ham).castShadow = false;
          return { pivot, body, halo, ham, t: -9, s, x: bellX(b), y: BELL_TOP - 0.2 * s };
        });
        // the soundboard's carved beam the bells hang from
        solid(new T.BoxGeometry(4.3, 0.08, 0.1), darkWood, 0, BELL_TOP + 0.03, BELL_Z, shell);
        // the tracker cords, from each bell down to the frame behind the drum
        const cordMat = new T.LineBasicMaterial({ color: 0x6a5038, transparent: true, opacity: 0.8 });
        const cordPts = [];
        bellsArr.forEach((b, i) => { cordPts.push(new T.Vector3(b.x + 0.2, BELL_TOP - 0.1, BELL_Z + 0.02), new T.Vector3(-1.1 + i * 0.44, CY + R + 0.12, CZ - R - 0.08)); });
        dress.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(cordPts), cordMat));

        // ---- the drum: bronze, six measures between brass rings, the rows of holes, the old pins, their rust rings ----
        const drumRoot = new T.Group(); drumRoot.position.set(0, CY, CZ); scene.add(drumRoot);
        const spin = new T.Group(); drumRoot.add(spin);
        const bronzeTex = P.canvasTex(512, 256, (c, w, h) => {
          c.fillStyle = '#8a6432'; c.fillRect(0, 0, w, h);
          const r2 = SC.noise && SC.noise.rng ? SC.noise.rng(23) : Math.random;
          for (let i = 0; i < 900; i++) {
            const x = r2() * w, y = r2() * h, rr = 2 + r2() * 14;
            const tone = r2();
            c.fillStyle = tone < 0.12 ? 'rgba(70,120,90,0.16)' : tone < 0.55 ? 'rgba(200,150,80,0.12)' : 'rgba(40,24,10,0.12)';
            c.beginPath(); c.arc(x, y, rr, 0, Math.PI * 2); c.fill();
          }
          c.strokeStyle = 'rgba(255,220,150,0.08)'; c.lineWidth = 1;
          for (let y = 0; y < h; y += 3) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
        });
        const bronze = new T.MeshStandardMaterial({ map: bronzeTex, normalMap: bronzeKit.normal, roughnessMap: bronzeKit.rough, color: 0xd8b080, metalness: 0.78, roughness: 0.34, emissive: 0x1a0e04, envMapIntensity: 0.9 });
        const body = new T.Mesh(new T.CylinderGeometry(R, R, DL, 72, 1, true), bronze);
        body.rotation.z = Math.PI / 2; body.castShadow = true; body.receiveShadow = true; spin.add(body);
        const capMat = new T.MeshStandardMaterial({ map: bronzeKit.map, normalMap: bronzeKit.normal, roughnessMap: bronzeKit.rough, color: 0x9c6e38, metalness: 0.8, roughness: 0.36, envMapIntensity: 0.9 });
        const capR = new T.Mesh(new T.CircleGeometry(R, 48), capMat); capR.rotation.y = Math.PI / 2; capR.position.x = DL / 2; spin.add(capR);
        // the left end opens on a hinge at its top once the song is played: inside, Pope-E's note
        // the left end: a round hatch in its middle springs open on a hinge at its top once the song is played
        const HATCH = 0.22;
        const capL = new T.Mesh(new T.RingGeometry(HATCH, R - 0.01, 48), capMat); capL.rotation.y = -Math.PI / 2; capL.position.x = -DL / 2 - 0.003; drumRoot.add(capL);
        const capHinge = new T.Group(); capHinge.position.set(-DL / 2 - 0.006, HATCH, 0); drumRoot.add(capHinge);
        const hatch = new T.Mesh(new T.CircleGeometry(HATCH, 36), capMat); hatch.rotation.y = -Math.PI / 2; hatch.position.set(0, -HATCH, 0); capHinge.add(hatch);
        const capRim = new T.Mesh(new T.TorusGeometry(HATCH - 0.02, 0.01, 6, 36), brassStd); capRim.rotation.y = Math.PI / 2; capRim.position.set(-0.004, -HATCH, 0); capHinge.add(capRim);
        const hollow = new T.Mesh(new T.CircleGeometry(HATCH + 0.02, 32), new T.MeshBasicMaterial({ color: 0x120a06 })); hollow.rotation.y = -Math.PI / 2; hollow.position.x = -DL / 2 + 0.06; drumRoot.add(hollow);
        const scroll = new T.Group(); scroll.position.set(-DL / 2 + 0.12, -0.1, 0.05); drumRoot.add(scroll);
        const paperMat = paint({ color: 0xe8dcc0 }, 0xffe8c0, 0.2);
        const roll = solid(new T.CylinderGeometry(0.045, 0.045, 0.3, 14), paperMat, 0, 0, 0, scroll); roll.rotation.z = Math.PI / 2;
        const seal = solid(new T.CylinderGeometry(0.03, 0.03, 0.012, 16), paint({ color: 0x2a2626 }), -0.02, 0.047, 0, scroll); seal.castShadow = false;
        const sealCut = solid(new T.BoxGeometry(0.07, 0.004, 0.008), paint({ color: 0xcfc6b8 }), -0.02, 0.054, 0, scroll); sealCut.rotation.y = 0.5; sealCut.castShadow = false;
        const noteGlow = glow(0xfff0c8, 0); noteGlow.scale.set(0.5, 0.5, 1); noteGlow.position.set(-DL / 2 - 0.05, 0, 0); drumRoot.add(noteGlow);
        scroll.visible = false;
        // brass rings at both rims and between the measures
        const ringGeo = new T.TorusGeometry(R + 0.003, 0.006, 6, 64);
        for (let m = 0; m <= 6; m++) { const rg = new T.Mesh(ringGeo, brassStd); rg.rotation.y = Math.PI / 2; rg.position.x = bandX(m) - BAND / 2; spin.add(rg); }
        [-1, 1].forEach((sd) => { const rim = new T.Mesh(new T.TorusGeometry(R + 0.01, 0.022, 10, 64), brassStd); rim.rotation.y = Math.PI / 2; rim.position.x = sd * (DL / 2 - 0.01); rim.castShadow = true; spin.add(rim); });
        // the rim letters, cut in the brass bands at both ends (the same letters as on the bells)
        [-1, 1].forEach((sd) => {
          const tx = P.canvasTex(2048, 64, (c, w, h) => {
            c.fillStyle = '#4a3014'; c.fillRect(0, 0, w, h);
            c.fillStyle = '#f0d690'; c.font = '700 44px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            // the band's u runs round the drum from the front (+z) toward the top (+y): u = angle / 2π. The letters stand
            // upright for someone in front of the drum, so they are turned a quarter in the canvas.
            NOTES.forEach((n, r) => { c.save(); c.translate(((rowPhi(r) / (Math.PI * 2)) + 1) % 1 * w, h / 2); c.rotate(Math.PI / 2); c.fillText(n, 0, 2); c.restore(); });
          });
          const band = new T.Mesh(new T.CylinderGeometry(R + 0.006, R + 0.006, 0.1, 72, 1, true), new T.MeshStandardMaterial({ map: tx, metalness: 0.3, roughness: 0.5 }));
          band.rotation.z = Math.PI / 2; band.position.x = sd * (DL / 2 - 0.08); spin.add(band);
        });
        // the holes: six rows in every measure
        const holeGeo = new T.CylinderGeometry(0.019, 0.019, 0.006, 10);
        const holes = new T.InstancedMesh(holeGeo, new T.MeshBasicMaterial({ color: 0x1a0e06 }), 36);
        const q = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), one = new T.Vector3(1, 1, 1);
        const radial = (m, r, h, out) => { const ph = rowPhi(r); return (out || new T.Vector3()).set(bandX(m), (R + h) * Math.sin(ph), (R + h) * Math.cos(ph)); };
        for (let m = 0, i = 0; m < 6; m++) for (let r = 0; r < 6; r++, i++) {
          e3.set(Math.PI / 2 - rowPhi(r), 0, 0); q.setFromEuler(e3);
          mtx.compose(radial(m, r, 0.001, v3), q, one); holes.setMatrixAt(i, mtx);
        }
        spin.add(holes);
        // the rust rings where the old pins stood
        const rust = new T.InstancedMesh(new T.TorusGeometry(0.033, 0.009, 6, 18), new T.MeshStandardMaterial({ color: 0x7a2e10, roughness: 0.95, metalness: 0 }), 6);
        ORIGINAL.forEach((r, m) => { e3.set(-rowPhi(r), 0, 0); q.setFromEuler(e3); mtx.compose(radial(m, r, 0.003, v3), q, one); rust.setMatrixAt(m, mtx); });
        rust.visible = false;   // the raiders scrubbed the drum (7-12-2026): no ring tells where the old pins stood
        spin.add(rust);
        // the six iron pins (one per measure); they slide from hole to hole
        const pinMat = new T.MeshStandardMaterial({ map: ironKit.map, normalMap: ironKit.normal, roughnessMap: ironKit.rough, color: 0x484448, metalness: 0.84, roughness: 0.32, emissive: 0x000000, envMapIntensity: 0.9 });
        const pinGeo = new T.CylinderGeometry(0.011, 0.014, 0.075, 8), headGeo = new T.SphereGeometry(0.02, 10, 8);
        const pinsW = pins.map((r0, m) => {
          const r = r0 < 0 ? ORIGINAL[m] : r0;
          const g = new T.Group(); spin.add(g);
          const mat = pinMat.clone();
          const shaft = new T.Mesh(pinGeo, mat); shaft.position.y = 0.0375; shaft.castShadow = true; g.add(shaft);
          const head = new T.Mesh(headGeo, mat); head.position.y = 0.078; head.castShadow = true; g.add(head);
          const halo = glow(0xffe090); halo.scale.set(0.16, 0.16, 1); halo.position.y = 0.08; g.add(halo);
          return { g, mat, halo, from: [m, r], to: [m, r], t: 1, flash: 0, pop: 0 };
        });
        // the hole under the pointer: a ring of light, and the pin that would go there, ghosted
        const hoverRing = new T.Mesh(new T.TorusGeometry(0.04, 0.008, 6, 24), new T.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
        spin.add(hoverRing);
        const ghost = new T.Group(); spin.add(ghost);
        const ghostMat = new T.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
        const gs = new T.Mesh(pinGeo, ghostMat); gs.position.y = 0.0375; ghost.add(gs);
        const gh = new T.Mesh(headGeo, ghostMat); gh.position.y = 0.078; ghost.add(gh);
        // the axle, the trestles with their scrolls, the gear train and the winding key at the right end
        const ironRod = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, DL + 1.1, 12), iron); ironRod.rotation.z = Math.PI / 2; ironRod.castShadow = true; drumRoot.add(ironRod);
        const trestleWood = paint({ map: rep(SC.tex.wood(0x5a341c, 13), 1, 1), color: 0x9a6a4a });
        [-1, 1].forEach((sd) => {
          const x = sd * (DL / 2 + 0.26);
          solid(new T.BoxGeometry(0.14, CY + 0.06, 0.22), trestleWood, x, (CY + 0.06) / 2, CZ, dress);
          solid(new T.BoxGeometry(0.32, 0.1, 1.0), trestleWood, x, 0.05, CZ, dress);
          [-1, 1].forEach((fz) => {
            const s1 = solid(new T.TorusGeometry(0.13, 0.04, 8, 20, Math.PI * 1.6), trestleWood, x, 0.26, CZ + fz * 0.25, dress);
            s1.rotation.y = Math.PI / 2; s1.rotation.x = fz > 0 ? 0.3 : Math.PI - 0.3;
          });
          solid(new T.CylinderGeometry(0.07, 0.07, 0.08, 14), brass, x, CY, CZ, dress).rotation.z = Math.PI / 2;
        });
        const gearGrp = new T.Group(); gearGrp.position.set(DL / 2 + 0.12, 0, 0); drumRoot.add(gearGrp);
        const gearMat = brassStd;
        const gearDisc = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.05, 36), gearMat); gearDisc.rotation.z = Math.PI / 2; gearDisc.castShadow = true; gearGrp.add(gearDisc);
        const teeth = new T.InstancedMesh(new T.BoxGeometry(0.05, 0.06, 0.05), gearMat, 30);
        for (let k = 0; k < 30; k++) { const a = k / 30 * Math.PI * 2; e3.set(a, 0, 0); q.setFromEuler(e3); mtx.compose(v3.set(0, Math.cos(a) * 0.42, Math.sin(a) * 0.42), q, one); teeth.setMatrixAt(k, mtx); }
        gearGrp.add(teeth);
        for (let k = 0; k < 4; k++) { const sp = new T.Mesh(new T.BoxGeometry(0.03, 0.66, 0.04), gearMat); sp.rotation.x = k * Math.PI / 4; gearGrp.add(sp); }
        const pinion = new T.Group(); pinion.position.set(DL / 2 + 0.12, 0.58, -0.18); drumRoot.add(pinion);
        const pd = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.05, 20), gearMat); pd.rotation.z = Math.PI / 2; pinion.add(pd);
        const pt = new T.InstancedMesh(new T.BoxGeometry(0.05, 0.05, 0.04), gearMat, 12);
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; e3.set(a, 0, 0); q.setFromEuler(e3); mtx.compose(v3.set(0, Math.cos(a) * 0.19, Math.sin(a) * 0.19), q, one); pt.setMatrixAt(k, mtx); }
        pinion.add(pt);
        // the Lutenist's Key, in the winding square of the pinion
        const keyG = new T.Group(); keyG.position.set(DL / 2 + 0.3, 0.58, -0.18); drumRoot.add(keyG);
        solid(new T.CylinderGeometry(0.022, 0.022, 0.22, 10), brassStd, 0.1, 0, 0, keyG).rotation.z = Math.PI / 2;
        [-1, 1].forEach((sd) => { const lobe = solid(new T.TorusGeometry(0.06, 0.016, 8, 18), brassStd, 0.22, sd * 0.07, 0, keyG); lobe.rotation.y = Math.PI / 2; });
        // the carriage that reads the measures: a brass rail over the back of the drum and a sled with a striker
        const railY = R + 0.2, railZ = -R + 0.08;
        const rail = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, DL + 0.4, 10), brassStd); rail.rotation.z = Math.PI / 2; rail.position.set(0, railY, railZ); drumRoot.add(rail);
        [-1, 1].forEach((sd) => solid(new T.BoxGeometry(0.06, railY + 0.02, 0.06), trestleWood, sd * (DL / 2 + 0.18), railY / 2 - 0.01, railZ, drumRoot));
        const sled = new T.Group(); sled.position.set(bandX(0), railY, railZ); drumRoot.add(sled);
        solid(new T.BoxGeometry(0.14, 0.08, 0.1), brassStd, 0, 0, 0, sled);
        const striker = new T.Group(); sled.add(striker);
        solid(new T.BoxGeometry(0.03, 0.2, 0.03), iron, 0, -0.1, 0.03, striker);
        const sledGlow = glow(0xffe0a0, 0); sledGlow.scale.set(0.35, 0.35, 1); sledGlow.position.set(0, -0.18, 0.06); sled.add(sledGlow);
        // the comb under the front of the drum, as the page draws it
        const comb = new T.InstancedMesh(new T.BoxGeometry(0.045, 0.01, 0.3), new T.MeshStandardMaterial({ map: bronzeKit.map, normalMap: bronzeKit.normal, roughnessMap: bronzeKit.rough, color: 0xa47838, metalness: 0.84, roughness: 0.32, envMapIntensity: 0.9 }), 34);
        for (let k = 0; k < 34; k++) { mtx.makeTranslation(-1.24 + k * 0.075, -R - 0.06, R * 0.55); comb.setMatrixAt(k, mtx); }
        drumRoot.add(comb);
        solid(new T.BoxGeometry(2.7, 0.05, 0.12), trestleWood, 0, -R - 0.08, R * 0.55 - 0.18, drumRoot);

        // ---- the three clockwork players on the stage: pearwood and brass ----
        const pear = paint({ map: rep(SC.tex.wood(0x9a6a3e, 41), 1, 1), color: 0xd8a878 }, 0xffd0a0, 0.25);
        const pearDark = paint({ map: rep(SC.tex.wood(0x6a4424, 43), 1, 1), color: 0xb08058 });
        const maskMat = paint({ color: 0xa88440 }, 0xfff0c0, 0.22);
        // the painted faces the Field Wire speaks of (“their faces are painted, and very calm”): porcelain white, eyes half shut,
        // a blush on each cheek; the canvas spans the front of the head, left to right as she looks, brow at the top
        const faceTex = (lady) => P.canvasTex(256, 256, (c, w, h) => {
          const g = c.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.52);
          g.addColorStop(0, '#f6ead6'); g.addColorStop(0.7, '#ead6b8'); g.addColorStop(1, '#c9a77c');
          c.fillStyle = g; c.fillRect(0, 0, w, h);
          [0.4, 0.6].forEach((x) => { const r = c.createRadialGradient(w * x, h * 0.68, 1, w * x, h * 0.68, w * 0.07); r.addColorStop(0, lady ? 'rgba(214,96,96,0.55)' : 'rgba(200,110,90,0.4)'); r.addColorStop(1, 'rgba(214,96,96,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h); });
          c.strokeStyle = '#3a2412'; c.lineCap = 'round';
          [-1, 1].forEach((sd) => {
            const x = w * (0.5 + sd * 0.085);
            c.lineWidth = 2.2; c.beginPath(); c.arc(x, h * 0.44, w * 0.05, Math.PI * 1.15, Math.PI * 1.85); c.stroke();          // the brow
            c.lineWidth = 3; c.beginPath(); c.arc(x, h * 0.5, w * 0.042, Math.PI * 0.12, Math.PI * 0.88); c.stroke();             // the eye, half shut
            if (lady) { c.lineWidth = 1.4; for (let k = 0; k < 3; k++) { const a = Math.PI * (0.3 + k * 0.2); c.beginPath(); c.moveTo(x + Math.cos(a) * w * 0.042, h * 0.5 + Math.sin(a) * w * 0.042); c.lineTo(x + Math.cos(a) * w * 0.056, h * 0.5 + Math.sin(a) * w * 0.056); c.stroke(); } }
          });
          c.strokeStyle = 'rgba(120,80,50,0.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.5, h * 0.55); c.quadraticCurveTo(w * 0.515, h * 0.64, w * 0.495, h * 0.665); c.stroke();   // the nose
          c.fillStyle = lady ? '#b8323a' : '#a24a3a';
          c.beginPath(); c.moveTo(w * 0.46, h * 0.76); c.quadraticCurveTo(w * 0.5, h * 0.735, w * 0.54, h * 0.76); c.quadraticCurveTo(w * 0.5, h * 0.79, w * 0.46, h * 0.76); c.fill();   // the lips, a small calm smile
        });
        const faceMats = { man: paint({ map: faceTex(false), color: 0xffffff }, 0xfff0d8, 0.12), lady: paint({ map: faceTex(true), color: 0xffffff }, 0xfff0d8, 0.12) };
        const hatMat = paint({ map: rep(velvet, 1, 1), color: 0x9e2438, roughness: 0.88 }, 0xff9070, 0.12);
        const hairMat = paint({ color: 0x0e0805 });   // near black: the warm stage light lifts it to a dark chestnut
        const ruffMat = paint({ color: 0xf0e6d2 }, 0xffffff, 0.1);
        const MUS = [
          { kind: 'lute', x: -2.55, z: -2.35, yaw: 0.32 },
          { kind: 'pipe', x: -1.05, z: -3.05, yaw: 0.12 },
          { kind: 'dulcimer', x: 2.3, z: -2.4, yaw: -0.34 }
        ];
        function automaton(o) {
          const root = new T.Group(); root.position.set(o.x, STAGE_Y, o.z); root.rotation.y = o.yaw; scene.add(root);
          // the stool
          solid(new T.CylinderGeometry(0.2, 0.2, 0.05, 18), pearDark, 0, 0.47, 0, root);
          for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const lg = solid(new T.CylinderGeometry(0.02, 0.025, 0.47, 6), pearDark, Math.cos(a) * 0.14, 0.235, Math.sin(a) * 0.14, root); lg.castShadow = false; }
          const body = new T.Group(); body.position.set(0, 0.5, 0); root.add(body);
          // legs: thighs forward, shins down, brass knees
          let foot = null;
          if (o.kind !== 'dulcimer') [-1, 1].forEach((sd) => {   // (the woman at the dulcimer has a skirt to the floor instead)
            solid(new T.CylinderGeometry(0.055, 0.06, 0.36, 10), pear, sd * 0.09, 0.04, 0.17, body).rotation.x = Math.PI / 2;
            solid(new T.SphereGeometry(0.06, 10, 8), brass, sd * 0.09, 0.04, 0.36, body);
            solid(new T.CylinderGeometry(0.045, 0.04, 0.44, 10), pear, sd * 0.09, -0.19, 0.38, body);
            // the foot hangs from a pivot at the heel, so the lutenist can tap the time (Act II)
            const heel = new T.Group(); heel.position.set(sd * 0.09, -0.42, 0.36); body.add(heel);
            solid(new T.BoxGeometry(0.09, 0.05, 0.16), pearDark, 0, 0, 0.06, heel);
            if (sd > 0) foot = heel;
          });
          // the torso: a turned body with a brass panel in its chest
          const torso = new T.Group(); torso.position.set(0, 0.06, 0); body.add(torso);
          const prof = [[0.001, 0], [0.15, 0], [0.17, 0.08], [0.15, 0.22], [0.17, 0.36], [0.19, 0.44], [0.12, 0.5], [0.05, 0.52], [0.001, 0.52]].map(([x, y]) => new T.Vector2(x, y));
          const tr = solid(new T.LatheGeometry(prof, 24), pear, 0, 0, 0, torso); tr.scale.set(1, 1, 0.78);
          const rose = solid(new T.CylinderGeometry(0.05, 0.05, 0.015, 20), brass, 0, 0.32, 0.14, torso); rose.rotation.x = Math.PI / 2;
          solid(new T.SphereGeometry(0.014, 8, 6), iron, 0, 0.32, 0.15, torso).castShadow = false;
          solid(new T.CylinderGeometry(0.035, 0.04, 0.08, 10), brass, 0, 0.56, 0, torso);
          // the head: pearwood, a brass mask with dark eyes, a little cap
          const head = new T.Group(); head.position.set(0, 0.7, 0); torso.add(head);
          const skull = solid(new T.SphereGeometry(0.11, 18, 14), pear, 0, 0, 0, head); skull.scale.set(0.9, 1.1, 0.95);
          // the painted face: a porcelain shell over the front of the head (centred on +z, the way the figure faces)
          const lady = o.kind === 'dulcimer', FL = Math.PI * 0.85;
          const face = solid(new T.SphereGeometry(0.1, 24, 16, Math.PI / 2 - FL / 2, FL, 0.35, 2.0), lady ? faceMats.lady : faceMats.man, 0, -0.005, 0.025, head); face.scale.set(0.92, 1.12, 0.95); face.castShadow = false;
          solid(new T.TorusGeometry(0.075, 0.03, 8, 22), ruffMat, 0, -0.13, 0, head).rotation.x = Math.PI / 2;   // a white ruff at the neck
          if (lady) {
            // the woman at the dulcimer: dark hair drawn back into a knot, and a velvet skirt to the floor over her legs
            const hair = solid(new T.SphereGeometry(0.108, 18, 12, Math.PI * 1.5 - 0.62 * Math.PI, 1.24 * Math.PI, 0, 2.15), hairMat, 0, 0.012, -0.004, head); hair.scale.set(0.95, 1.12, 0.98);
            const crown = solid(new T.SphereGeometry(0.108, 18, 6, 0, Math.PI * 2, 0, 0.62), hairMat, 0, 0.012, -0.004, head); crown.scale.set(0.95, 1.12, 0.98);   // and over the crown, down to a hairline above the brow
            solid(new T.SphereGeometry(0.052, 12, 10), hairMat, 0, 0.06, -0.1, head);
            // (the profile runs from the hem up, so the lathe faces outwards)
            const sk = [[0.001, -0.5], [0.3, -0.5], [0.3, -0.46], [0.29, -0.24], [0.26, 0], [0.2, 0.1], [0.001, 0.12]].map(([x, y]) => new T.Vector2(x, y));
            const skirt = solid(new T.LatheGeometry(sk, 22), hatMat, 0, 0.02, 0.14, body); skirt.scale.set(1, 1, 1.25);
          } else if (o.kind === 'lute') {
            const beret = solid(new T.CylinderGeometry(0.13, 0.11, 0.04, 20), hatMat, 0.015, 0.1, -0.01, head); beret.rotation.z = -0.18;   // a velvet beret, worn aslant
          } else {
            solid(new T.CylinderGeometry(0.075, 0.1, 0.05, 16), hatMat, 0, 0.11, 0, head);
            solid(new T.CylinderGeometry(0.085, 0.078, 0.07, 16), hatMat, 0, 0.165, 0, head);
          }
          // the arms: shoulder and elbow pivots with brass balls, so they can play
          const arms = [-1, 1].map((sd) => {
            const sh = new T.Group(); sh.position.set(sd * 0.2, 0.42, 0); torso.add(sh);
            solid(new T.SphereGeometry(0.05, 10, 8), brass, 0, 0, 0, sh);
            solid(new T.CylinderGeometry(0.04, 0.035, 0.26, 10), pear, 0, -0.13, 0, sh);
            const el2 = new T.Group(); el2.position.set(0, -0.26, 0); sh.add(el2);
            solid(new T.SphereGeometry(0.04, 10, 8), brass, 0, 0, 0, el2);
            solid(new T.CylinderGeometry(0.033, 0.028, 0.24, 10), pear, 0, -0.12, 0, el2);
            const hand = solid(new T.SphereGeometry(0.036, 10, 8), pear, 0, -0.27, 0, el2); hand.scale.set(0.8, 1.3, 0.6);
            return { sh, el: el2, hand, sd };
          });
          // the instrument, and the rest pose of the arms (shoulder x/z, elbow x)
          const inst = new T.Group(); torso.add(inst);
          let pose;
          const marks = [];   // where the hand goes for the low and the high bell of this player's pair
          const mark = (parent, x, y, z) => { const g = new T.Object3D(); g.position.set(x, y, z); parent.add(g); return g; };
          if (o.kind === 'lute') {
            const bowl = solid(new T.SphereGeometry(0.17, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), pearDark, 0, 0, 0, inst); bowl.scale.set(1, 1.35, 0.55); bowl.rotation.x = Math.PI / 2;
            const face = solid(new T.CircleGeometry(0.17, 24), paint({ color: 0xe0b888 }), 0, 0, 0.001, inst); face.scale.set(1, 1.35, 1);
            const rose = solid(new T.RingGeometry(0.02, 0.045, 18), paint({ color: 0x2a1608 }), 0, 0.05, 0.004, inst); rose.castShadow = false;
            solid(new T.BoxGeometry(0.06, 0.42, 0.03), pearDark, 0, 0.42, 0.0, inst);
            const box = solid(new T.BoxGeometry(0.07, 0.14, 0.03), pearDark, 0, 0.66, -0.04, inst); box.rotation.x = -0.9;
            inst.position.set(0.02, 0.26, 0.2); inst.rotation.set(0.1, 0, 1.05);
            pose = { l: [-1.0, 0.2, -1.2], r: [-0.55, -0.25, -0.9] };
            marks.push(mark(inst, 0, -0.02, 0.06), mark(inst, 0, 0.36, 0.05));   // low: the thick string by the bowl; high: up the neck
          } else if (o.kind === 'pipe') {
            const tube = solid(new T.CylinderGeometry(0.018, 0.026, 0.52, 10), pearDark, 0, 0, 0, inst);
            [0.02, -0.06, -0.14].forEach((y) => solid(new T.CylinderGeometry(0.021, 0.021, 0.012, 10), brass, 0, y, 0, inst));
            tube.castShadow = true;
            inst.position.set(0, 0.5, 0.3); inst.rotation.set(-1.0, 0, 0);
            pose = { l: [-1.25, 0.18, -1.0], r: [-1.05, -0.18, -1.15] };
            marks.push(mark(inst, 0, -0.16, 0.03), mark(inst, 0, 0.1, 0.03));   // the two holes (sorted by height once in the hall)
          } else {
            const table = new T.Group(); table.position.set(0, -0.06, 0.42); body.add(table);
            const tb = solid(new T.BoxGeometry(0.72, 0.06, 0.42), pearDark, 0, 0, 0, table);
            [-1, 1].forEach((a) => [-1, 1].forEach((b) => solid(new T.CylinderGeometry(0.02, 0.02, 0.48, 6), pearDark, a * 0.3, -0.27, b * 0.16, table)));
            const dul = new T.Shape([new T.Vector2(-0.34, -0.15), new T.Vector2(0.34, -0.15), new T.Vector2(0.24, 0.15), new T.Vector2(-0.24, 0.15)]);
            const dg = new T.ExtrudeGeometry(dul, { depth: 0.06, bevelEnabled: false });
            const dm = solid(dg, pear, 0, 0.03, 0.15, table); dm.rotation.x = -Math.PI / 2;
            const strings = [];
            for (let k = 0; k < 9; k++) strings.push(new T.Vector3(-0.3 + k * 0.012, 0.095, 0.12 - k * 0.03), new T.Vector3(0.3 - k * 0.012, 0.095, 0.12 - k * 0.03));
            table.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(strings), new T.LineBasicMaterial({ color: 0xe8d8a8 })));
            tb.castShadow = true;
            pose = { l: [-0.9, 0.35, -1.2], r: [-0.9, -0.35, -1.2] };
            marks.push(mark(table, -0.22, 0.12, 0.1), mark(table, 0.2, 0.12, 0.05));   // the long bar on the left, the short bar on the right
            // the little hammers in its hands
            arms.forEach((a) => { const hm = solid(new T.CylinderGeometry(0.006, 0.006, 0.2, 5), pearDark, 0, -0.32, 0.08, a.el); hm.rotation.x = 1.2; hm.castShadow = false; });
          }
          return { root, body, torso, head, arms, inst, pose, kind: o.kind, ph: o.x, foot, marks };
        }
        const players = MUS.map(automaton);
        // the pairs in the hall: the lower mark of the flute is the lower one on screen; the dulcimer's low bar is the left one
        scene.updateMatrixWorld(true);
        players.forEach((pl) => {
          const a = pl.marks[0].getWorldPosition(new T.Vector3()), b = pl.marks[1].getWorldPosition(new T.Vector3());
          if (pl.kind === 'pipe' && a.y > b.y) pl.marks.reverse();
          if (pl.kind === 'dulcimer' && a.x > b.x) pl.marks.reverse();
        });
        // the glint where a player's hand goes (Act I: what the players remember, and how a pin answers)
        const gestGlow = glow(0xfff0b8, 0); gestGlow.scale.set(0.34, 0.34, 1); scene.add(gestGlow);
        const gestRing = new T.Mesh(new T.RingGeometry(0.07, 0.09, 28), new T.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: T.DoubleSide }));
        scene.add(gestRing);
        const footGlow = glow(0xffd890, 0); footGlow.scale.set(0.3, 0.3, 1); scene.add(footGlow);
        // the gilded feather of the satchel, lent to the lutenist as a quill: in his plucking hand, hidden until Hermes gives it
        const quill = new T.Group();
        const quillGold = paint({ color: 0xd8a640, metalness: 0.6, roughness: 0.35 }, 0xffd070, 0.5);
        solid(new T.CylinderGeometry(0.005, 0.009, 0.2, 6), quillGold, 0, 0.04, 0, quill).castShadow = false;               // the bare shaft, cut to a point
        const vane = solid(new T.SphereGeometry(0.09, 14, 10), quillGold, 0.02, 0.3, 0, quill); vane.scale.set(0.42, 2.3, 0.12); vane.castShadow = false;
        const quillGlow = glow(0xffe0a0, 0); quillGlow.scale.set(0.5, 0.5, 1); quillGlow.position.y = 0.26; quill.add(quillGlow);
        quill.position.set(0, -0.29, 0.03); quill.rotation.set(0.6, 0, -0.6);   // across the strings, like a plectrum
        quill.visible = false;
        players[0].arms[1].el.add(quill);

        // ---- the crank of the drum: a brass handwheel on a short shaft that leans back toward whoever turns it, a pearwood
        //      grip on its rim, a ratchet and its pawl behind. Beside the drum's right end on a wide screen; on a tall one
        //      it stands in front of the drum, where a finger has room to go round it (see layCrank) ----
        const CRANK_R = 0.28;
        const crankRoot = new T.Group(); scene.add(crankRoot);
        const wheelMat = brassStd.clone();
        solid(new T.BoxGeometry(0.24, 0.2, 0.22), brassStd, 0, 0, 0, crankRoot);
        const lean = new T.Group(); lean.rotation.x = -0.4; crankRoot.add(lean);
        solid(new T.CylinderGeometry(0.03, 0.03, 0.32, 10), iron, 0, 0, 0.16, lean).rotation.x = Math.PI / 2;
        const pawl = solid(new T.BoxGeometry(0.03, 0.12, 0.03), iron, 0.1, 0.11, 0.215, lean); pawl.rotation.z = 0.7; pawl.castShadow = false;
        const wheel = new T.Group(); wheel.position.z = 0.3; lean.add(wheel);
        solid(new T.CylinderGeometry(0.085, 0.085, 0.03, 16), wheelMat, 0, 0, -0.085, wheel).rotation.x = Math.PI / 2;
        const ratchet = new T.InstancedMesh(new T.BoxGeometry(0.035, 0.03, 0.03), wheelMat, 12);
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; e3.set(0, 0, a + 0.6); q.setFromEuler(e3); mtx.compose(v3.set(Math.cos(a) * 0.095, Math.sin(a) * 0.095, -0.085), q, one); ratchet.setMatrixAt(k, mtx); }
        wheel.add(ratchet);
        solid(new T.TorusGeometry(CRANK_R, 0.03, 10, 56), wheelMat, 0, 0, 0, wheel);
        for (let k = 0; k < 3; k++) solid(new T.CylinderGeometry(0.014, 0.014, CRANK_R * 2, 6), wheelMat, 0, 0, 0, wheel).rotation.z = k * Math.PI / 3;
        solid(new T.CylinderGeometry(0.06, 0.06, 0.07, 18), wheelMat, 0, 0, 0, wheel).rotation.x = Math.PI / 2;
        solid(new T.SphereGeometry(0.036, 12, 10), iron, 0, 0, 0.04, wheel).castShadow = false;
        solid(new T.CylinderGeometry(0.014, 0.014, 0.1, 8), wheelMat, 0, CRANK_R, 0.05, wheel).rotation.x = Math.PI / 2;
        const gripMat = paint({ map: rep(SC.tex.wood(0x9a6a3e, 41), 1, 1), color: 0xe0b080 }, 0xffd0a0, 0.3);
        solid(new T.CylinderGeometry(0.04, 0.045, 0.16, 14), gripMat, 0, CRANK_R, 0.17, wheel).rotation.x = Math.PI / 2;
        solid(new T.SphereGeometry(0.032, 12, 10), wheelMat, 0, CRANK_R, 0.26, wheel).castShadow = false;
        const gripGlow = glow(0xffe09a, 0); gripGlow.scale.set(0.46, 0.46, 1); gripGlow.position.set(0, CRANK_R, 0.2); wheel.add(gripGlow);
        // beside the drum: a post under the gear case, and the stub that carries the turn to the axle
        const crankWide = new T.Group(); crankRoot.add(crankWide);
        solid(new T.BoxGeometry(0.14, CY - 0.1, 0.2), trestleWood, 0, -(CY + 0.1) / 2, 0, crankWide);
        solid(new T.BoxGeometry(0.3, 0.1, 0.7), trestleWood, 0, -CY + 0.05, 0.1, crankWide);
        solid(new T.CylinderGeometry(0.035, 0.035, 0.24, 10), iron, -0.14, 0, 0, crankWide).rotation.z = Math.PI / 2;
        // in front of the drum: a low block on the flagstones, and a shaft running back under the comb
        const crankTall = new T.Group(); crankRoot.add(crankTall);
        solid(new T.BoxGeometry(0.26, 0.24, 0.26), trestleWood, 0, -0.22, 0, crankTall);
        solid(new T.BoxGeometry(0.5, 0.05, 0.5), trestleWood, 0, -0.315, 0, crankTall);
        const shaftGeo = new T.CylinderGeometry(0.022, 0.022, 1, 8); shaftGeo.rotateX(Math.PI / 2);   // one unit long, along z: layCrank stretches it to the comb
        const crankShaft = solid(shaftGeo, iron, 0, -0.1, -0.4, crankTall);
        const crankShaftEnd = solid(new T.BoxGeometry(0.16, 0.12, 0.12), brassStd, 0, -0.1, -0.8, crankTall);
        crankTall.visible = false;
        const crankW = { root: crankRoot, wheel, mat: wheelMat, glow: gripGlow, wide: crankWide, tall: crankTall, shaft: crankShaft, shaftEnd: crankShaftEnd, r: CRANK_R, lit: 0 };

        // ---- the pit: crates and sacks the Order left, a music stand, and grey ash where the raiders stood ----
        try {
          [[-4.7, 2.2, 0.3, 1], [4.9, 2.6, -0.4, 0.9]].forEach(([x, z, ry, s]) => { const c = SC.props.crate(paint); c.position.set(x, 0, z); c.rotation.y = ry; c.scale.setScalar(s); SC.shadowy(c); dress.add(c); });
          [[-4.2, 2.9, 0.8], [4.4, 3.3, 0.7]].forEach(([x, z, s]) => { const k = SC.props.sack(paint); k.position.set(x, 0, z); k.scale.setScalar(s); SC.shadowy(k); dress.add(k); });
        } catch (e) {}
        const standG = new T.Group(); standG.position.set(-3.25, 0, 1.55); standG.rotation.y = 0.5; dress.add(standG);
        solid(new T.CylinderGeometry(0.015, 0.015, 1.1, 6), iron, 0, 0.55, 0, standG);
        [0, 1, 2].forEach((k) => { const lg = solid(new T.CylinderGeometry(0.012, 0.012, 0.32, 5), iron, Math.cos(k * 2.1) * 0.1, 0.1, Math.sin(k * 2.1) * 0.1, standG); lg.rotation.z = Math.cos(k * 2.1) * 0.6; lg.rotation.x = -Math.sin(k * 2.1) * 0.6; });
        const sheetTex = P.canvasTex(256, 192, (c, w, h) => {
          c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, w, h);
          c.strokeStyle = 'rgba(60,40,20,0.65)'; c.lineWidth = 1.5;
          for (let s = 0; s < 3; s++) for (let l = 0; l < 5; l++) { const y = 30 + s * 55 + l * 6; c.beginPath(); c.moveTo(14, y); c.lineTo(w - 14, y); c.stroke(); }
          c.fillStyle = 'rgba(40,24,10,0.75)';
          for (let s = 0; s < 3; s++) for (let k = 0; k < 9; k++) { c.beginPath(); c.ellipse(28 + k * 24, 30 + s * 55 + ((k * 7 + s * 3) % 5) * 6, 4, 3, -0.4, 0, Math.PI * 2); c.fill(); }
        });
        const sheet = solid(new T.PlaneGeometry(0.42, 0.32), paint({ map: sheetTex, color: 0xffffff, side: T.DoubleSide }), 0, 1.15, 0.02, standG); sheet.rotation.x = -0.35;
        solid(new T.BoxGeometry(0.46, 0.03, 0.06), iron, 0, 0.99, 0.06, standG).castShadow = false;
        const ashTex = P.canvasTex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(40,38,40,0.75)'); gr.addColorStop(1, 'rgba(40,38,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
        const ashMat = new T.MeshBasicMaterial({ map: ashTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
        [[-1.9, 2.4, 0.5], [-1.4, 2.0, 0.42], [-0.9, 1.75, 0.38], [1.7, 2.3, 0.45], [2.4, 2.9, 0.5], [-2.6, 3.0, 0.7]].forEach(([x, z, s], i) => {
          const a = new T.Mesh(new T.PlaneGeometry(s, s * (0.6 + (i % 3) * 0.2)), ashMat); a.rotation.x = -Math.PI / 2; a.rotation.z = i; a.position.set(x, 0.006, z); dress.add(a);
        });

        // ---- the chandelier over the drum, the sconces on the walls ----
        const chG = new T.Group(); chG.position.set(0.1, 4.7, CZ + 0.9); scene.add(chG);
        const chRing = solid(new T.TorusGeometry(0.62, 0.035, 8, 40), brass, 0, 0, 0, chG); chRing.rotation.x = Math.PI / 2; chRing.castShadow = false;
        solid(new T.SphereGeometry(0.09, 12, 10), brass, 0, 0.1, 0, chG).castShadow = false;
        const chainPts = [];
        for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; chainPts.push(new T.Vector3(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6), new T.Vector3(0, 0.9, 0)); }
        chainPts.push(new T.Vector3(0, 0.9, 0), new T.Vector3(0, 2.6, 0));
        chG.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(chainPts), new T.LineBasicMaterial({ color: 0x5a4020 })));
        const chFlames = [];
        for (let k = 0; k < 8; k++) {
          const a = k / 8 * Math.PI * 2, x = Math.cos(a) * 0.62, z = Math.sin(a) * 0.62;
          solid(new T.CylinderGeometry(0.022, 0.022, 0.14, 8), paint({ color: 0xf0e6d0 }), x, 0.09, z, chG).castShadow = false;
          const f = flame(0xffc080, 0.9); f.scale.set(0.08, 0.15, 1); f.position.set(x, 0.22, z); f.userData.ph = k * 1.7; chG.add(f); chFlames.push(f);
        }
        const chHalo = glow(0xffc070, 0.35); chHalo.scale.set(2.2, 1.2, 1); chHalo.position.set(0, 0.2, 0); chG.add(chHalo);
        const sconceFlames = [];
        [-1, 1].forEach((sd) => [-2.0, 1.4].forEach((z) => {
          const x = sd * 6.05;
          solid(new T.BoxGeometry(0.12, 0.3, 0.16), brass, x - sd * 0.06, 2.55, z, shell).castShadow = false;
          solid(new T.CylinderGeometry(0.08, 0.05, 0.06, 12), brass, x - sd * 0.18, 2.72, z, shell).castShadow = false;
          const f = flame(0xffb070, 0.9); f.scale.set(0.13, 0.24, 1); f.position.set(x - sd * 0.18, 2.88, z); f.userData.ph = z * 2 + sd; scene.add(f); sconceFlames.push(f);
          const h2 = glow(0xffa050, 0.22); h2.scale.set(1.3, 1.3, 1); h2.position.set(x - sd * 0.14, 2.85, z); scene.add(h2);
        }));

        // ---- Hermes at the winding key, Aurelia by the music stand ----
        let HM = null;
        try {
          HM = P.buildHermes(T, glowTex);
          HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          HM.hermes.position.set(2.52, 0.02, -0.12);   // a step behind the crank, so the wheel stands clear in front of him
          HM.hermes.rotation.y = faceYaw(-1, 0.8);
          scene.add(HM.hermes);
        } catch (e) { HM = null; }
        const hermesLight = new T.PointLight(0xffc27a, 0.8, 4.5, 1.6); scene.add(hermesLight);
        let aurelia = null;
        const lampLight = new T.PointLight(0xffc27a, 0.5, 4, 1.6); scene.add(lampLight);
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.12 });
          aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          const lamp = new T.Group();
          solid(new T.CylinderGeometry(0.05, 0.07, 0.1, 12), brass, 0, 0, 0, lamp);
          const lf = glow(0xffc070, 0.7); lf.scale.set(0.3, 0.3, 1); lf.position.y = 0.09; lamp.add(lf);
          lamp.position.set(0, -0.02, 0.06);
          if (aurelia.userData.hold) aurelia.userData.hold.add(lamp);
          aurelia.userData.lampAt = lf;
          aurelia.position.set(-2.3, 0.02, -0.1);
          aurelia.rotation.y = faceYaw(1, 0.6);
          scene.add(aurelia);
        } catch (e) { aurelia = null; }

        let fx = null, dust = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HM, {
              look: { bloom: 0.75, threshold: 0.78, knee: 0.22, vignette: 0.5, grain: 0.04, ca: 0.08, sat: 1.0, contrast: 1.06, gain: [1.02, 1.0, 0.97], shade: 0.32, shadeColor: [0.32, 0.26, 0.4] },
              sandColor: 0x5a4c46, printsOn: false, scale: 1, wind: [0, 0, 0], ambient: null, sparkColor: 0xffe0a0
            });
            dust = window.EclipseFX.particles(scene, { max: lowPower ? 120 : 240, additive: true, wind: [0.01, 0, 0] });
          }
        } catch (e) { fx = null; }
        try { [shell, dress].forEach((g) => SC.bake(g, { shallow: true })); } catch (e) {}

        return { T, renderer, scene, camera, lowPower, drumRoot, spin, body, pinsW, radial, hoverRing, ghost, ghostMat, holes, rust, sled, striker, sledGlow,
          bellsArr, bolts, hinge, roomLight, shard, shardGlow, stand, capHinge, scroll, noteGlow, keyG, pinion, gearGrp, players, quill, quillGlow, crank: crankW, gestGlow, gestRing, footGlow,
          chand, foot, footFlames, chFlames, chHalo, sconceFlames, sconceL, sconceR, shafts, ocHalo,
          H: HM, hermes: HM && HM.hermes, hermesLight, aurelia, lampLight, fx, dust, dustAcc: 0,
          spinA: 0, spinFrom: 0, spinT: 1, carX: bandX(0), doorOpen: 0, capOpen: 0, wind: 0,
          cam: { p: null, l: null, dist: 1, tDist: 1 }, tmpV: new T.Vector3(), tmpV2: new T.Vector3(), ray: new T.Raycaster() };
      }
      // a winged horse rearing, drawn in a few engraved strokes (the drawing Fragment IV holds)
      function drawHorse(c, w, color, lw) {
        c.save();
        c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
        const S = (x, y) => [x * w, y * w];
        const path = (pts) => { c.beginPath(); pts.forEach((p, i) => { const q = S(p[0], p[1]); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.stroke(); };
        const curve = (a, b, d) => { c.beginPath(); const p0 = S(a[0], a[1]), p1 = S(b[0], b[1]), p2 = S(d[0], d[1]); c.moveTo(p0[0], p0[1]); c.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); c.stroke(); };
        curve([0.3, 0.62], [0.5, 0.7], [0.66, 0.56]);         // belly
        curve([0.3, 0.5], [0.48, 0.44], [0.62, 0.42]);        // back
        curve([0.62, 0.42], [0.7, 0.3], [0.7, 0.2]);          // neck
        path([[0.7, 0.2], [0.8, 0.22], [0.82, 0.27], [0.74, 0.3]]);   // head
        curve([0.66, 0.42], [0.72, 0.5], [0.66, 0.56]);       // chest
        path([[0.64, 0.5], [0.74, 0.44], [0.78, 0.36]]);      // a foreleg raised
        path([[0.62, 0.56], [0.7, 0.6], [0.72, 0.52]]);       // the other, bent
        path([[0.34, 0.6], [0.3, 0.74], [0.32, 0.84]]);       // hind legs, on the ground
        path([[0.42, 0.64], [0.42, 0.76], [0.46, 0.84]]);
        curve([0.3, 0.5], [0.2, 0.52], [0.16, 0.64]);         // tail
        c.lineWidth = lw * 0.8;                                // the wing, feather by feather
        curve([0.5, 0.44], [0.4, 0.22], [0.24, 0.14]);
        for (let k = 0; k < 5; k++) curve([0.28 + k * 0.045, 0.17 + k * 0.05], [0.3 + k * 0.05, 0.3 + k * 0.03], [0.36 + k * 0.035, 0.42]);
        c.restore();
      }

      // ---- Keeping the scene in step with the game ----
      function pinPose(m, r, lift, out) { return W.radial(m, r, lift, out); }
      function placePin(p, now) {
        const T = W.T;
        const k = clamp(p.t, 0, 1), e = ease(k);
        // out of the hole, along the drum, into the new one
        const lift = reduced() ? 0 : Math.sin(Math.PI * Math.min(1, k * 1.05)) * 0.07;
        const m = p.from[0] + (p.to[0] - p.from[0]) * e, r = p.from[1] + (p.to[1] - p.from[1]) * e;
        const ph = PHI0 + r * DPHI;
        // before the old song is heard the drum is empty; then the pins drop into their rust rings one after another
        const shown = pinsShown(), m0 = p.to[0], empty = pins[m0] < 0;
        const dk = shown && W.pinDrop && !reduced() ? clamp((now - W.pinDrop - p.from[0] * 110) / 380, 0, 1) : 1;
        // a pin that sprang out (Act I): it leaps off the drum and fades
        const pk = empty && p.pop ? (now - p.pop) / 520 : 9;
        p.g.visible = shown && dk > 0 && (!empty || pk < 1);
        const drop = (1 - ease(dk)) * 0.45 + (pk < 1 ? (reduced() ? 0 : ease(pk) * 0.28) : 0);
        p.g.position.set(-1.0 + m * BAND, (R + 0.001 + lift + drop) * Math.sin(ph), (R + 0.001 + lift + drop) * Math.cos(ph));
        p.g.rotation.set(Math.PI / 2 - ph, 0, 0);
        const fl = Math.max(0, p.flash);
        p.mat.emissive.setRGB(0.5 * fl, 0.34 * fl, 0.08 * fl);
        p.halo.material.opacity = 0.9 * fl;
        return T;
      }
      const pinsShown = () => true;   // each pin shows where it stands; an empty measure (Act I) has none
      function scenePinsDrop() {
        if (W) W.pinDrop = performance.now();
        if (!cue('click') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        for (let m = 0; m < 6; m++) playTimers.push(setTimeout(() => cue('tick', { f: 1400 + m * 60, v: 0.06 }), 200 + m * 110));
      }
      function syncWorld() {
        if (!W) return;
        if (view.snapNext) {
          W.pinsW.forEach((p, m) => { p.from = [m, pins[m]]; p.to = [m, pins[m]]; p.t = 1; });
          W.doorOpen = isDone() ? 1 : 0; W.capOpen = isDone() ? 1 : 0;
          W.bolts.forEach((b) => { b.k = isDone() ? 1 : 0; });
        }
        view.snapNext = false;
      }
      function scenePinMove(m, from, to) {
        if (!W) return;
        const p = W.pinsW[m];
        p.from = [m, from < 0 ? to : from]; p.to = [m, to]; p.t = reduced() ? 1 : 0; p.flash = 1; p.pop = 0;
      }
      function scenePinNudge(m) { if (W && W.pinsW[m]) W.pinsW[m].flash = 0.8; }
      function sceneWind(mode) {
        view.wind = performance.now();
        if (W && W.fx && W.fx.gait) W.fx.gait.react('nod');
        // no subtitle here: the panel's line (and the calm toast that mirrors it over the stage) already says it
      }
      function sceneBell(m, r) {
        if (!W) return;
        if (!(playing && playing.hand)) { W.carX = bandX(m); W.spinFrom = W.spinA; W.spinT = reduced() ? 1 : 0; }
        const b = W.bellsArr[r];
        if (b) b.t = performance.now();
        const p = W.pinsW[m];
        if (p) p.flash = 1;
        view.musician = performance.now();
      }
      function sceneBolt(k) { if (W && W.bolts[k]) { W.bolts[k].t = performance.now(); } }
      function sceneJam() {
        view.jamT = performance.now();
        if (W && W.fx && W.fx.shake) W.fx.shake.add(0.012);
        if (W && W.fx && W.fx.gait) W.fx.gait.react('flinch');
        if (W && W.aurelia && W.aurelia.userData.react) W.aurelia.userData.react('shake');
      }
      function sceneStill() { if (W && W.aurelia && W.aurelia.userData.react) W.aurelia.userData.react('nod'); }
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }
      // the win: the closing film (the orchestra plays, the door opens, the drum's end opens on Pope-E's note), then the reward
      const sinceWin = (now) => (view.winT && !reduced() ? ((now || performance.now()) - view.winT) / 1000 : (isDone() ? 99 : -1));
      function sceneWin() {
        view.winT = performance.now();
        view.songT = performance.now();
        if (W && W.fx && W.fx.gait) W.fx.gait.react('wonder');
        if (W && W.aurelia && W.aurelia.userData.react) W.aurelia.userData.react('nod');
        orchestraSong();
        clearTimeout(rewardTimer);
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        if (W && cine && !reduced()) {
          cine.start(closingShots(), () => { view.endTimers.push(setTimeout(showReward, 400)); });
          view.endTimers.push(setTimeout(() => { if (W && W.fx) W.fx.triumph({ x: DOOR_X, y: DOOR_Y + 1.4, z: BACK_Z - 0.6 }, 0.7); }, 9800));
        } else {
          subtitle('The three players lift their heads and play the song in the mirror. The door at the back swings open.', 5, 'act');
          rewardTimer = setTimeout(showReward, reduced() ? 1200 : 6000);
        }
        if (el.done) setTimeout(() => { if (modal.style.display !== 'none' && !(cine && cine.active)) el.done.focus({ preventScroll: true }); }, 80);
      }
      function closingShots() {
        return [
          { from: { p: [-0.6, 2.55, 2.7], l: [-0.2, 2.05, -2.6] }, to: { p: [0.5, 2.5, 2.0], l: [0.1, 2.05, -2.6] }, dur: 6.4, line: 'The players lift their heads. Pearwood fingers find the strings, and the orchestra plays the song in the mirror.' },
          { from: { p: [DOOR_X + 0.5, 2.9, 0.2], l: [DOOR_X, DOOR_Y + 1.1, BACK_Z] }, to: { p: [DOOR_X + 0.2, 2.75, -1.4], l: [DOOR_X, DOOR_Y + 1.15, BACK_Z - 0.8] }, dur: 5.4, line: 'The last bolt slides back, and the door of the Orchestra swings open on a stair going up into the dark.' },
          { from: { p: [-2.75, 1.55, 2.2], l: [-DL / 2 - 0.2, CY + 0.26, CZ + 0.05] }, to: { p: [-2.35, 1.42, 1.75], l: [-DL / 2 - 0.2, CY + 0.3, CZ + 0.05] }, dur: 5.2, line: 'The drum turns once more by itself, and a drawer opens in its end: Fragment IV, and a note in a slanted hand, sealed with a circle of ash cut by a line.' }
        ];
      }
      function openingShots() {
        return [
          { from: { p: [0.2, 2.2, 7.4], l: [0.2, 2.2, -4] }, to: { p: [0.1, 2.5, 4.6], l: [0.1, 1.8, -3] }, dur: 5.6, kicker: 'STATION 23', title: 'THE AUTOMATON ORCHESTRA', line: 'At the top of the stair, a music room: a little stage, red velvet, and three players who have not moved in fifty years.' },
          { from: { p: [-1.9, 2.55, 0.6], l: [-1.7, 2.05, -2.6] }, to: { p: [-0.7, 2.5, 0.2], l: [-0.3, 2.05, -2.8] }, dur: 5.4, line: 'Pearwood and brass. Their hands rest over a lute, a flute and a dulcimer, waiting for the gears to turn.' },
          { from: { p: [1.6, 1.5, 2.6], l: [0.2, CY + 0.1, CZ] }, to: { p: [0.2, 1.9, 3.0], l: [0, CY + 0.2, CZ - 0.2] }, dur: 5.8, line: 'Under the boards, a bronze drum bristling with iron pins remembers their songs. The door at the back has six bolts, and not one has moved.' }
        ];
      }

      // ---- The camera: the drum and the bells while she plays; the whole room once the door is open ----
      const tallView = (asp) => asp < 0.8;   // a tall screen frames the drum alone and keeps the crank below it; a wider one has room beside the drum
      function shotFor(ph) {
        const asp = W.camera.aspect || 1.6, tv = Math.tan(W.camera.fov * Math.PI / 360);
        // the whole room; on a tall or a square screen a step back, so the crank stays in the picture
        // Act I: the three players over the drum, so their hands and the carriage are seen together
        // (on a tall screen a little wider, so the lutenist on the left and the dulcimer on the right stay whole: the close-up shows
        //  the hands; on a wide one a little lower, so the drum's rim letters stand clear of the status line in the corner)
        if (ph === 'mime') {
          const tall = tallView(asp), halfW = tall ? 2.65 : 2.55, D = Math.max(halfW / (tv * asp), 1.85 / tv), x = tall ? -0.12 : -0.05, dy = tall ? 0 : -0.16;
          return { p: [x, CY + 1.3 + D * 0.32 + dy, CZ + D * 0.95], l: [x, CY + 1.1 + dy, CZ - 1.7] };
        }
        if (ph === 'room') return tallView(asp) ? { p: [0.2, 3.2, 7.2], l: [0.2, 1.4, -2.2] } : asp < 1.05 ? { p: [0.2, 3.3, 8.2], l: [0.2, 1.5, -2.2] } : { p: [0.2, 3.0, 6.2], l: [0.2, 1.7, -2.2] };
        // far enough that the drum and its rim letters fit across, seen from a little above
        // the drum in the lower half, the stage and its players above; far enough that the drum and its rim letters fit across
        const half = tallView(asp) ? 1.75 : 2.35;
        // far enough for the width of the drum; and on a very wide screen never nearer than a laptop stands, or the drum and its crank would be cut below
        const D = Math.max(half / (tv * asp), tallView(asp) ? 0 : 1.82 / tv);
        return { p: [0.15, CY + 0.3 + D * 0.5, CZ + D * 0.87], l: [0.15, CY + 0.45, CZ - 1.2] };
      }
      // ---- Act I on a tall screen (a phone): the three players must all fit across, so they stand small. A close-up in a gilt
      //      frame at the top of the picture follows the player of the measure under the carriage (or the one answering her pin),
      //      near enough to read the hand; while they rest it draws back to the three of them ----
      const CLOSE_NAMES = ['The lutenist', 'The flautist', 'The dulcimer player'];
      const closeUp = { box: null, cap: null, cam: null, p: null, l: null, who: -2, rect: '', on: false };
      function closeUpWho(now) {
        const g = view.gesture;
        if (g && now - g.t < GEST_S * 1000 + 300) return g.p;
        return mime.m >= 0 ? PLAYER_OF(ORIGINAL[mime.m]) : -1;
      }
      function closeUpOff() {
        if (closeUp.on && closeUp.box) closeUp.box.classList.remove('is-on');
        closeUp.on = false;
      }
      function drawCloseUp(now, dt) {
        const c = el.canvas;
        if (!W || !c || act() !== 1 || isDone() || (cine && cine.active) || (el.howto && !el.howto.hidden) || !tallView(W.camera.aspect)) { closeUpOff(); return; }
        const T = W.T, cw = c.clientWidth, ch = c.clientHeight;
        // the frame sits between the row of bolts at the top and the heads of the players in the picture
        const v = closeUp.v || (closeUp.v = new T.Vector3());
        let headY = ch;
        W.players.forEach((pl) => { pl.head.getWorldPosition(v); v.y += 0.2; v.project(W.camera); headY = Math.min(headY, (1 - v.y) / 2 * ch); });
        const top = 40, ih = Math.round(clamp(headY - 8 - top, 0, 170)), iw = Math.round(Math.min(cw - 24, ih / 0.68));
        if (ih < 84 || iw < 120) { closeUpOff(); return; }
        const ix = Math.round((cw - iw) / 2);
        if (!closeUp.box) {
          const hud = el.stage.querySelector('.chasm3d-hud') || el.stage;
          const box = document.createElement('div');
          box.className = 'orch-closeup'; box.setAttribute('aria-hidden', 'true');
          box.innerHTML = '<span class="oc-cap"></span>';
          hud.insertBefore(box, hud.firstChild);
          closeUp.box = box; closeUp.cap = box.firstChild;
          closeUp.cam = new T.PerspectiveCamera(30, 1.4, 0.05, 30);
        }
        const rect = ix + ',' + top + ',' + iw + ',' + ih;
        if (rect !== closeUp.rect) {
          closeUp.rect = rect;
          Object.assign(closeUp.box.style, { left: (c.offsetLeft + ix) + 'px', top: (c.offsetTop + top) + 'px', width: iw + 'px', height: ih + 'px' });
          closeUp.cam.aspect = iw / ih; closeUp.cam.updateProjectionMatrix();
        }
        if (!closeUp.on) { closeUp.on = true; closeUp.box.classList.add('is-on'); }
        // where it looks: one player's hands and instrument, or the three of them from further back
        const who = closeUpWho(now), want = { p: [0, 0, 0], l: [0, 0, 0] };
        if (who >= 0) {
          const pl = W.players[who], a = pl.marks[0].getWorldPosition(new T.Vector3()), b = pl.marks[1].getWorldPosition(new T.Vector3());
          const l = [(a.x + b.x) / 2, (a.y + b.y) / 2 + 0.14, (a.z + b.z) / 2];
          const d = [W.camera.position.x - l[0], (W.camera.position.y - l[1]) * 0.45, W.camera.position.z - l[2]], n = Math.hypot(d[0], d[1], d[2]) || 1;
          want.l = l; want.p = [l[0] + d[0] / n * 1.5, l[1] + d[1] / n * 1.5, l[2] + d[2] / n * 1.5];
        } else { want.l = [-0.12, STAGE_Y + 0.75, -2.6]; want.p = [-0.12, STAGE_Y + 2.1, 5.4]; }
        if (who !== closeUp.who) { closeUp.who = who; closeUp.cap.textContent = who >= 0 ? CLOSE_NAMES[who] : 'The three players'; }
        if (!closeUp.p || reduced()) { closeUp.p = want.p.slice(); closeUp.l = want.l.slice(); }
        else { const k = 1 - Math.exp(-dt * 4); for (let i = 0; i < 3; i++) { closeUp.p[i] += (want.p[i] - closeUp.p[i]) * k; closeUp.l[i] += (want.l[i] - closeUp.l[i]) * k; } }
        const cam = closeUp.cam;
        cam.position.set(closeUp.p[0], closeUp.p[1], closeUp.p[2]);
        cam.lookAt(closeUp.l[0], closeUp.l[1], closeUp.l[2]);
        // drawn straight onto the picture, inside its own rectangle (no second shadow pass: the shadows of this frame serve)
        const r = W.renderer, auto = r.autoClear, sh = r.shadowMap.autoUpdate, vy = ch - top - ih;
        r.setRenderTarget(null);
        r.autoClear = true; r.shadowMap.autoUpdate = false;
        r.setScissorTest(true); r.setScissor(ix, vy, iw, ih); r.setViewport(ix, vy, iw, ih);
        r.render(W.scene, cam);
        r.setScissorTest(false); r.setViewport(0, 0, cw, ch);
        r.autoClear = auto; r.shadowMap.autoUpdate = sh;
      }
      function cameraPhase() { return isDone() && sinceWin() >= 99 ? 'room' : isDone() && !(cine && cine.active) && view.winT ? 'room' : act() === 1 ? 'mime' : 'drum'; }
      function placeCamera(dt, now, snap) {
        const cam = W.camera, c = W.cam;
        let p, l;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else {
          const ph = cameraPhase();
          if (ph !== view.phase) view.phase = ph;
          c.dist += (c.tDist - c.dist) * Math.min(1, dt * 4);
          const s = shotFor(ph);
          p = s.p.slice(); l = s.l.slice();
          for (let i = 0; i < 3; i++) p[i] = l[i] + (p[i] - l[i]) * c.dist;
          // a verse done: the camera glances at the door, where the bolts just slid, and comes back before his count-in ends
          const pk = view.peekT ? (now - view.peekT) / 2800 : 1;
          if (pk >= 0 && pk < 1 && ph === 'drum') {
            const w = Math.sin(Math.PI * pk), dp = [DOOR_X + 0.4, 2.7, 1.9], dl = [DOOR_X, DOOR_Y + 1.1, BACK_Z];
            for (let i = 0; i < 3; i++) { p[i] += (dp[i] - p[i]) * w * 0.85; l[i] += (dl[i] - l[i]) * w * 0.85; }
          }
          if (!reduced()) { const t = now / 1000; p[0] += Math.sin(t * 0.17) * 0.04; p[1] += Math.sin(t * 0.21) * 0.025; }
        }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else {
          const k = 1 - Math.exp(-dt * 2.4);
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
        }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
      }

      // ---- Pointing: the hole under the pointer (exact: the drum she sees, then its own measure and row) ----
      function pick(e) {
        if (!W) return null;
        const T = W.T, c = el.canvas, r = c.getBoundingClientRect();
        W.ray.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), W.camera);
        const hit = W.ray.intersectObject(W.body, false)[0];
        if (!hit) return null;
        const lp = W.spin.worldToLocal(hit.point.clone());
        const m = Math.round((lp.x + 1.0) / BAND), ph = Math.atan2(lp.y, lp.z), rr = Math.round((ph - PHI0) / DPHI);
        if (m < 0 || m > 5 || rr < 0 || rr > 5) return null;
        if (Math.abs(lp.x - bandX(m)) > BAND * 0.47 || Math.abs(ph - rowPhi(rr)) > DPHI * 0.5) return null;
        return [m, rr || 0];   // never -0
      }
      const canPin = () => !playing && !isDone() && !(cine && cine.active) && (act() === 2 || !mime.busy);   // Act I's first loop answers "watch first"
      function bindPointer() {
        const c = el.canvas;
        if (!c || c.__orchPointer) return;
        c.__orchPointer = true;
        c.addEventListener('pointermove', (e) => {
          if (!W || e.pointerType === 'touch') return;
          const h = canPin() ? pick(e) : null;
          view.hover = h || [-1, -1];
          c.style.cursor = h ? 'pointer' : 'default';
        });
        c.addEventListener('pointerleave', () => { view.hover = [-1, -1]; });
        c.addEventListener('pointerdown', (e) => {
          if (!W) return;
          const h = canPin() ? pick(e) : null;
          // (11-12) Act II: a tap on the stage away from the drum's holes turns one measure, like the button (his tap, her tap)
          if (!h) { if (act() === 2 && !isDone() && (!playing || playing.hand) && (e.button == null || e.button === 0)) { if (pressTurn()) e.preventDefault(); } return; }
          e.preventDefault();
          cursor = { m: h[0], r: h[1] };
          view.hover = h;
          setPin(h[0], h[1]);
        });
        c.addEventListener('wheel', (e) => { if (!W || (el.howto && el.howto.contains(e.target))) return; e.preventDefault(); W.cam.tDist = clamp(W.cam.tDist * Math.exp(e.deltaY * 0.001), 0.72, 1.18); }, { passive: false });
      }
      function hoverFromPanel(m, r) { view.panelHover = [m, r]; }

      // ---- The labels over the scene: the measures over the drum, the bells' letters at both rims ----
      let marks = null;
      function buildMarks() {
        if (marks || !el.stage) return marks;
        const hud = el.stage.querySelector('.chasm3d-hud') || el.stage;
        const box = document.createElement('div');
        box.className = 'orch-marks'; box.setAttribute('aria-hidden', 'true');
        const mk = (cls, html) => { const s = document.createElement('span'); s.className = cls; s.innerHTML = html; box.appendChild(s); return s; };
        const cols = ROMAN.map((n) => mk('om-n om-col', n));
        const left = NOTES.map((n) => mk('om-n om-row', n)), right = NOTES.map((n) => mk('om-n om-row', n));
        const rimL = mk('om-rim', 'left rim'), rimR = mk('om-rim', 'right rim');
        hud.insertBefore(box, hud.firstChild);
        marks = { box, cols, left, right, rimL, rimR, v: null, on: null, hot: '' };
        return marks;
      }
      function placeMarks(on) {
        const m = buildMarks();
        if (!m) return;
        if (on !== m.on) { m.on = on; m.box.classList.toggle('is-on', on); }
        if (!on) return;
        const c = el.canvas, w = c.clientWidth, h = c.clientHeight, ox = c.offsetLeft, oy = c.offsetTop;
        const v = m.v || (m.v = new W.T.Vector3());
        W.drumRoot.updateMatrixWorld();
        const at = (x, y, z) => {
          v.set(x, y, z).applyMatrix4(W.drumRoot.matrixWorld).project(W.camera);
          return { x: ox + (v.x + 1) / 2 * w, y: oy + (1 - v.y) / 2 * h, ok: v.z < 1 && Math.abs(v.x) < 1.04 && Math.abs(v.y) < 1.04 };
        };
        const put = (node, p, shift) => {
          node.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) ' + (shift || 'translate(-50%,-50%)');
          node.style.visibility = p.ok ? '' : 'hidden';
        };
        // the plaques follow the size of the drum on the screen, within a size that stays easy to read
        const a = at(bandX(0), R, 0), b = at(bandX(5), R, 0);
        const cell = Math.hypot(b.x - a.x, b.y - a.y) / 5;
        // ...and never larger than the gap between two rows at the rims, so the six letters there stay apart on a phone
        let rowGap = Infinity;
        for (let r = 1; r < NOTES.length; r++) {
          const p0 = at(DL / 2 + 0.16, R * Math.sin(rowPhi(r - 1)), R * Math.cos(rowPhi(r - 1))), p1 = at(DL / 2 + 0.16, R * Math.sin(rowPhi(r)), R * Math.cos(rowPhi(r)));
          if (p0.ok && p1.ok) rowGap = Math.min(rowGap, Math.hypot(p1.x - p0.x, p1.y - p0.y));
        }
        m.box.style.setProperty('--om', Math.max(15, Math.min(30, cell * 0.36, rowGap * 1.05)).toFixed(1) + 'px');
        const topPh = rowPhi(5) + 0.5;
        m.cols.forEach((n, k) => put(n, at(bandX(k), (R + 0.06) * Math.sin(topPh), (R + 0.06) * Math.cos(topPh))));
        NOTES.forEach((n, r) => {
          const ph = rowPhi(r), y = R * Math.sin(ph), z = R * Math.cos(ph);
          put(m.left[r], at(-DL / 2 - 0.24, y, z), 'translate(-100%,-50%)');
          put(m.right[r], at(DL / 2 + 0.16, y, z + 0.02), 'translate(0,-50%)');
        });
        put(m.rimL, at(-DL / 2 - 0.1, (R + 0.04) * Math.sin(rowPhi(0) - 0.32), (R + 0.04) * Math.cos(rowPhi(0) - 0.32)), 'translate(-100%,0)');
        put(m.rimR, at(DL / 2 + 0.05, (R + 0.04) * Math.sin(rowPhi(0) - 0.32), (R + 0.04) * Math.cos(rowPhi(0) - 0.32)), 'translate(0,0)');
        // the measure and the bell under the pointer (or ringing) light up
        const ring = playing && playing.m >= 0 ? [playing.m, playing.song[playing.m]] : act() === 1 && mime.m >= 0 && mime.loops >= 1 && view.hover[0] < 0 && view.panelHover[0] < 0 ? [mime.m, -1] : view.hover[0] >= 0 ? view.hover : view.panelHover;
        const hot = ring.join();
        if (hot !== m.hot) {
          m.hot = hot;
          m.cols.forEach((n, k) => n.classList.toggle('is-hot', k === ring[0]));
          m.left.forEach((n, r) => n.classList.toggle('is-hot', r === ring[1]));
          m.right.forEach((n, r) => n.classList.toggle('is-hot', r === ring[1]));
        }
      }

      // ---- The crank's handle over the scene: a round button that lies on the brass wheel and follows it ----
      const HAND_SVG = '<svg viewBox="0 0 32 40" aria-hidden="true"><path d="M13 3.5a3 3 0 0 1 6 0V17l6.2 1.3A4.5 4.5 0 0 1 29 22.7V28c0 5.5-4 9.5-9.5 9.5h-2.2c-3 0-5.4-1.3-7.2-3.8L4.6 26.2a2.6 2.6 0 0 1 4-3.3L13 26.5z"/></svg>';
      function buildCrankUI() {
        if (crank.ui || !el.stage) return;
        const hud = el.stage.querySelector('.chasm3d-hud') || el.stage;
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'orch-crank'; btn.id = 'orchestra-crank'; btn.hidden = true;
        btn.innerHTML = '<svg class="orch-crank-arc" viewBox="0 0 100 100" aria-hidden="true"><path class="oc-arc" d="M50 4A46 46 0 1 1 10.2 27"/><path class="oc-head" d="M15.2 18.3 5 24.2l10.4 6z"/></svg>'
          + '<i class="orch-crank-ghost" aria-hidden="true"><b>' + HAND_SVG + '</b></i><span class="orch-crank-tag" aria-hidden="true"></span>';
        hud.appendChild(btn);
        btn.addEventListener('pointerdown', crankGrab);
        btn.addEventListener('pointermove', crankMove);
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => btn.addEventListener(ev, (e) => { if (e.pointerId === crank.pid) crankLetGo(); }));
        btn.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') crank.hover = true; });
        btn.addEventListener('pointerleave', () => { crank.hover = false; });
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
        btn.addEventListener('dragstart', (e) => e.preventDefault());
        btn.addEventListener('keydown', (e) => {
          const dir = e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
          if (!dir) return;
          e.preventDefault();
          crankKey(dir);
        });
        btn.addEventListener('click', (e) => e.preventDefault());
        crank.ui = { btn, tag: btn.querySelector('.orch-crank-tag'), x: -9, y: -9, s: -9, shown: null, busy: null, state: '', hint: false, cx: 0, cy: 0, r: 0 };
      }
      function placeCrankUI() {
        const u = crank.ui;
        if (!u || !W) return;
        const show = !(cine && cine.active) && !(el.howto && !el.howto.hidden) && act() >= 2;
        if (show !== u.shown) { u.shown = show; u.btn.hidden = !show; }
        if (!show) return;
        const c = el.canvas, w = c.clientWidth, h = c.clientHeight, v = W.tmpV, v2 = W.tmpV2, ck = W.crank;
        ck.wheel.getWorldPosition(v);
        v2.setFromMatrixColumn(W.camera.matrixWorld, 0).multiplyScalar(ck.r * ck.root.scale.x).add(v);
        v.project(W.camera); v2.project(W.camera);
        const x = c.offsetLeft + (v.x + 1) / 2 * w, y = c.offsetTop + (1 - v.y) / 2 * h, r = Math.abs(v2.x - v.x) / 2 * w;
        const size = Math.max(60, r * 2.9);   // the wheel and a margin round it: never under 44 px
        if (Math.abs(x - u.x) > 0.4 || Math.abs(y - u.y) > 0.4 || Math.abs(size - u.s) > 0.6) {
          u.x = x; u.y = y; u.s = size; u.r = r;
          u.btn.style.width = u.btn.style.height = size.toFixed(1) + 'px';
          u.btn.style.transform = 'translate(' + (x - size / 2).toFixed(1) + 'px,' + (y - size / 2).toFixed(1) + 'px)';
          u.btn.style.setProperty('--r', r.toFixed(1) + 'px');
        }
        const busy = !crankFree();
        if (busy !== u.busy) { u.busy = busy; u.btn.classList.toggle('is-busy', busy); }
        u.hint = u.btn.classList.contains('is-hint');
        const state = isDone() ? 'won' : performance.now() < tempo.countUntil ? 'count' : 'mine';
        if (state !== u.state) {
          u.state = state;
          u.btn.classList.toggle('is-won', state === 'won');
          u.tag.innerHTML = state === 'won' ? '<span>↻ the song in the mirror</span><span>↺ the old song</span>' : state === 'count' ? '<span>listen to his foot…</span>' : '<span>turn the crank</span>';
          u.btn.setAttribute('aria-label', state === 'won'
            ? 'The crank of the drum. Drag it round: clockwise the drum plays the song in the mirror, the other way the old song. Or press the right and left arrow keys, one measure at a time.'
            : 'The crank of the drum. Drag it round in a circle, clockwise, to turn the drum and play its six measures. Or press Enter, one measure at a time.');
        }
      }

      // ---- The frame ----
      function drawFrame(now, dt) {
        if (!W) return;
        const t = now / 1000, rm = reduced(), done = isDone();
        // the drum: one turn per measure while it plays, still otherwise
        if (W.spinT < 1) {
          W.spinT = Math.min(1, W.spinT + dt / (NOTE_S * 0.92));
          W.spinA = W.spinFrom + ease(W.spinT) * Math.PI * 2;
          if (W.spinT >= 1) W.spinA = 0;
        }
        crankUpdate(dt, now);
        tempoTick(now);
        const jam = view.jamT ? (now - view.jamT) / 1000 : 9;
        const byHand = crank.pos - Math.floor(crank.pos);   // her hand on the crank: the part of a turn the drum stands at
        W.spin.rotation.x = W.spinA + byHand * Math.PI * 2 + (jam < 0.5 && !rm ? Math.sin(jam * 60) * 0.02 * (1 - jam / 0.5) : 0);
        // the crank turns with the drum (clockwise as she sees it), and its grip glows under her hand
        const ck = W.crank, teach = !!(crank.ui && crank.ui.hint);
        ck.wheel.rotation.z = -W.spin.rotation.x - (jam < 0.5 && !rm ? Math.sin(jam * 60) * 0.05 * (1 - jam / 0.5) : 0);
        ck.lit += ((crank.held ? 1 : crank.hover && crankFree() ? 0.6 : teach ? 0.4 + (rm ? 0 : 0.2 * Math.sin(t * 3.2)) : 0) - ck.lit) * Math.min(1, dt * 10);
        ck.glow.material.opacity = 0.85 * ck.lit;
        ck.mat.emissive.setRGB(0.14 + 0.3 * ck.lit, 0.08 + 0.2 * ck.lit, 0.02 + 0.05 * ck.lit);
        const handDrive = !!(playing && playing.hand) || (done && !!crank.toy);
        if (handDrive) {   // the carriage stands over its measure while the pin plucks, and slides to the next as the turn ends
          const cm = Math.floor(crank.pos + 1e-6), cf = clamp((crank.pos - cm - 0.6) / 0.4, 0, 1);
          W.carX = bandX(clamp(cm + ease(cf), 0, 5));
        }
        W.gearGrp.rotation.x = W.spin.rotation.x;
        W.pinion.rotation.x = -W.spin.rotation.x * 2.3;
        W.keyG.rotation.x = W.pinion.rotation.x;
        // the carriage glides to the measure it reads; home to measure I when the drum rests
        const carTarget = playing || handDrive ? W.carX : bandX(0);
        W.sled.position.x += (carTarget - W.sled.position.x) * Math.min(1, dt * (rm ? 30 : handDrive ? 16 : 9));
        W.sledGlow.material.opacity = playing || handDrive ? 0.5 + 0.3 * Math.sin(t * 9) : 0;
        // the pins: slide to their new holes, flash as they are set or read
        W.pinsW.forEach((p) => {
          if (p.t < 1) p.t = Math.min(1, p.t + dt / 0.42);
          p.flash = Math.max(0, p.flash - dt * 1.6);
          placePin(p, now);
        });
        // the hole under the pointer (or the panel's cell under the finger)
        const hv = view.hover[0] >= 0 ? view.hover : view.panelHover;
        const showHv = hv[0] >= 0 && canPin();
        W.hoverRing.material.opacity += ((showHv ? 0.95 : 0) - W.hoverRing.material.opacity) * Math.min(1, dt * 14);
        W.ghostMat.opacity += ((showHv && pins[hv[0]] !== hv[1] ? 0.45 : 0) - W.ghostMat.opacity) * Math.min(1, dt * 14);
        if (showHv) {
          const ph = rowPhi(hv[1]);
          W.radial(hv[0], hv[1], 0.004, W.hoverRing.position); W.hoverRing.rotation.set(-ph, 0, 0);
          W.radial(hv[0], hv[1], 0.001, W.ghost.position); W.ghost.rotation.set(Math.PI / 2 - ph, 0, 0);
          const pulse = rm ? 1 : 1 + 0.12 * Math.sin(t * 7);
          W.hoverRing.scale.setScalar(pulse);
        }
        // the bells swing and glow when struck, their hammers flick
        W.bellsArr.forEach((b) => {
          const a = (now - b.t) / 1000;
          // the struck bell must be unmistakable: a wide swing (a gentler one with reduced motion), a bright halo that lingers
          b.pivot.rotation.x = a >= 0 && a < 2.2 ? Math.sin(a * 11) * (rm ? 0.18 : 0.5) * Math.exp(-a * 1.8) : 0;
          b.halo.material.opacity = a >= 0 && a < 2 ? Math.min(1, 1.2 * Math.exp(-a * 1.5)) : 0;
          b.halo.scale.setScalar(0.7 * b.s * (a >= 0 && a < 2 ? 1.35 + 0.45 * Math.exp(-a * 2) : 1));
          b.ham.rotation.z = a >= 0 && a < 0.35 ? Math.sin(a / 0.35 * Math.PI) * (rm ? 0.3 : 0.7) : 0;
        });
        // the bolts: each slides left out of its staple, with a glint, as its note rings true
        W.bolts.forEach((b, k) => {
          const want = boltsNow() > k ? 1 : 0;
          b.k += (want - b.k) * Math.min(1, dt * (rm ? 40 : want ? 7 : 4));
          b.g.position.x = b.x0 - 0.3 * b.k;
          const a = (now - b.t) / 1000;
          b.halo.material.opacity = a >= 0 && a < 1 ? 0.8 * Math.exp(-a * 3) : 0;
        });
        // the door, the room behind it, the drum's end and the note
        const e = sinceWin(now);
        const open = done ? (e >= 99 ? 1 : clamp((e - 7.2) / 2.4, 0, 1)) : 0;
        W.doorOpen = open;
        W.hinge.rotation.y = ease(open) * 1.75;
        W.roomLight.intensity = 1.2 * open;
        const cap0 = done ? (e >= 99 ? 1 : clamp((e - 12.3) / 1.4, 0, 1)) : 0, ec = ease(cap0);
        // Fragment IV rises out of the drawer in the drum's left end and hangs there, turning a little
        W.shard.visible = cap0 > 0.02;
        W.shard.position.set(-DL / 2 - 0.1 - 0.2 * ec, CY + 0.1 + 0.44 * ec + (rm ? 0 : 0.02 * Math.sin(t * 1.3)), CZ + 0.12 + 0.16 * ec);
        W.shard.rotation.y = -0.75 + (rm ? 0 : Math.sin(t * 0.7) * 0.2 * ec);
        W.shardGlow.position.copy(W.shard.position); W.shardGlow.position.z -= 0.05;
        W.shardGlow.material.opacity = (0.55 + (rm ? 0 : 0.15 * Math.sin(t * 2.2))) * ec;
        const cap = done ? (e >= 99 ? 1 : clamp((e - 12.3) / 1.4, 0, 1)) : 0;
        W.capOpen = cap;
        W.capHinge.rotation.z = -ease(cap) * 1.75;
        W.scroll.visible = cap > 0.05;
        W.scroll.position.x = -DL / 2 + 0.16 - 0.14 * ease(cap);
        W.noteGlow.material.opacity = 0.5 * cap * (rm ? 1 : 0.85 + 0.15 * Math.sin(t * 3));
        // the players: still until a measure rings (they lift their hands), and play in earnest once the door is won
        const sinceNote = (now - view.musician) / 1000;
        const song = done && view.songT ? (now - view.songT) / 1000 : (done ? 99 : -1);
        const playAmt = done ? (song >= 0 && song < 9 ? 1 : 0.15) : (sinceNote >= 0 && sinceNote < 1.2 ? 0.35 * (1 - sinceNote / 1.2) : 0);
        // under her hand they are geared to the crank: their arms go as fast as she turns, and rest when she stops
        const handAmt = rm ? 0 : crank.amt * (done ? 1 : 0.7), geared = handAmt > playAmt, live = Math.max(playAmt, handAmt);
        // a gesture (Act I: what the players remember; or the answer of a pin): one hand goes to its string, hole or bar
        // (the hand goes out in 0.3 s, stays on its string, hole or bar till 1.2 s, and comes back by 1.6 s: long enough to be read)
        const g = view.gesture, ga = g ? (now - g.t) / 1000 : 9, gOn = !!g && ga < GEST_S && !done;
        const gk = gOn ? (ga < 0.3 ? Math.sin(Math.PI / 2 * ga / 0.3) : ga < 1.2 ? 1 : Math.cos(Math.PI / 2 * clamp((ga - 1.2) / 0.4, 0, 1))) : 0;
        const gPt = W.gV || (W.gV = new W.T.Vector3()), hV = W.hV || (W.hV = new W.T.Vector3());
        let gArm = -1;
        if (gOn) {
          const gp = W.players[g.p];
          gp.marks[g.high ? 1 : 0].getWorldPosition(gPt);
          if (gp.kind === 'lute') gArm = 1;
          else { let best = 9; gp.arms.forEach((a, j) => { a.hand.getWorldPosition(hV); const d = hV.distanceTo(gPt); if (d < best) { best = d; gArm = j; } }); }
          W.gestGlow.position.copy(gPt);
          W.gestGlow.material.color.setHex(g.answer ? 0xd8ecff : 0xfff0b8);
          W.gestGlow.material.opacity = (rm ? 0.9 : 0.95 * gk);
          W.gestRing.position.copy(gPt); W.gestRing.lookAt(W.camera.position);
          const rk = rm ? 0.6 : (ga % 0.8) / 0.8;   // the ring of light goes out from the hand twice
          W.gestRing.scale.setScalar(1 + 1.6 * rk);
          W.gestRing.material.color.setHex(g.answer ? 0xd8ecff : 0xffe6a0);
          W.gestRing.material.opacity = 0.85 * (1 - rk);
        } else { W.gestGlow.material.opacity = 0; W.gestRing.material.opacity = 0; }
        // the lutenist's foot keeps the tempo of the verse (Act II): up before the tap, down on it
        const lute = W.players[0];
        if (lute.foot) {
          let lift = 0, hit = 0;
          if (act() === 2 && tempo.beat0) {
            const ph = (((now - tempo.beat0) / (per() * 1000)) % 1 + 1) % 1;
            lift = ph > 0.72 ? (ph - 0.72) / 0.28 : ph < 0.1 ? 1 - ph / 0.1 : 0;
            hit = now >= tempo.beat0 && ph < 0.18 ? 1 - ph / 0.18 : 0;
          }
          lute.foot.rotation.x = rm ? 0 : -0.55 * ease(clamp(lift, 0, 1));
          lute.foot.getWorldPosition(W.footGlow.position);
          W.footGlow.material.opacity = 0.85 * hit;
          W.footGlow.scale.setScalar(0.22 + 0.2 * hit);
        }
        W.players.forEach((pl, i) => {
          const k = rm ? 0 : live, ph = (geared ? crank.travel * Math.PI * 2 * (pl.kind === 'dulcimer' ? 3 : pl.kind === 'lute' ? 2 : 1) : t * (pl.kind === 'dulcimer' ? 9 : pl.kind === 'lute' ? 7 : 4)) + i;
          pl.arms.forEach((a, j) => {
            const base = j === 0 ? pl.pose.l : pl.pose.r;
            let ox = 0, oz = 0, oe = 0;
            if (pl.kind === 'lute') { if (j === 1) { ox = Math.sin(ph) * 0.18 * k; oe = Math.sin(ph + 0.6) * 0.15 * k; } else oe = Math.sin(ph * 0.5) * 0.06 * k; }
            else if (pl.kind === 'pipe') { oe = Math.sin(ph * 1.7 + j) * 0.05 * k; }
            else { ox = Math.max(0, Math.sin(ph + j * Math.PI)) * 0.35 * k; oe = Math.max(0, Math.sin(ph + j * Math.PI)) * 0.2 * k; }
            if (gOn && i === g.p && j === gArm && !rm) { ox -= 0.38 * gk; oe -= 0.3 * gk; }
            a.sh.rotation.x = base[0] + ox; a.sh.rotation.z = base[1] * a.sd * -1 * -1 + oz; a.el.rotation.x = base[2] + oe;
          });
          pl.head.rotation.x = rm ? 0 : Math.sin(t * 1.6 + i) * 0.06 * live - (done && song >= 0 && song < 1 ? 0.25 * (1 - song) : 0);
          pl.head.rotation.y = rm ? 0 : Math.sin(t * 0.8 + i * 2) * 0.08 * live;
          pl.torso.rotation.z = rm ? 0 : Math.sin(t * 2.0 + i) * 0.03 * live;
        });
        // the lent quill: it grows into the lutenist's hand, glints as he plucks, and goes back to the satchel after a few seconds
        if (W.quill) {
          const q = view.quillT ? (now - view.quillT) / 1000 : -1, on = q >= 0 && q < QUILL_HOLD_S;
          W.quill.visible = on;
          if (on) {
            const k = rm ? 1 : Math.min(ease(clamp(q / 0.6, 0, 1)), ease(clamp((QUILL_HOLD_S - q) / 0.6, 0, 1)));
            W.quill.scale.setScalar(Math.max(0.001, k));
            const pl = [1.1, QUILL_RING_MS / 1000].reduce((v, at) => Math.max(v, q >= at && q < at + 1 ? 1 - (q - at) : 0), 0);
            W.quillGlow.material.opacity = k * (0.25 + 0.6 * pl + (rm ? 0 : 0.08 * Math.sin(t * 3)));
          }
        }
        // Hermes at the key: he turns it as the drum plays
        if (W.hermes) {
          const h = W.hermes;
          const want = faceYaw(ck.root.position.x - 0.25 - h.position.x, ck.root.position.z + 0.2 - h.position.z);
          h.rotation.y += shortTurn(h.rotation.y, want) * Math.min(1, dt * 3);
          const lp = new W.T.Vector3(0.35, 1.2, -0.25).applyMatrix4(h.matrixWorld);
          W.hermesLight.position.copy(lp);
        }
        if (W.aurelia) {
          const a = W.aurelia;
          const look = done && e > 6 && e < 12 ? [DOOR_X, BACK_Z] : [0, CZ];
          const want = faceYaw(look[0] - a.position.x, look[1] - a.position.z);
          let d = want - a.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
          a.rotation.y += d * Math.min(1, dt * 2.5);
          if (a.userData.update) a.userData.update(t);
          if (a.userData.lampAt) a.userData.lampAt.getWorldPosition(W.lampLight.position);
        }
        // candles breathe
        if (!rm) {
          const sk = (view.streak || 0) / 12;
          W.footFlames.forEach((f) => { f.material.opacity = 0.78 + 0.18 * Math.sin(t * 9 + f.userData.ph) * Math.sin(t * 3.7 + f.userData.ph); f.scale.set(0.09 * (1 + 0.8 * sk), 0.16 * (1 + 1.2 * sk), 1); });
          W.chFlames.forEach((f) => { f.material.opacity = 0.8 + 0.15 * Math.sin(t * 8 + f.userData.ph); });
          W.sconceFlames.forEach((f) => { f.material.opacity = 0.8 + 0.15 * Math.sin(t * 7 + f.userData.ph) * Math.sin(t * 2.9); });
          W.chand.intensity = 1.75 + 0.1 * Math.sin(t * 6.1) * Math.sin(t * 2.3);
          W.foot.intensity = 1.05 + 0.1 * Math.sin(t * 7.3);
        }
        if (W.shafts) W.shafts.update(t);
        // dust in the light of the chandelier
        if (W.dust && !rm) {
          W.dustAcc += dt * (W.lowPower ? 5 : 10);
          const n = Math.floor(W.dustAcc); W.dustAcc -= n;
          for (let i = 0; i < n; i++) {
            const x = (Math.random() - 0.5) * 5, z = CZ + (Math.random() - 0.6) * 3.5;
            W.dust.emit({ x, y: 0.5 + Math.random() * 3.4, z }, 1, { color: 0xf0dcc0, size: [0.01, 0.026], speed: [0, 0.03], up: [-0.01, 0.02], gravity: 0, drag: 0.2, life: [3, 6], alpha: 0.32, fadeIn: 0.6, spread: 0.05 });
          }
        }
        if (W.fx) W.fx.frame(dt, W.camera);
        if (W.dust) W.dust.update(dt, W.camera, W.renderer);
        placeCamera(dt, now, false);
        placeMarks(!(cine && cine.active) && !done && !(el.howto && !el.howto.hidden));
        placeCrankUI();
        if (W.fx) W.fx.render(W.scene, W.camera, dt); else W.renderer.render(W.scene, W.camera);
        drawCloseUp(now, dt);
        if (W.adapt) W.adapt(dt); else if (P.fitSpeed) W.adapt = P.fitSpeed(W.renderer);
      }
      function frame(ts) {
        if (!W || modal.style.display === 'none') return;
        const dt = lastT ? Math.min(0.1, (ts - lastT) / 1000) : 0.016;   // real time down to 10 fps (springs below are substepped)
        lastT = ts;
        drawFrame(ts, dt);
        raf = requestAnimationFrame(frame);
      }
      function fit() {
        if (!W || !el.stage) return;
        const w = el.stage.clientWidth || 800, h = el.stage.clientHeight || 450;
        W.renderer.setSize(w, h, false);
        W.camera.aspect = w / Math.max(1, h);
        W.camera.updateProjectionMatrix();
        layCrank();
      }
      // a wide screen has room beside the drum; a tall one only below it, where a finger can go round the wheel without leaving the glass
      function layCrank() {
        const ck = W.crank, asp = W.camera.aspect || 1.6, tall = tallView(asp);
        ck.tall.visible = tall; ck.wide.visible = !tall;
        ck.root.scale.setScalar(tall ? 1.15 : 1);
        if (!tall) ck.root.position.set(DL / 2 + 0.71, CY, CZ);
        else {
          // the spot on the flagstones where the wheel shows whole, low in the picture and right of its middle, for this shape of screen
          const s = shotFor('drum'), tv = Math.tan(W.camera.fov * Math.PI / 360), y0 = 0.39;
          const fy = s.l[1] - s.p[1], fz = s.l[2] - s.p[2], n = Math.hypot(fy, fz), f = [fy / n, fz / n], u = [-f[1], f[0]];
          const k = -0.77 * tv, dy = y0 + 0.134 - s.p[1];             // the hub stands 0.134 above the gear case and 0.318 in front of it
          const dz = dy * (k * f[0] - u[0]) / (u[1] - k * f[1]), depth = dy * f[0] + dz * f[1];
          ck.root.position.set(s.p[0] + 0.44 * depth * tv * asp, y0, s.p[2] + dz - 0.318);
          const len = Math.max(0.2, (ck.root.position.z - (CZ + 0.3)) / 1.15);   // the shaft runs back to the works under the comb
          ck.shaft.scale.z = len; ck.shaft.position.z = -len / 2; ck.shaftEnd.position.z = -len;
        }
        if (crank.ui) crank.ui.btn.classList.toggle('is-tall', tall);
      }

      // ---- Open / close ----
      const pause = () => (window.EclipseStagePause ? window.EclipseStagePause.remaining(NODE) : 0);
      const sealFace = () => (window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(NODE) : '');
      const stageBefore = () => (window.EclipseStagePause && window.EclipseStagePause.before ? window.EclipseStagePause.before(NODE) : null);
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get('order_whispering_gallery_completed') === 'true' && !stageBefore() && !pause() && !sealFace();
      }
      // ---- How to play ----
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const count = $('orchestra3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of 4';
        const dots = $('orchestra3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-orchestra-howto-next'); if (next) next.textContent = howtoPage === 3 ? 'Begin' : 'Next →';
      }
      const focusTarget = () => (isDone() ? el.done : act() === 2 ? cellAt(cursor.m, cursor.r) : el.drum ? cellAt(0, 2) : null);
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
        setTimeout(() => crankTeach(false), 700);
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-orchestra-howto-back'), hn = $('btn-orchestra-howto-next'), hs = $('btn-orchestra-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= 3) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      let returnFocusTo = null, scrollLockY = 0, flatTimer = 0;
      function lockHubScroll(on) {
        const root = document.documentElement, body = document.body;
        if (!root || !body) return;
        if (on) {
          scrollLockY = window.scrollY || window.pageYOffset || 0;
          root.classList.add('game-open');
          body.style.overflow = 'hidden'; body.style.position = 'fixed'; body.style.top = '-' + scrollLockY + 'px';
          body.style.left = '0'; body.style.right = '0'; body.style.width = '100%';
        } else {
          body.style.overflow = ''; body.style.position = ''; body.style.top = ''; body.style.left = ''; body.style.right = ''; body.style.width = '';
          window.scrollTo(0, scrollLockY || 0);
        }
      }
      function stopHubScroll(e) {
        // the reward card may scroll (it is taller than the screen on a laptop); the stage and the map behind must not
        if (e.target.closest && e.target.closest('.chasm3d-reward')) return;
        const panel = el.dispatch && el.dispatch.closest('.chasm3d-panel');
        if (panel && panel.contains(e.target) && (panel.scrollHeight > panel.clientHeight + 1 || panel.parentElement.scrollHeight > panel.parentElement.clientHeight + 1)) return;
        if (el.howto && el.howto.contains(e.target)) return;
        e.preventDefault();
      }
      function openModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(NODE) : '';
          if (get('order_whispering_gallery_completed') !== 'true') toast('✦ THE DOOR IS SHUT ✦ The Automaton Orchestra opens after the Whispering Gallery (Station 22).');
          else if (wait) toast('The candles of Tower III are still burning down. The Automaton Orchestra opens in ' + wait + '.');
          else toast('The door of the Automaton Orchestra opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(NODE) : 'the page “The Automaton Orchestra”') + ': scan it with your camera.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        buildGrid();
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        if (!W && el.canvas) W = buildWorld();
        if (W) { bindPointer(); buildCrankUI(); }
        if (W && !cine && el.stage && P && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => { if (sh.line) subtitle(sh.line, sh.dur + 30); if (i === 0 && !isDone()) cue('whoosh', { dur: 1.8 }); }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__orchFit) { el.stage.__orchFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        clearPlay(); playing = null;
        crankLetGo(true);
        Object.assign(crank, { pos: 0, want: 0, vel: 0, amt: 0, idle: 0, lockUntil: 0, toy: null, hover: false });
        if (crank.ui) crank.ui.btn.classList.remove('is-teach', 'is-hint');
        view.pinsIn = false; view.gesture = null; view.saidVerse = false;
        quillClear(); quillAsked = false; quillRing = quillOn(); view.quillT = 0;
        pins = loadPins();
        mimeStop(); mime.said = {};
        Object.assign(tempo, { beat0: 0, beatN: -1, countUntil: 0, verseMisses: 0, offered: false, lastWord: '' });
        if (el.tempo) el.tempo.classList.remove('is-offer');
        view.snapNext = true; view.phase = ''; view.winT = 0; view.songT = 0; view.hover = [-1, -1]; view.panelHover = [-1, -1];
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        if (W) { W.cam.p = null; W.cam.dist = W.cam.tDist = 1; W.spinT = 1; W.spinA = 0; }
        if (el.fade) el.fade.classList.remove('is-on');
        if (el.speaker && window.EclipseMirrorSpeaker) { try { window.EclipseMirrorSpeaker.render(NODE, el.speaker); } catch (e) {} }
        paintBolts(boltsNow());
        paintScore(isDone() ? 'In the mirror' : '', isDone() ? MIRROR.map((r) => NOTES[r]) : [], isDone() ? MIRROR.map(() => 'ok') : null);
        if (isDone()) {
          applyVictory();
          try { if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('note2'); } catch (e) {}
          say("We rested an hour in the music room, Silvia. Aurelia sat beside the lutenist and hummed his song to him under her breath, as if he could still hear it.");
        } else if (act() === 2) {
          say(verse() ? 'Back at the crank, Silvia. ' + (2 * verse()) + ' bolts are still drawn. The lutenist is tapping already: the next verse, at his pace.'
            : "The drum is waiting, Silvia, and the lutenist is tapping his foot. Set the pins for the song in the mirror, then turn the crank with him: one turn for every tap.");
          startTempo(verse());
        } else {
          say(mimeRight().length ? 'The players are at it again, Silvia, miming their song. ' + mimeRight().length + ' of its pins still stand. Watch them once through, then pin the rest as it comes round.'
            : "Silvia, the stair ended in a music room. Three clockwork players sit on a little stage, a lute, a flute and a dulcimer, all pearwood and brass. Under the boards lies a bronze drum, and the raiders pulled out every pin and scrubbed it clean. We found the pins in a sack by the back door. But look: the players remember. They are miming their old song with empty hands. Watch them, and tell me where each pin goes.");
          mimeStart();
          if (!mimeRight().length) setTimeout(() => talk({ who: 'Aurelia', text: 'They play from memory, Hermes, like old dancers. Watch the hands, not the faces.' }, 's23-act1'), 5200);
        }
        render();
        syncWorld();
        setTimeout(mood, 700);   // the bed starts on its next poll (600 ms) and resets the intensity
        const finishOpen = () => {
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          setTimeout(() => crankTeach(false), 3400);   // once the curtain of the room has parted
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (W) raf = requestAnimationFrame(frame);
        else { clearInterval(flatTimer); let last = performance.now(); flatTimer = setInterval(() => { const n = performance.now(); crankUpdate(Math.min(0.1, (n - last) / 1000), n); tempoTick(n); last = n; }, 33); }
        if (W && cine && !reduced() && !isDone() && !heard() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          cine.start(openingShots(), finishOpen);
        } else finishOpen();
      }
      function closeModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        clearPlay(); playing = null;
        quillClear();
        mimeStop(); clearInterval(flatTimer);
        crankLetGo(true);
        clearTimeout(crankTeach.t);
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        songTimers.forEach(clearTimeout); songTimers = [];
        clearTimeout(rewardTimer);
        if (isDone()) grantGlyph();
        if (reward) reward.hide(true);
        if (el.fade) el.fade.classList.remove('is-on');
        const amb = window.EclipseAmbience;
        if (amb && amb.hush) amb.hush(false);
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
        setTimeout(() => { modal.style.display = 'none'; modal.classList.remove('closing'); lockHubScroll(false); }, 220);
        if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) returnFocusTo.focus();
        returnFocusTo = null;
        if (justSet) { justSet = false; showMirror(); }
      }
      // Path III on the Quest Map, with Fragment IV flashing into its place
      function showMirror() {
        if (document.documentElement.dataset.mapPath !== 'stage' && typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
        else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
        const wrap = document.getElementById('stage-map-canvas-wrap');
        if (wrap && wrap.offsetParent) setTimeout(() => wrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
      }
      window.openAutomatonOrchestraModal = openModal;
      window.closeAutomatonOrchestraModal = closeModal;
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.STAGE_OPENERS[NODE] = openModal;
      if (el.close) el.close.addEventListener('click', closeModal);
      if (el.done) el.done.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        closeModal();
      }, true);

      // ---- The card of the room on the Quest Map ----
      window.STAGE_CARDS = window.STAGE_CARDS || {};
      window.STAGE_CARDS[NODE] = () => {
        const thumb = './assets/thumbnails/automaton_orchestra_preview.webp';
        if (isDone()) {
          return {
            badge: 'STATION 23 // FRAGMENT IV',
            status: 'THE ORCHESTRA PLAYS ✓',
            statusClass: 'status-done-badge',
            phase: 'done',
            title: 'The Automaton Orchestra',
            thumb,
            lore: 'Silvia restored the hidden melody of the bronze drum until the clockwork musicians played in concert, releasing the fourth shard.',
            rewardsTitle: 'REWARDS EARNED',
            rewards: [
              { icon: '🪞', label: 'Fragment IV', desc: 'Fourth piece of the mirror' },
              { icon: '🗝', label: 'The Lutenist’s Key', desc: 'Winding key of the orchestra' }
            ],
            btnText: 'Revisit the music room ➔',
            action: openModal,
            hideReturnBtn: true
          };
        }
        return {
          badge: 'STATION 23 // STAGE PATH',
          status: 'THE MUSIC ROOM IS OPEN ✦',
          statusClass: 'status-live-badge',
          phase: 'open',
          title: 'The Automaton Orchestra',
          thumb,
          lore: 'Three antique pearwood-and-brass musicians sit frozen in a velvet alcove beside a silent bronze music drum. Enter the music room and wake the orchestra.',
          rewards: [],
          btnText: '✦ ENTER THE MUSIC ROOM ➔',
          action: openModal,
          hideReturnBtn: true
        };
      };

      // For the smoke tests: the pins, a way to set them and to turn the drum without the mouse, and the songs
      window.__orchestra = {
        pins: () => pins.slice(), setPin, listen: () => turnDrum('old'), reset: resetPins,
        playing: () => !!playing, heard, done: isDone, original: ORIGINAL.slice(), mirror: MIRROR.slice(), notes: NOTES.slice(),
        bolts: boltsNow, act, verse, noTempo, misses: missCount, practiced: (on) => { if (on != null) view.practiced = !!on; return !!view.practiced; },
        // Act I: the players' loop, the measure under the carriage, and the gesture now (player 0 lute, 1 flute, 2 dulcimer; high)
        mime: () => ({ m: mime.m, loops: mime.loops, open: openMeasure(), busy: mime.busy, right: mimeRight(), clock: +mime.clock.toFixed(2),
          gesture: view.gesture && performance.now() - view.gesture.t < GEST_S * 1000 ? { p: view.gesture.p, high: view.gesture.high, answer: view.gesture.answer } : null }),
        skipWatch: () => { if (act() === 1) { mime.clock = Math.max(mime.clock, MIME_LOOP - 0.05); } },
        solveMime: () => { if (act() !== 1) return act(); set(KEYS.mime, JSON.stringify([0, 1, 2, 3, 4, 5])); mimeDone(); return act(); },
        // Act II: the lutenist's tempo (seconds a turn, tolerance), the count-in, and a measure turned as by the key
        tempo: () => ({ per: per(), tol: TOL[Math.min(2, verse())], counting: performance.now() < tempo.countUntil, countLeft: Math.max(0, tempo.countUntil - performance.now()),
          beat0: tempo.beat0, now: performance.now(), ratio: +tempo.ratio.toFixed(2), word: tempo.lastWord, turn: playing && playing.hand ? playing.turn : -1 }),
        step: () => { if (!crankFree()) return false; crankKey(1); return true; },
        solveVerse: () => { if (act() !== 2 || isDone() || playing) return false; set(KEYS.pins, JSON.stringify(MIRROR)); pins = MIRROR.slice(); verseDone({ v: verse() }); return verse(); },
        // where the hand of player p goes for its low (false) or high (true) bell, in the room (metres)
        markAt: (pp, high) => { if (!W) return null; const v = W.players[pp].marks[high ? 1 : 0].getWorldPosition(new W.T.Vector3()); return [v.x, v.y, v.z]; },
        // the lent quill (the satchel's gilded feather): its state, the gold ring on the drum, and the quill in the lutenist's hand
        quill: () => { const c = cellAt(0, MIRROR[0]); return { state: get(KEYS.feather) || '', used: quillOn(), ring: !!(c && c.classList.contains('is-quill')), inHand: !!(W && W.quill && W.quill.visible) }; },
        gfx: () => W,
        camShots: () => ({ open: openingShots(), close: closingShots(), phases: { drum: shotFor('drum'), room: shotFor('room') } }),
        // the crank: where its wheel and its grip lie on the screen (for real pointer events), and how far the drum has turned
        crank: () => {
          const u = crank.ui;
          if (!u || !W || u.btn.hidden) return null;
          const b = u.btn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, a = (crank.pos - Math.floor(crank.pos)) * Math.PI * 2 - Math.PI / 2;
          return { x, y, r: u.r, size: b.width, gripX: x + Math.cos(a) * u.r, gripY: y + Math.sin(a) * u.r, pos: +crank.pos.toFixed(3), held: crank.held, free: crankFree(),
            seen: get(GESTURE_KEY) === 'seen', hint: u.btn.classList.contains('is-hint'), teach: u.btn.classList.contains('is-teach'), tall: tallView(W.camera.aspect),
            hand: !!(playing && playing.hand), mode: playing ? playing.mode : '', toy: crank.toy ? { dir: crank.toy.dir, letters: crank.toy.letters.slice() } : null };
        },
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        world: () => {
          if (!W) return { gl: false };
          const r2 = (v) => +v.toFixed(2);
          return {
            gl: true, phase: view.phase, post: !!(W.fx && W.fx.post),
            pins: W.pinsW.map((p) => p.to.slice()), door: r2(W.doorOpen), cap: r2(W.capOpen), note: W.scroll.visible,
            bolts: W.bolts.map((b) => r2(b.k)), hermes: !!W.hermes, aurelia: !!W.aurelia, players: W.players.length
          };
        },
        // where a 3D point (of the room, or of hole m,r of the drum) lies on the screen, for the smoke to click it
        screenOf: (x, y, z) => {
          if (!W) return null;
          W.camera.updateMatrixWorld();
          const v = new W.T.Vector3(x, y, z).project(W.camera), r = el.stage.getBoundingClientRect();
          return [Math.round(r.left + (v.x + 1) / 2 * r.width), Math.round(r.top + (1 - v.y) / 2 * r.height)];
        },
        holeAt: (m, r) => { if (!W) return null; W.drumRoot.updateMatrixWorld(); const v = W.radial(m, r, 0.0, new W.T.Vector3()); W.spin.localToWorld(v); return [v.x, v.y, v.z]; },
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        settle: () => { view.winT = 0; view.snapNext = true; syncWorld(); crank.pos = crank.want = 0; if (W) { W.cam.p = null; W.spinT = 1; W.spinA = 0; } }
      };
    })();
