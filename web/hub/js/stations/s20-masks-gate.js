
    // =========================================================================
    // STATION 20 · THE GATE OF A THOUSAND MASKS (Tower III, Stage Path · node 40)
    // Part I (journal + hall): Sheet 19B (already printed) draws twelve masks without letters; six are true and six hide a flaw
    // (a tear, a crack, a feather, a crack, an odd eye, a tassel: masks 2, 4, 5, 8, 10, 11 in reading order). In the hall the same
    // twelve hang as plain great masks in the middle of the wall, a letter on each forehead: the true ones spell SILVER, the
    // liars GOLDEN. 'Trust only what is reflected true.' The faces are only on the page, the letters only in the hall.
    // Part II (web only), The Missing Halves: three masks carved on one side only. Silvia draws the other
    // half, as a mirror would show it. The drawing is held to the mirror: it must cover every carved line
    // (coverage) without wandering off them (precision). After three tries the Mirror Speaker shows a guide.
    // Reward: Fragment I of the mirror of Tower III (the Living Mirror of Path III sets it).
    // =========================================================================
    (function initMasksGate() {
      const modal = document.getElementById('modal-masks-gate');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const HOWTO_KEY = 'order_masks_howto', CINE_INTRO = 'order_masks_cine_intro', CINE_OUTRO = 'order_masks_cine_outro';
      let lastScratch = 0;   // the pen's whisper on the glass, at most every 160 ms
      const scratch = () => { const t = performance.now(); if (t - lastScratch >= 160) { lastScratch = t; cue('step'); } };
      const KEYS = {
        awake: 'order_masks_gate_awake',
        done: 'order_masks_gate_completed',
        fails: 'order_masks_key_fails',
        hint: 'order_masks_hint',
        carved: 'order_masks_carved',
        drawFails: 'order_masks_draw_fails',
        drawHint: 'order_masks_draw_hint',
        misses: 'order_masks_draw_misses',     // every time a half held to the mirror did not close the face (all three masks)
        helped: 'order_masks_speaker_carved',  // halves the Mirror Speaker carved for her
        feather: 'order_masks_feather'         // the Gilded Feather: '' not asked yet, 'pen' in Hermes's hand, 'declined', 'spent' (the gate is open)
      };
      const WORD = 'SILVER', TRAP = 'GOLDEN';
      // the twelve great masks of the wall, in the order of the page (4 across, 3 down): true ones carry SILVER, liars GOLDEN
      const GREAT = ['S', 'G', 'I', 'O', 'L', 'L', 'V', 'D', 'E', 'E', 'N', 'R'];
      const NODE = 40;

      // ---- The masks: right halves in mask units (x ≥ 0 from the axis, y down from the centre) ----
      const W = 300, H = 380, AX = 150, CY = 196;
      function smooth(pts, n) {
        // Catmull-Rom through the control points, n samples per span
        const out = [], P = [pts[0]].concat(pts, [pts[pts.length - 1]]);
        for (let i = 1; i < P.length - 2; i++) {
          for (let k = 0; k < n; k++) {
            const t = k / n, t2 = t * t, t3 = t2 * t;
            out.push([0, 1].map((j) => 0.5 * (2 * P[i][j] + (-P[i - 1][j] + P[i + 1][j]) * t + (2 * P[i - 1][j] - 5 * P[i][j] + 4 * P[i + 1][j] - P[i + 2][j]) * t2 + (-P[i - 1][j] + 3 * P[i][j] - 3 * P[i + 1][j] + P[i + 2][j]) * t3)));
          }
        }
        out.push(pts[pts.length - 1]);
        return out;
      }
      const almond = (cx, cy, w, h) => {
        const pts = [];
        for (let i = 0; i <= 16; i++) pts.push([cx - w / 2 + w * i / 16, cy - h * 0.62 * Math.sin(Math.PI * i / 16)]);
        for (let i = 1; i <= 16; i++) pts.push([cx + w / 2 - w * i / 16, cy + h * 0.45 * Math.sin(Math.PI * i / 16)]);
        return pts;
      };
      const arc = (x0, x1, y, lift) => Array.from({ length: 15 }, (_, i) => [x0 + (x1 - x0) * i / 14, y - lift * Math.sin(Math.PI * i / 14)]);
      const VOLTO = smooth([[0, -150], [44, -147], [82, -133], [106, -106], [114, -64], [112, -17], [106, 27], [93, 70], [72, 106], [44, 131], [19, 145], [0, 149]], 5);
      const MOON = Array.from({ length: 31 }, (_, i) => [118 * Math.sin(Math.PI * i / 30), -140 * Math.cos(Math.PI * i / 30)]);
      const MASKS = [
        { name: 'the plain mask', strokes: [VOLTO, almond(44, -32, 50, 22), arc(14, 78, -58, 10)] },
        { name: 'the weeping mask', strokes: [VOLTO, almond(44, -32, 50, 22), arc(14, 78, -58, 10),
          [[0, 72], [9, 68], [18, 70], [38, 77]], [[38, 77], [22, 87], [0, 90]],
          [[48, 0], [54, 16], [56, 28], [48, 37], [40, 28], [42, 16], [48, 0]]] },
        { name: 'the feathered mask', strokes: [MOON, almond(42, -30, 48, 22), arc(12, 74, -56, 12),
          [[0, 74], [10, 70], [20, 72], [36, 78]], [[36, 78], [20, 88], [0, 91]],
          [[64, 26], [76, 44], [64, 62], [52, 44], [64, 26]],
          smooth([[58, -134], [74, -156], [96, -168], [124, -170]], 4),
          smooth([[58, -134], [86, -146], [112, -156], [124, -170]], 4)] }
      ];
      const TOL = 15;              // how far from a carved line the mirror forgives (mask units)
      const NEED_COVER = 0.72;     // share of the carved half the drawing must reach
      const NEED_EACH = 0.45;      // ... and of every single line (no missing eye)
      const NEED_PRECISE = 0.7;    // share of the drawing that must lie on a carved line

      const el = {
        close: $('btn-close-masks'), wordCard: $('masks-word-card'), keyInput: $('masks-key-input'), speak: $('btn-masks-speak'),
        keyFeedback: $('masks-key-feedback'), game: $('masks-draw-game'), inner: document.querySelector('#masks-draw-game .monolith-game-inner'),
        canvas: $('masks-canvas'), count: $('masks-draw-count'), lead: $('masks-draw-lead'), undo: $('btn-masks-undo'), clear: $('btn-masks-clear'),
        hold: $('btn-masks-hold'), helpRow: $('masks-help-row'), finish: $('btn-masks-finish'), drawFeedback: $('masks-draw-feedback'),
        hint: $('masks-hint'), victory: $('masks-victory'), fragment: $('masks-fragment-svg'),
        rewardBtn: $('btn-masks-reward'), dispatch: $('masks-dispatch-text'),
        stage: $('masks3d-stage'), stage3d: $('masks3d-canvas'), subtitle: $('masks3d-subtitle'), fade: $('masks3d-fade'),
        status: $('masks3d-status'), howto: $('masks3d-howto'), help: $('btn-masks-howto'), glass: $('masks3d-glass')
      };

      const isAwake = () => get(KEYS.awake) === 'true';
      const isDone = () => get(KEYS.done) === 'true';
      const carved = () => (isDone() ? MASKS.length : Math.max(0, Math.min(MASKS.length, parseInt(get(KEYS.carved) || '0', 10) || 0)));
      const drawFails = () => parseInt(get(KEYS.drawFails) || '0', 10) || 0;
      // Hints climb three levels (hub/js/hint-ladder.js); level 2 is the older help of each part
      const hints = window.EclipseHints;
      const wordHints = hints.define({
        id: 's20-word', station: 'Station 20', title: 'the word of the gate', group: 'stage',
        anchor: el.keyFeedback, solved: isAwake, legacyKey: KEYS.hint,
        texts: [
          'The page gives you the rule, Silvia: some masks are cast in perfect symmetry, others hide a flaw, and you must trust only what is reflected true. In the middle of the wall the same twelve masks hang in the same order as on the page, each with a letter on its forehead.',
          'I wrote down how to catch a mask that lies. It is in Ask Hermes: "How do I find the true masks on the page “The Gate of a Thousand Masks”?"',
          'Let us do the first two together. Top left on the page: the laurel crown, both eyes and both sides alike. It is true, so the letter of the first great mask on the wall is the first of the word. The one beside it weeps from one eye only: it lies, so leave its letter out. Go on from the third mask, row by row.'
        ]
      });
      const halfHints = hints.define({
        id: 's20-halves', station: 'Station 20', title: 'the missing halves', group: 'stage',
        anchor: el.drawFeedback, solved: isDone, active: isAwake, legacyKey: KEYS.drawHint,
        texts: [
          'Do not copy the gold half as it is: the mirror turns it round. A curve that bends left on the gold side bends right on yours.',
          'The Mirror Speaker has breathed on the glass: a faint guide shows where the lines go. If your hand will not obey, she can carve the half for you.',
          'Start with the outline alone. Put your finger where the gold edge meets the dotted line at the top and go down on your side, always as far from the line as the gold edge is on its own. Then the eye, at the same height as the gold one. Then the brow.'
        ]
      });
      const guideShown = () => halfHints.level() >= 2;
      let strokes = [];       // Silvia's lines for the current mask, in mask units
      let current = null;     // the line being drawn
      let revealed = false;   // the current mask has just been carved true (shown for a moment)
      let justSet = false;    // Fragment I has just been won and the mirror has not shown it yet
      let revealIdx = -1;     // the mask being shown whole during a reveal (the saved count has already moved on)
      let activePointer = null; // the finger or mouse drawing now, or 'keys' for the keyboard pen
      let pen = null;           // where the keyboard pen stands, in mask units
      const maskIdx = () => Math.min(carved(), MASKS.length - 1);
      const shownIdx = () => (revealed && revealIdx >= 0 ? revealIdx : maskIdx());

      function say(text) { if (el.dispatch) el.dispatch.textContent = '"' + text + '"'; }
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }
      function feedback(node, text, kind) {
        if (!node) return;
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      const letters = (s) => String(s || '').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();

      // ---- Geometry: sample lines every few units, measure distances ----
      function resample(pts, step) {
        const out = [];
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
          const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
          for (let k = 0; k < n; k++) out.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]);
        }
        if (pts.length) out.push(pts[pts.length - 1]);
        return out;
      }
      const toCanvas = (sgn) => (p) => [AX + sgn * p[0], CY + p[1]];
      function nearAny(p, pts) {
        for (let i = 0; i < pts.length; i++) if (Math.hypot(pts[i][0] - p[0], pts[i][1] - p[1]) <= TOL) return true;
        return false;
      }
      // How well Silvia's half matches the mirror image of the carved half
      function judge(mask) {
        const drawn = [].concat(...strokes.map((s) => resample(s, 3)));
        if (drawn.length < 4) return { empty: true };
        const targets = mask.strokes.map((s) => resample(s.map(toCanvas(1)), 3));
        const all = [].concat(...targets);
        const each = targets.map((t) => t.filter((p) => nearAny(p, drawn)).length / t.length);
        const cover = all.filter((p) => nearAny(p, drawn)).length / all.length;
        const precise = drawn.filter((p) => nearAny(p, all)).length / drawn.length;
        return { cover, precise, worst: Math.min(...each), ok: cover >= NEED_COVER && precise >= NEED_PRECISE && Math.min(...each) >= NEED_EACH };
      }
      // ---- The live glow: which points of the carved half her drawing already answers (their mirror twin lies on her line) ----
      // Kept up to date stroke by stroke: only the new segments of her pen are measured, and the whole is rebuilt when a line is
      // rubbed out or the mask changes. When a whole carved line lights up, the glass gives a small clear note.
      const LIT_WHOLE = 0.85;
      let lit = null;
      function nearSeg(p, a, b) {
        const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
        const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
        return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy) <= TOL;
      }
      function litNow() {
        const idx = shownIdx(), lines = strokes.concat(current ? [current] : []);
        const count = lines.reduce((n, s) => n + s.length, 0);
        let quiet = false;
        if (!lit || lit.idx !== idx || lit.ref !== strokes || count < lit.count) {
          const pts = MASKS[idx].strokes.map((s) => resample(s.map(toCanvas(1)), 3));
          lit = { idx, ref: strokes, count: 0, pts, flags: pts.map((p) => new Uint8Array(p.length)), whole: pts.map(() => false) };
          quiet = true;   // rebuilt (a line rubbed out, a new mask): no notes for what was already there
        }
        if (count > lit.count) {
          let g = 0;
          lines.forEach((s) => {
            s.forEach((q, j) => {
              if (g++ < lit.count) return;
              const a = s[j ? j - 1 : 0];
              lit.pts.forEach((pts, k) => { const on = lit.flags[k]; for (let i = 0; i < pts.length; i++) if (!on[i] && nearSeg(pts[i], a, q)) on[i] = 1; });
            });
          });
          lit.count = count;
          lit.flags.forEach((on, k) => {
            if (lit.whole[k]) return;
            let n = 0; for (let i = 0; i < on.length; i++) n += on[i];
            if (n / on.length >= LIT_WHOLE) { lit.whole[k] = true; if (!quiet) cue('tick', { f: 3300 + 280 * k, v: 0.07 }); }
          });
        }
        return lit;
      }

      // ---- Drawing ----
      let ctx = null, scale = 1;
      function sizeCanvas() {
        if (!el.canvas) return;
        const r = el.canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.max(1, Math.round((r.width || W) * dpr));
        el.canvas.width = w;
        el.canvas.height = Math.round(w * H / W);
        scale = w / W;
        ctx = el.canvas.getContext('2d');
        draw();
        hmLayout();
        sideCaptions();
      }
      // While the pane of glass stands in the scene, the subtitles and the notices move to the free space on its left,
      // so no line of text ever lies over the half she is drawing (when that space is too narrow they stay where they were)
      function sideCaptions() {
        if (!el.stage) return;
        const free = el.glass && !el.glass.hidden && window.innerWidth > 760 ? el.glass.getBoundingClientRect().left - el.stage.getBoundingClientRect().left : 0;
        el.stage.classList.toggle('masks-side-captions', free >= 280);
        el.stage.style.setProperty('--masks-free', Math.round(free) + 'px');
      }
      function path(pts, close) {
        ctx.beginPath();
        pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        if (close) ctx.closePath();
      }
      function draw() {
        if (!ctx) return;
        const mask = MASKS[shownIdx()];
        const solvedNow = revealed || isDone();
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, W, H);
        // the mirror: a pale glass on the right half
        const g = ctx.createLinearGradient(AX, 0, W, H);
        g.addColorStop(0, 'rgba(214, 222, 236, 0.10)');
        g.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
        g.addColorStop(1, 'rgba(190, 40, 70, 0.10)');
        ctx.fillStyle = g;
        ctx.fillRect(AX, 0, W - AX, H);
        ctx.strokeStyle = 'rgba(214, 222, 236, 0.55)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1;
        path([[AX, 8], [AX, H - 8]]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // the carved half, in the silver of the house's mirrors
        ctx.strokeStyle = SILVER;
        ctx.lineWidth = 3;
        mask.strokes.forEach((s) => { path(s.map(toCanvas(-1))); ctx.stroke(); });
        // where her half already answers it, the carved silver lights up: the progress, never the shape on her side
        if (!solvedNow) {
          const L = litNow();
          ctx.save();
          ctx.shadowColor = 'rgba(226, 236, 255, 0.95)';
          ctx.shadowBlur = 9;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 4.2;
          L.pts.forEach((pts, k) => {
            const on = L.flags[k];
            let run = null;
            for (let i = 0; i <= pts.length; i++) {
              if (i < pts.length && on[i]) { (run = run || []).push([2 * AX - pts[i][0], pts[i][1]]); continue; }
              if (run) { if (run.length > 1) { path(run); ctx.stroke(); } run = null; }
            }
          });
          ctx.restore();
        }
        // the guide the Mirror Speaker shows after three tries
        if (guideShown() && !solvedNow) {
          ctx.strokeStyle = 'rgba(226, 232, 244, 0.45)';
          ctx.setLineDash([2, 7]);
          ctx.lineWidth = 2.5;
          mask.strokes.forEach((s) => { path(s.map(toCanvas(1))); ctx.stroke(); });
          ctx.setLineDash([]);
        }
        const ink = herInk();
        if (solvedNow) {
          // carved true: the mirror shows the whole face, her half in her own ink
          ctx.shadowColor = ink.glow;
          ctx.shadowBlur = 10;
          ctx.strokeStyle = ink.line;
          ctx.lineWidth = 3;
          mask.strokes.forEach((s) => { path(s.map(toCanvas(1))); ctx.stroke(); });
          ctx.shadowBlur = 0;
        } else {
          // her lines: ivory from a finger, gold leaf from the feather (with a little shine)
          ctx.save();
          if (ink.gold) { ctx.shadowColor = ink.glow; ctx.shadowBlur = 5; }
          ctx.strokeStyle = ink.line;
          ctx.lineWidth = ink.gold ? 3.3 : 3;
          strokes.concat(current ? [current] : []).forEach((s) => {
            if (s.length === 1) { ctx.beginPath(); ctx.arc(s[0][0], s[0][1], 1.6, 0, 2 * Math.PI); ctx.fillStyle = ink.line; ctx.fill(); return; }
            path(s); ctx.stroke();
          });
          ctx.restore();
          // the keyboard pen: a ring while it hovers, filled while it draws
          if (pen && document.activeElement === el.canvas) {
            ctx.beginPath();
            ctx.arc(pen[0], pen[1], 5, 0, 2 * Math.PI);
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = ink.line;
            ctx.stroke();
            if (activePointer === 'keys') { ctx.fillStyle = ink.line; ctx.fill(); }
          }
        }
      }
      function pointAt(e) {
        const r = el.canvas.getBoundingClientRect();
        return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
      }
      const canDraw = () => isAwake() && !isDone() && !revealed;
      if (el.canvas) {
        el.canvas.addEventListener('pointerdown', (e) => {
          if (!canDraw() || activePointer !== null) return;   // one finger at a time
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          if (hm.ptr !== null) return;                         // the hand mirror is in her other hand: the pen rests
          hmDemoStop(); hmPutBack();
          e.preventDefault();
          activePointer = e.pointerId;
          try { el.canvas.setPointerCapture(e.pointerId); } catch (err) {}
          current = [pointAt(e)];
          cue('tick', { f: 3400, v: 0.05 });
          draw();
        });
        el.canvas.addEventListener('pointermove', (e) => {
          if (!current || e.pointerId !== activePointer) return;
          if (e.pointerType === 'mouse' && !e.buttons) { end(e); return; }   // its release was lost (outside the window, under an overlay)
          let p = pointAt(e);
          const last = current[current.length - 1];
          if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 1.5) return;
          // in the feather the hand is steadier: each new point follows the finger a little behind, so a tremor is smoothed away
          if (featherOn()) p = [last[0] + (p[0] - last[0]) * STEADY, last[1] + (p[1] - last[1]) * STEADY];
          current.push(p); scratch(); draw();
        });
        const end = (e) => {
          if (!current || (e && e.pointerId !== activePointer)) return;
          strokes.push(current);
          current = null;
          activePointer = null;
          feedback(el.drawFeedback, '', null);
          render();
        };
        el.canvas.addEventListener('pointerup', end);
        el.canvas.addEventListener('pointercancel', end);
        el.canvas.addEventListener('lostpointercapture', end);   // the room closed or something took the pointer: the line ends there

        // The keyboard draws too: the arrows move a pen (two at once for a slant, Shift for small steps) and
        // Space or Enter puts it down on the glass and lifts it. Its lines are judged like a finger's.
        const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        const held = new Set();
        el.canvas.addEventListener('keydown', (e) => {
          if (MOVES[e.key] || e.key === ' ' || e.key === 'Enter') hmDemoStop();
          if (MOVES[e.key]) {
            e.preventDefault();
            if (!canDraw() || (activePointer !== null && activePointer !== 'keys')) return;
            held.add(e.key);
            if (!pen) pen = [AX + 6, 30];
            const step = e.shiftKey ? 1 : 4;
            let dx = 0, dy = 0;
            held.forEach((k) => { dx += MOVES[k][0]; dy += MOVES[k][1]; });
            pen = [Math.max(0, Math.min(W, pen[0] + dx * step)), Math.max(0, Math.min(H, pen[1] + dy * step))];
            if (activePointer === 'keys') { current.push(pen); scratch(); }
            draw();
          } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault();
            if (!canDraw()) return;
            if (activePointer === 'keys') { end(); return; }
            if (activePointer !== null) return;
            if (!pen) pen = [AX + 6, 30];
            activePointer = 'keys';
            current = [pen];
            cue('tick', { f: 3400, v: 0.05 });
            draw();
          }
        });
        el.canvas.addEventListener('keyup', (e) => held.delete(e.key));
        el.canvas.addEventListener('focus', draw);
        el.canvas.addEventListener('blur', () => { held.clear(); if (activePointer === 'keys') end(); else draw(); });
      }

      function holdToMirror() {
        if (!canDraw()) return;
        const mask = MASKS[maskIdx()];
        const res = judge(mask);
        if (res.ok) { carveTrue(); return; }
        set(KEYS.drawFails, String(drawFails() + 1));
        set(KEYS.misses, String((parseInt(get(KEYS.misses) || '0', 10) || 0) + 1));
        if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        let msg;
        if (res.empty) msg = 'The mirror shows nothing yet. Draw the missing half on the glass, to the right of the dotted line.';
        else if (res.precise < NEED_PRECISE) msg = 'The mirror shows lines the carved half does not have. Rub them out and follow the gold more closely.';
        else if (res.worst < NEED_EACH) msg = 'Something is missing: every line of the carved half needs its twin in the glass.';
        else msg = 'Close, but the face does not close yet. Reach a little further along each line.';
        feedback(el.drawFeedback, msg, 'error');
        sceneMiss(res);
        halfHints.fail();
        render();
      }
      function carveTrue() {
        const i = maskIdx(), n = i + 1;
        revealed = true;
        revealIdx = i;
        set(KEYS.drawFails, '0');
        // the mask turns on its nail; the last one also opens the niche (its victory bells come from completeStation)
        cue('groan', { dur: 0.9 });
        if (!(n >= MASKS.length ? cue('thud') : cue('shimmer', { deg: 10 + 3 * i })) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        feedback(el.drawFeedback, 'The mirror closes the face: ' + MASKS[i].name + ' is whole.', 'ok');
        sceneCarve(i, n >= MASKS.length);
        if (n >= MASKS.length) {
          completeStation();   // saved at once: a reload during the reveal must not strand the station
          setTimeout(() => { revealed = false; revealIdx = -1; render(); }, 1300);
          return;
        }
        set(KEYS.carved, String(n));
        render();
        const lines = [
          "One face whole, Silvia! The mask turned on its nail by itself, all the way round. Aurelia says that means 'pass'.",
          "Two. That one weeps on both sides now, as it should. Every candle in the corridor just leaned toward the glass, and there is no wind in here."
        ];
        say(lines[i]);
        try {
          window.EclipseRadio && window.EclipseRadio.beat('s20-mask-' + n, {
            who: 'Aurelia',
            text: n === 1
              ? 'One carved stone turned toward you, Silvia. The second is already watching.'
              : 'Two faces awake! The candles bowed with no wind — only the last mask remains.'
          });
        } catch (e) {}
        setTimeout(() => {
          revealed = false;
          revealIdx = -1;
          strokes = [];
          feedback(el.drawFeedback, '', null);
          render();
          if (modal.style.display !== 'none' && el.hold && !el.hold.disabled) el.hold.focus({ preventScroll: true });   // keyboard users keep their place
        }, 1300);
      }
      // From hint level 2, anyone (a keyboard, a shaking hand) may let the Mirror Speaker carve the half
      function letSpeakerCarve() {
        if (!canDraw() || !guideShown()) return;
        strokes = MASKS[maskIdx()].strokes.map((s) => s.map(toCanvas(1)));
        set(KEYS.helped, String((parseInt(get(KEYS.helped) || '0', 10) || 0) + 1));
        carveTrue();
      }

      // ---- The Gilded Feather: the relic of this room (relic-use.js) ----
      // When the pane of glass first stands before her, Hermes asks for something with a fine point: his finger smears the old
      // glass. The feather of his last pigeon, its tip dipped in the gold of the observatory, writes on it in gold leaf, and
      // its gold steadies the hand (a tremor is smoothed; a missing line is still missing). "Not now" leaves his finger, and she
      // can still hand him the feather from the satchel while there are halves to draw. It is spent when the third face closes.
      const FEATHER = 'gilded_feather';
      const SILVER = '#dfe5ef', STEADY = 0.42;
      const RU = () => window.RelicUse || null;
      const featherOn = () => get(KEYS.feather) === 'pen' || get(KEYS.feather) === 'spent';
      const featherFree = () => { const ru = RU(); return !!ru && ru.has(FEATHER) && !ru.isSpent(FEATHER); };
      const featherWaiting = () => !get(KEYS.feather) && featherFree() && isAwake() && !isDone();
      function herInk() {
        return featherOn() ? { gold: true, line: '#f1c75b', glow: 'rgba(255, 210, 110, 0.75)' } : { gold: false, line: '#f4ead8', glow: 'rgba(244, 234, 216, 0.7)' };
      }
      function givePen(fromSatchel) {
        if (featherOn() || !isAwake() || isDone()) return false;
        set(KEYS.feather, 'pen');
        if (!stageSound('quill_scratch', { volume: 0.45 })) cue('shimmer', { deg: 6 });
        if (el.canvas) el.canvas.classList.add('is-feather');
        subtitle('Hermes takes the gilded feather. Its tip leaves a thread of gold on the glass.', 4.6, 'act');
        say(fromSatchel
          ? "The feather of my last pigeon! Of course. Its tip still holds the gold of the observatory, Silvia, and on this glass it writes like a pen in ink. Steadier, too: Aurelia says gold never trembles."
          : "The feather of my last pigeon, the one that carried your journal over the Alps. Its tip still holds the gold of the observatory, and on this glass it writes like a pen in ink. Steadier, too: Aurelia says gold never trembles.");
        refreshFaces();
        render();
        return true;
      }
      function askFeather() {
        const ru = RU();
        if (!ru || !featherWaiting() || ru.isOpen()) return false;
        ru.ask({
          ask: 'The glass is soft with age, Silvia, and my finger smears it. Have we anything with a fine point, something that writes without a scratch?',
          want: FEATHER,
          wrong: {
            signal_mirror: 'A mirror, to draw on a mirror? This house has plenty of those already.',
            surveyor_compass: 'The point of the compass would scratch the glass for good.',
            lamp_oil: 'Oil on the glass, and nothing would ever stay on it.',
            servant_key: 'The key would cut it, not write on it.'
          },
          cancel: 'His finger will do',
          onRight: () => givePen(false),
          onCancel: () => { set(KEYS.feather, 'declined'); say("My finger, then. If you think of something finer, hand it to me from the satchel."); render(); }
        });
        return true;
      }
      // it asks once the pane has arrived and the room is hers: no film, no How to play, no curtain, no reward, nothing in her hand
      let featherT = 0;
      function featherArm() {
        clearInterval(featherT);
        if (!featherWaiting()) return;
        let ready = 0;
        featherT = setInterval(() => {
          if (modal.style.display === 'none' || !featherWaiting()) { clearInterval(featherT); return; }
          const ok = !el.glass.hidden && !el.glass.classList.contains('is-arriving') && !busyOverlay() && !modal.querySelector('.stage-curtain')
            && canDraw() && activePointer === null && !hmHeld() && !rewardOpen();
          ready = ok ? ready + 1 : 0;
          if (ready < 2) return;
          clearInterval(featherT);
          askFeather();
        }, 700);
      }
      // offered from the satchel on her own, while there is a half to draw
      if (window.RelicUse) window.RelicUse.register(FEATHER, () => modal.style.display !== 'none' && givePen(true));
      // the feather leaves the satchel when the third face closes: its gold is on the glass now
      function spendFeather() {
        if (get(KEYS.feather) !== 'pen') return;
        set(KEYS.feather, 'spent');
        const ru = RU();
        if (ru) ru.spend(FEATHER, { silent: true });
      }
      // the masks of the corridor show the half she gave in her own ink
      function refreshFaces() {
        if (!G || !G.stations) return;
        G.stations.forEach((st, i) => { st.whole.image = faceCanvas(MASKS[i], [true, true], { lines: [SILVER_3D, herInk().gold ? GOLD_3D : IVORY_3D] }); st.whole.needsUpdate = true; });
      }

      // ---- The hand mirror: the gesture of this room ----
      // A small silver hand mirror rests on the corner of the pane. She lifts it by its handle and passes it over the mask:
      // in its glass the mask is folded on the dotted line, each half laid over the other (what is reflected is paler than
      // the thing itself), so she sees where her half and the carved half part. It only shows: nothing in it says right or
      // wrong, and a face is still closed with "Hold it to the mirror". While the mirror is in her hand the pen rests.
      // (The twelve great masks of the wall are plain: their flaws are only on the printed page, so the mirror has nothing
      // true to show there, and it comes with the pane of glass, once the wall has parted.)
      const GESTURE_KEY = 'order_masks_gesture_seen';
      const stageSound = (name, o) => { const f = window.StageFrame; return !!(f && f.sound && f.sound(name, o)); };
      const HM_REST = [31, H - 35], HM_LOOK = [AX, CY - 36];   // where it rests (under the carved half, where no line is ever drawn), and where the keyboard and the ghost hand first hold it
      const HM_HOLD = -0.38, HM_LEAN = -1.47, HM_SMALL = 0.62, HM_GRIP = 1.9;   // the handle's turn in her hand and lying at rest, its size at rest, hand to glass in radii
      const hm = { box: null, body: null, lens: null, g: null, finger: null, tip: null, R: 54, k: 1, ox: 0, oy: 0,
        x: HM_REST[0], y: HM_REST[1], vx: 0, vy: 0, ang: HM_LEAN, lift: 0, aim: HM_REST.slice(), grip: null, ptr: null, keys: false, demo: null,
        demoed: false, raf: 0, last: 0, travel: 0, moves: 0, over: false, snap: false, dirty: true, armT: 0, ready: 0 };
      const hmSeen = () => get(GESTURE_KEY) === 'true';
      const hmHeld = () => hm.ptr !== null || hm.keys || !!(hm.demo && hm.demo.up);
      const hmOverMask = () => ((hm.x - AX) / 118) ** 2 + ((hm.y - CY) / 150) ** 2 < 1;
      const HM_EDGE = 24;   // how near the rim of the pane the middle of the glass may come
      function hmBuild() {
        if (!el.glass || !el.canvas || hm.box) return;
        const box = document.createElement('div');
        box.className = 'masks-hm';
        box.tabIndex = 0;
        box.setAttribute('role', 'button');
        box.setAttribute('aria-label', 'The hand mirror. Drag it over the mask, or move it with the arrow keys: its glass shows the mask folded on the dotted line, one half laid over the other. Escape puts it back.');
        // silver, beaded round the rim, a turned handle: drawn in units where the glass has a radius of 50
        box.innerHTML = '<canvas class="masks-hm-lens" aria-hidden="true"></canvas>'
          + '<svg class="masks-hm-body" viewBox="-66 -74 132 262" aria-hidden="true"><defs>'
          + '<linearGradient id="masks-hm-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfcff"/><stop offset="0.28" stop-color="#c3c9d8"/><stop offset="0.52" stop-color="#737c94"/><stop offset="0.74" stop-color="#dfe4ef"/><stop offset="1" stop-color="#8b93a8"/></linearGradient>'
          + '<linearGradient id="masks-hm-turned" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d657c"/><stop offset="0.3" stop-color="#f4f6fb"/><stop offset="0.62" stop-color="#aab1c3"/><stop offset="1" stop-color="#4c5368"/></linearGradient>'
          + '</defs>'
          + '<rect class="masks-hm-hit" x="-24" y="50" width="48" height="138"/>'
          + '<path class="masks-hm-handle" d="M-7 56 L7 56 L8.5 66 L5 72 C10 84 10.5 104 6.5 124 C5.5 138 6 150 8 160 L5 166 C10 170 10 180 0 183 C-10 180 -10 170 -5 166 L-8 160 C-6 150 -5.5 138 -6.5 124 C-10.5 104 -10 84 -5 72 L-8.5 66 Z" fill="url(#masks-hm-turned)" stroke="#3d4458" stroke-width="1.2"/>'
          + '<path d="M-8.5 66 L8.5 66 M-5 72 L5 72 M-8 160 L8 160 M-5 166 L5 166 M-6.6 124 L6.6 124" stroke="#3d4458" stroke-width="1.1" fill="none"/>'
          + '<path d="M-4 82 L3 90 M-5 92 L4 102 M-5 104 L4 114 M-4 132 L3 140 M-4 143 L3 151" stroke="rgba(61,68,88,0.55)" stroke-width="0.9" fill="none"/>'
          + '<circle r="54.5" fill="none" stroke="url(#masks-hm-silver)" stroke-width="9"/>'
          + '<circle r="59.4" fill="none" stroke="#eef1f8" stroke-width="2.6" stroke-dasharray="0.1 5.24" stroke-linecap="round"/>'
          + '<circle r="50.4" fill="none" stroke="#2c3244" stroke-width="1.3"/><circle r="58.9" fill="none" stroke="rgba(44,50,68,0.55)" stroke-width="0.8"/>'
          + '<path d="M0 -59 C-7 -64 -6 -71 0 -73 C6 -71 7 -64 0 -59 Z" fill="url(#masks-hm-silver)" stroke="#3d4458" stroke-width="1"/>'
          + '<path d="M-35 -26 A44 44 0 0 1 -12 -42" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="3" stroke-linecap="round"/>'
          + '</svg><i class="masks-hm-finger" aria-hidden="true"></i>';
        el.glass.appendChild(box);
        hm.box = box; hm.lens = box.querySelector('.masks-hm-lens'); hm.body = box.querySelector('.masks-hm-body'); hm.finger = box.querySelector('.masks-hm-finger');
        hm.g = hm.lens.getContext('2d');
        hm.tip = document.createElement('p');
        hm.tip.className = 'masks-hm-tip';
        hm.tip.textContent = 'Drag the mirror over the mask';
        hm.tip.hidden = hmSeen();
        el.glass.appendChild(hm.tip);
        box.classList.toggle('is-new', !hmSeen());

        box.addEventListener('pointerdown', (e) => {
          if (!canDraw() || hm.ptr !== null || activePointer !== null) return;
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          e.preventDefault(); e.stopPropagation();
          hmDemoStop();
          hm.ptr = e.pointerId; hm.keys = false; hm.travel = 0; hm.over = false;
          try { box.setPointerCapture(e.pointerId); } catch (err) {}
          hmGrip(e);
          box.classList.add('is-held');
          if (!stageSound('mirror_turn', { volume: 0.45, rate: 1.15 })) cue('tick', { f: 2600, v: 0.05 });
          hmWake();
        });
        box.addEventListener('pointermove', (e) => {
          if (e.pointerId !== hm.ptr) return;
          if (e.pointerType === 'mouse' && !e.buttons) { hmPutBack(); return; }   // its release was lost: she has let go
          const before = hm.grip;
          hmGrip(e);
          hm.travel += Math.hypot(hm.grip[0] - before[0], hm.grip[1] - before[1]) / hm.k;
          hmWake();
        });
        const drop = (e) => { if (e.pointerId === hm.ptr) hmPutBack(); };
        box.addEventListener('pointerup', drop);
        box.addEventListener('pointercancel', drop);
        box.addEventListener('lostpointercapture', drop);
        // the keyboard holds it too: the arrows carry it (Shift for small steps), Enter or Space lifts it and puts it back
        box.addEventListener('keydown', (e) => {
          const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
          if (!mv && e.key !== ' ' && e.key !== 'Enter') return;
          e.preventDefault();
          if (!canDraw() || hm.ptr !== null) return;
          hmDemoStop();
          if (!hm.keys) {
            hm.keys = true; hm.aim = HM_LOOK.slice(); hm.over = false; hm.moves = 0;
            box.classList.add('is-held');
            if (!stageSound('mirror_turn', { volume: 0.45, rate: 1.15 })) cue('tick', { f: 2600, v: 0.05 });
          } else if (!mv) { hmPutBack(); return; }
          else {
            const step = e.shiftKey ? 2 : 8;
            hm.aim = [clamp(hm.aim[0] + mv[0] * step, HM_EDGE, W - HM_EDGE), clamp(hm.aim[1] + mv[1] * step, HM_EDGE, H - HM_EDGE)];
            if (++hm.moves >= 3) hmLearnt();
          }
          hmWake();
        });
        box.addEventListener('blur', () => { if (hm.keys) hmPutBack(); });
      }
      // where her hand is, in the pane's own pixels; the glass stands above it, at the other end of the handle
      function hmGrip(e) {
        const r = el.canvas.getBoundingClientRect();
        hm.grip = [e.clientX - r.left, e.clientY - r.top];
        const d = HM_GRIP * hm.R;
        hm.aim = [(hm.grip[0] - Math.sin(-HM_HOLD) * d) / hm.k, (hm.grip[1] - Math.cos(HM_HOLD) * d) / hm.k];
      }
      function hmLearnt() {
        if (hmSeen()) return;
        set(GESTURE_KEY, 'true');
        if (hm.tip) hm.tip.hidden = true;
        if (hm.box) hm.box.classList.remove('is-new');
      }
      function hmPutBack() {
        if (!hm.box || (hm.ptr === null && !hm.keys)) return;
        const id = hm.ptr;
        hm.ptr = null; hm.keys = false; hm.grip = null; hm.over = false; hm.snap = false;
        if (id !== null) { try { hm.box.releasePointerCapture(id); } catch (err) {} }
        hm.box.classList.remove('is-held');
        if (!stageSound('glass_bump', { volume: 0.22, rate: 1.35 })) cue('tick', { f: 1200, v: 0.05 });
        hmWake();
      }
      function hmLayout() {
        if (!hm.box || !el.glass || el.glass.hidden) return;
        const r = el.canvas.getBoundingClientRect(), gr = el.glass.getBoundingClientRect();
        if (!r.width) return;
        hm.k = r.width / W;
        hm.ox = r.left - gr.left - el.glass.clientLeft; hm.oy = r.top - gr.top - el.glass.clientTop;
        hm.R = clamp(r.width * 0.15, 44, 62);
        hm.box.style.setProperty('--hm-r', hm.R.toFixed(1) + 'px');
        const px = Math.round(hm.R * 2 * Math.min(2, window.devicePixelRatio || 1));
        if (hm.lens.width !== px) { hm.lens.width = px; hm.lens.height = px; }
        hm.dirty = true;
        hmPlace(); hmDraw();
      }
      // what lies on the pane, and the same folded over the dotted line
      function hmLayers() {
        const mask = MASKS[shownIdx()], flip = (st) => st.map((p) => [2 * AX - p[0], p[1]]);
        return { gold: mask.strokes.map((st) => st.map(toCanvas(-1))), goldFold: mask.strokes.map((st) => st.map(toCanvas(1))), hers: strokes, hersFold: strokes.map(flip) };
      }
      function hmDraw() {
        const g = hm.g;
        if (!g) return;
        const S = hm.lens.width, R = S / 2, u = S / (2 * hm.R) * hm.k;   // lens pixels for one unit of the mask
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, S, S);
        g.save();
        g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip();
        // silvered glass: clouded while it rests, clear and a little darker than the pane while she looks
        const back = g.createLinearGradient(0, 0, S, S);
        back.addColorStop(0, '#cfd5e4'); back.addColorStop(0.45, '#8e96ad'); back.addColorStop(0.55, '#b9c0d2'); back.addColorStop(1, '#6d748c');
        g.fillStyle = back; g.fillRect(0, 0, S, S);
        if (hm.lift > 0.02) {
          g.globalAlpha = Math.min(1, hm.lift * 1.15);
          const deep = g.createRadialGradient(R * 0.8, R * 0.7, R * 0.1, R, R, R);
          deep.addColorStop(0, '#2a2648'); deep.addColorStop(1, '#100d1e');
          g.fillStyle = deep; g.fillRect(0, 0, S, S);
          g.translate(R - hm.x * u, R - hm.y * u); g.scale(u, u);
          g.lineCap = 'round'; g.lineJoin = 'round';
          g.strokeStyle = 'rgba(214, 222, 236, 0.6)'; g.setLineDash([6, 6]); g.lineWidth = 1;
          g.beginPath(); g.moveTo(AX, 8); g.lineTo(AX, H - 8); g.stroke(); g.setLineDash([]);
          const L = hmLayers();
          const lines = (list, color, wd) => {
            g.strokeStyle = color; g.fillStyle = color; g.lineWidth = wd;
            list.forEach((st) => {
              if (st.length === 1) { g.beginPath(); g.arc(st[0][0], st[0][1], wd / 2, 0, Math.PI * 2); g.fill(); return; }
              g.beginPath(); st.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
            });
          };
          // the reflections first, paler; then the things themselves over them
          const ink = herInk();
          lines(L.goldFold, 'rgba(223, 229, 239, 0.6)', 3.2);
          lines(L.hersFold, ink.gold ? 'rgba(241, 199, 91, 0.6)' : 'rgba(244, 234, 216, 0.6)', 3.2);
          lines(L.gold, SILVER, 3);
          lines(L.hers, ink.line, 3);
        }
        g.restore();
        // the light on the glass
        g.save();
        g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip();
        const sheen = g.createLinearGradient(0, 0, S, S);
        sheen.addColorStop(0, 'rgba(255,255,255,0.20)'); sheen.addColorStop(0.3, 'rgba(255,255,255,0.03)'); sheen.addColorStop(0.7, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(210,190,255,0.10)');
        g.fillStyle = sheen; g.fillRect(0, 0, S, S);
        g.restore();
        hm.dirty = false;
      }
      function hmPlace() {
        if (!hm.box) return;
        const s = HM_SMALL + (1 - HM_SMALL) * hm.lift;
        hm.box.style.transform = 'translate3d(' + (hm.ox + hm.x * hm.k).toFixed(2) + 'px,' + (hm.oy + hm.y * hm.k).toFixed(2) + 'px,0)';
        hm.box.style.setProperty('--hm-s', s.toFixed(3));
        hm.box.style.setProperty('--hm-a', hm.ang.toFixed(4) + 'rad');
        if (hm.finger) {
          const d = HM_GRIP * hm.R * s * 0.86;
          hm.finger.style.transform = 'translate(' + (-Math.sin(hm.ang) * d).toFixed(1) + 'px,' + (Math.cos(hm.ang) * d).toFixed(1) + 'px) translate(-50%,-50%) scale(' + (hm.demo ? hm.demo.press : 1).toFixed(2) + ')';
          hm.finger.style.opacity = hm.demo ? hm.demo.show.toFixed(2) : '0';
        }
      }
      function hmWake() { hm.dirty = true; if (!hm.raf && hm.box) { hm.last = 0; hm.raf = requestAnimationFrame(hmTick); } }
      function hmTick(t) {
        hm.raf = 0;
        if (!hm.box || modal.style.display === 'none' || el.glass.hidden) return;
        // up to a tenth of a second a frame: everything below is stable at that step (exponential catch-ups, a substepped spring),
        // so a slow machine sees the mirror and the ghost hand at their true pace rather than in slow motion
        const dt = hm.last ? Math.min(0.1, (t - hm.last) / 1000) : 0.016;
        hm.last = t;
        if (hm.demo) hmDemoStep(dt);
        const up = hmHeld(), rm = reduced();
        let tx = HM_REST[0], ty = HM_REST[1];
        if (up) {
          tx = clamp(hm.aim[0], HM_EDGE, W - HM_EDGE); ty = clamp(hm.aim[1], HM_EDGE, H - HM_EDGE);
          // a soft catch on the dotted line, where the two halves meet in the glass (it lets go a little further out than it
          // catches, so a hand resting on the line does not make the glass flicker on and off it)
          const near = Math.abs(tx - AX) < (hm.snap ? 9 : 6);
          if (near) tx = AX;
          if (near && !hm.snap && !hm.demo) cue('tick', { f: 3200, v: 0.03 });
          hm.snap = near;
        } else hm.snap = false;
        const x0 = hm.x, y0 = hm.y;
        if (rm) { hm.x = tx; hm.y = ty; hm.vx = 0; hm.vy = 0; hm.lift = up ? 1 : 0; }
        else if (hm.ptr !== null || hm.keys) {
          // in her hand: the glass follows the hand closely and smoothly, at any frame rate (an exponential catch-up, never a
          // spring that a slow frame can throw into a shake); the handle swings a little toward the way she moves
          const a = 1 - Math.exp(-dt * 34);
          hm.x += (tx - hm.x) * a; hm.y += (ty - hm.y) * a;
          hm.vx = (hm.x - x0) / Math.max(dt, 1e-3); hm.vy = (hm.y - y0) / Math.max(dt, 1e-3);
          hm.lift += (1 - hm.lift) * (1 - Math.exp(-dt * 15));
        } else {
          // the head of the mirror has weight: when the ghost hand carries it or it goes back to its corner, it follows a
          // breath behind and comes to rest with a small swing (in small steps, so a slow frame cannot make the spring shake)
          const K = up ? 680 : 170, C = up ? 43 : 26, n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n;
          for (let i = 0; i < n; i++) {
            hm.vx += ((tx - hm.x) * K - hm.vx * C) * h; hm.vy += ((ty - hm.y) * K - hm.vy * C) * h;
            hm.x += hm.vx * h; hm.y += hm.vy * h;
          }
          hm.lift += ((up ? 1 : 0) - hm.lift) * (1 - Math.exp(-dt * (up ? 15 : 9)));
        }
        let want = up ? HM_HOLD - clamp(hm.vx * 0.0012, -0.3, 0.3) : HM_LEAN;
        if (hm.ptr !== null && hm.grip) {
          // in her hand the handle always points at her fingers
          const gx = hm.grip[0] - hm.x * hm.k, gy = hm.grip[1] - hm.y * hm.k;
          if (Math.hypot(gx, gy) > 1) want = clamp(-Math.atan2(gx, gy), -1.25, 1.25);
        }
        hm.ang = rm ? want : hm.ang + (want - hm.ang) * (1 - Math.exp(-dt * 20));
        if (up && !hm.demo) {
          if (!hm.over && hmOverMask() && hm.lift > 0.6) { hm.over = true; if (!stageSound('mask_turn', { volume: 0.3, rate: 1.2 })) cue('tick', { f: 1500, v: 0.04 }); }
          if (hm.ptr !== null && hm.travel > 40 && hm.over) hmLearnt();
        }
        const moving = Math.abs(hm.x - x0) + Math.abs(hm.y - y0) > 0.01;
        hmPlace();
        if (hm.dirty || moving || (hm.lift > 0.005 && hm.lift < 0.995)) hmDraw();
        const home = !up && !hm.demo && Math.hypot(hm.x - HM_REST[0], hm.y - HM_REST[1]) < 0.3 && Math.hypot(hm.vx, hm.vy) < 2 && hm.lift < 0.01;
        if (home) { hm.x = HM_REST[0]; hm.y = HM_REST[1]; hm.vx = 0; hm.vy = 0; hm.lift = 0; hm.ang = HM_LEAN; hmPlace(); hmDraw(); return; }
        if (up || hm.demo || !rm) hm.raf = requestAnimationFrame(hmTick);
        else { hm.ang = HM_LEAN; hmPlace(); hmDraw(); }
      }
      // the first time, a ghost hand shows the motion once: it takes the handle, carries the glass to the dotted line, looks, and puts it back
      function hmDemoStep(dt) {
        const d = hm.demo;
        d.t += dt;
        const t = d.t;
        d.show = clamp(Math.min(t / 0.35, (4.9 - t) / 0.5), 0, 1);
        d.press = t < 0.6 ? 1.35 - 0.35 * ease(clamp(t / 0.6, 0, 1)) : t > 4.2 ? 1 + 0.35 * ease(clamp((t - 4.2) / 0.5, 0, 1)) : 1;
        d.up = t >= 0.6 && t < 4.2;
        if (d.up) {
          const u = ease(clamp((t - 0.6) / 1.3, 0, 1)), w = ease(clamp((t - 2.3) / 1.3, 0, 1));
          hm.aim = [HM_REST[0] + (HM_LOOK[0] - HM_REST[0]) * u, HM_REST[1] + (HM_LOOK[1] - HM_REST[1]) * u + 58 * w];
        }
        if (hm.box) hm.box.classList.toggle('is-held', d.up);
        if (t >= 4.9) hmDemoStop();
      }
      function hmDemoStop() {
        if (!hm.demo) return;
        hm.demo = null;
        if (hm.box) hm.box.classList.toggle('is-held', hm.ptr !== null || hm.keys);
        hmWake();
      }
      // it waits until the room is hers: no film, no How to play, no curtain, the pane arrived and nothing in her hand
      function hmArm() {
        clearInterval(hm.armT);
        hm.ready = 0;
        if (hmSeen() || hm.demoed || !hm.box) return;
        hm.armT = setInterval(() => {
          if (modal.style.display === 'none' || hmSeen() || hm.demoed) { clearInterval(hm.armT); return; }
          const ok = !el.glass.hidden && !el.glass.classList.contains('is-arriving') && !busyOverlay() && !modal.querySelector('.stage-curtain')
            && canDraw() && !hmHeld() && activePointer === null && !rewardOpen() && !featherWaiting() && !(RU() && RU().isOpen());
          // nor while Hermes's line on the radio lies over the corner where the mirror rests
          const radio = modal.querySelector('.game-radio.is-on'), rr = radio && radio.getBoundingClientRect(), lr = hm.lens.getBoundingClientRect();
          const covered = !!(rr && rr.width && rr.left < lr.right && rr.right > lr.left && rr.top < lr.bottom && rr.bottom > lr.top);
          hm.ready = ok && !covered ? hm.ready + 1 : 0;
          if (hm.ready < 2) return;
          clearInterval(hm.armT);
          hm.demoed = true;
          if (reduced()) return;   // with reduced motion the still label and the ring teach it
          hm.demo = { t: 0, show: 0, press: 1.35, up: false };
          hmWake();
        }, 700);
      }
      // the game changed under it (a face closed, a line rubbed out): put it back if the pane is not hers, show the new lines if it is
      function hmSync() {
        if (!hm.box) return;
        if (!canDraw()) { hmDemoStop(); hmPutBack(); }
        if (hm.tip) hm.tip.hidden = hmSeen();
        hm.dirty = true;
        if (hm.lift > 0.005 || hmHeld()) hmWake(); else if (!el.glass.hidden) hmDraw();
      }
      hmBuild();
      // one line in the How to play, with the other steps of the missing halves
      (function () {
        const steps = document.querySelector('#masks3d-howto .chasm3d-howto-page[data-page="2"] ol');
        if (!steps || steps.querySelector('.masks-hm-step')) return;
        const li = document.createElement('li');
        li.className = 'masks-hm-step';
        li.innerHTML = 'Drag the <strong>hand mirror</strong> over the mask: its glass folds the two halves together, and you see where they part.';
        steps.insertBefore(li, steps.lastElementChild);
      })();

      function completeStation() {
        spendFeather();
        set(KEYS.done, 'true');
        set(KEYS.carved, String(MASKS.length));
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        sceneEnd();
        applyVictory();
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        justWon = true;
        if (modal.style.display !== 'none') {
          justSet = true;   // the mirror is refreshed once the modal closes, so its flash is seen
          if (el.rewardBtn) setTimeout(() => el.rewardBtn.focus({ preventScroll: true }), 60);
        } else {
          showMirror();     // the modal was closed during the reveal: show the mirror now
        }
        say("The third mask closed, and the whole wall breathed out, Silvia. Behind it, a niche, and in black velvet a piece of mirror the size of my hand: Fragment I. And in the glass beside us, a woman in a grey gown raised her hand and drew a straight line in the air.");
        // once the Mirror Speaker has drawn her line, a short film closes the night (the first time), and then the reward rises
        clearTimeout(reward.timer);
        const film = !!(G && cine && !reduced() && get(CINE_OUTRO) !== 'seen');
        reward.timer = setTimeout(() => { if (film) outro(showReward); else showReward(); }, G && !reduced() ? 14000 : 900);
      }
      function endingShots() {
        const N = COR_END;
        return [
          { from: { p: [0.9, 1.75, N + 2.9], l: [0, 1.45, N] }, to: { p: [0.35, 1.55, N + 1.7], l: [0, 1.45, N] }, dur: 5,
            kicker: 'STATION 20', title: 'FRAGMENT I', line: 'One piece of nine, in black velvet. In it, a moon that is not in the sky.' },
          { from: { p: [0.2, 1.9, N + 1.6], l: [0, 1.7, -2] }, to: { p: [-0.2, 1.8, N + 4.4], l: [0, 1.7, 0] }, dur: 5.5,
            line: 'Down the corridor the three masks hang whole. On the last one, someone has pinned a note sealed with ash.' },
          { from: { p: [-2.5, 4.2, 12], l: [0, 3, 0] }, to: { p: [-6, 6.5, 16], l: [0, 3, -2] }, dur: 5,
            line: 'Behind them the gate stands open on the plateau. Tonight they sleep among old costumes.' }
        ];
      }
      function outro(then) {
        if (modal.style.display === 'none' || modal.classList.contains('closing') || !isDone()) return;
        set(CINE_OUTRO, 'seen');
        cue('whoosh', { dur: 1.6 });
        cine.start(endingShots(), () => {
          if (el.subtitle) el.subtitle.classList.remove('is-on');
          view.snapNext = true;
          if (modal.style.display !== 'none' && !modal.classList.contains('closing')) then();
        }, { fade: true });
      }

      // ---- The reward: the wall of twelve and its word, the three faces made whole, Fragment I, the Speaker's line, the note ----
      const reward = { box: null, back: null, timer: 0 };
      let justWon = false;
      const rewardOpen = () => !!reward.box && !reward.box.hidden;
      const rwTimes = {
        hang: (i) => (0.3 + i * 0.04).toFixed(2) + 's',        // the twelve appear
        strike: (j) => (1.0 + j * 0.17).toFixed(2) + 's',      // the six liars struck out
        glow: (k) => (2.15 + k * 0.28).toFixed(2) + 's',       // the six true ones shine, in the order of the word
        drop: (k) => (2.3 + k * 0.28).toFixed(2) + 's',        // ... and each letter drops into the word
        face: (i) => (4.0 + i * 0.45).toFixed(2) + 's'         // the three faces draw themselves, the carved half, then hers
      };
      function rewardWall() {
        // the twelve great masks in the order of the page: the true ones keep their letter in gold, the liars are struck out
        // (it plays as a little scene: the twelve hang, the six liars are struck out one by one, then the true ones shine
        // in the order of the word, and each letter drops into SILVER below; times in rwTimes, shared with the word)
        const TRUE = [0, 2, 5, 6, 8, 11];
        let out = '', k = 0, j = 0;
        GREAT.forEach((ch, i) => {
          const x = 14 + (i % 4) * 24, y = 14 + Math.floor(i / 4) * 26, ok = TRUE.indexOf(i) >= 0;
          const when = ok ? '--g:' + rwTimes.glow(k++) : '--s:' + rwTimes.strike(j++);
          out += '<g class="masks-rw-mask ' + (ok ? 'is-true' : 'is-liar') + '" style="--t:' + rwTimes.hang(i) + ';' + when + '">'
            + '<ellipse cx="' + x + '" cy="' + y + '" rx="8.5" ry="10.5"/>'
            + '<text x="' + x + '" y="' + (y + 3.4) + '">' + ch + '</text>'
            + (ok ? '' : '<line x1="' + (x - 6) + '" y1="' + (y + 6) + '" x2="' + (x + 6) + '" y2="' + (y - 6) + '"/>') + '</g>';
        });
        return '<svg class="masks-rw-wall" viewBox="0 0 100 80" role="img" aria-label="The twelve great masks of the wall: the six true ones spell SILVER, the six that lie are struck out">' + out + '</svg>';
      }
      function rewardFaces() {
        // the three masks made whole: the carved half in silver, the half she gave them in her own ink (gold from the feather)
        return MASKS.map((m, i) => {
          const d = (sgn) => m.strokes.map((st) => st.map(toCanvas(sgn)).map((p, j) => (j ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ')).join(' ');
          return '<figure class="masks-rw-face" style="--t:' + rwTimes.face(i) + '"><svg viewBox="20 30 260 340" aria-hidden="true">'
            + '<path class="is-carved" pathLength="1" d="' + d(-1) + '"/><path class="is-hers' + (featherOn() ? ' is-feather' : '') + '" pathLength="1" d="' + d(1) + '"/></svg>'
            + '<figcaption>' + m.name.replace(/^the /, '') + '</figcaption></figure>';
        }).join('');
      }
      function showReward() {
        clearTimeout(reward.timer);
        const body = modal.querySelector('.chasm3d-body');
        if (!body || !isDone() || modal.style.display === 'none') return;
        if (!reward.box) {
          reward.box = document.createElement('div');
          reward.box.className = 'chasm3d-reward masks-reward';
          reward.box.setAttribute('role', 'dialog');
          reward.box.setAttribute('aria-label', 'Your reward for the Gate of a Thousand Masks');
          reward.box.hidden = true;
          body.appendChild(reward.box);
          reward.box.addEventListener('pointerdown', (e) => { if (!(e.target.closest && e.target.closest('button'))) reward.box.classList.add('is-fast'); });
          reward.box.addEventListener('click', (e) => {
            const relic = e.target.closest && e.target.closest('[data-relic]');
            if (relic && typeof window.openItemAcquiredModal === 'function') { justWon = false; relic.classList.remove('is-new'); window.openItemAcquiredModal({ id: relic.getAttribute('data-relic') }); }
          });
        }
        const num = (k) => parseInt(get(k) || '0', 10) || 0;
        const misses = num(KEYS.misses), helped = num(KEYS.helped), tries = num(KEYS.fails) + 1;
        const stat = (n, one, many) => '<div><b>' + n + '</b><span>' + (n === 1 ? one : many) + '</span></div>';
        const word = WORD.split('').map((c, i) => '<span class="drw-word" style="--t:' + rwTimes.drop(i) + '">' + c + '</span>').join('');
        reward.box.innerHTML = '<div class="rw-rays" aria-hidden="true"></div>'
          + '<div class="rw-sparks" aria-hidden="true">' + Array.from({ length: 18 }, (_, i) => '<i style="--a:' + ((i * 360 / 18) | 0) + 'deg;--d:' + (120 + (i % 5) * 36) + 'px;--t:' + (0.9 + (i % 4) * 0.2).toFixed(2) + 's"></i>').join('') + '</div>'
          + '<div class="chasm3d-reward-card">'
          + '<div class="chasm3d-reward-kicker">Station 20 · The Gate of a Thousand Masks</div>'
          + '<h3 class="chasm3d-reward-title">The Gate Is Open</h3>'
          + '<p class="rw-sub">Six masks told the truth, the wall opened like a curtain, and three faces came whole in the mirror.</p>'
          + '<div class="rw-grid">'
          + '<section class="rw-map masks-rw-map" aria-label="The wall of masks and the three faces">'
          + '<div class="rw-label">The wall of twelve</div>'
          + rewardWall()
          + '<div class="drw-words masks-rw-word" aria-label="SILVER">' + word + '</div>'
          + '<div class="rw-label">The missing halves</div>'
          + '<div class="masks-rw-faces">' + rewardFaces() + '</div>'
          + '<div class="chasm3d-reward-stats">'
          + stat(tries, 'try at the word', 'tries at the word')
          + stat(misses, 'face that did not close', 'faces that did not close')
          + stat(MASKS.length - helped, 'half drawn by you', 'halves drawn by you')
          + '</div>'
          + (misses === 0 && helped === 0 ? '<div class="rw-flawless">✦ Three faces, not one line astray ✦</div>' : '')
          + '</section>'
          + '<section class="rw-loot">'
          + '<div class="drw-relics">'
          + '<button type="button" class="drw-relic' + (justWon ? ' is-new' : '') + '" data-relic="mirror_fragment_1" aria-label="Fragment I of the mirror: open the card"><span class="drw-pic"><img src="./assets/items/item_mirror_fragment_1.png" alt="" width="140" height="140"></span><span class="drw-name"><b>Fragment I</b><small>One ninth of the mirror of Tower III</small></span></button>'
          + '</div>'
          + (window.EclipseGlyphCard ? '<div class="rw-glyphbox"><div class="rw-label">A new glyph</div>' + window.EclipseGlyphCard.html('W') + '</div>' : '')
          + (get(KEYS.feather) === 'spent' ? '<div class="rw-label drw-label">The satchel gave</div><ul class="drw-spent"><li><img src="./assets/items/item_gilded_feather.png" alt=""><span><b>The Messenger\'s Gilded Feather</b>Its gold is on the glass now: three faces written with it.</span></li></ul>' : '')
          + '<div class="rw-label drw-label">In the glass, a woman in grey</div>'
          + '<ul class="drw-lines"><li style="--t:4.6s">“You saw what was not equal. Come in, and be patient with this house.”</li><li style="--t:5s">She signs with a straight line.</li></ul>'
          + '<div class="rw-label drw-label">Pinned on the last mask</div>'
          + '<ul class="drw-lines"><li style="--t:5.4s">A note that smells of smoke, sealed with ash. Hermes has it in his coat.</li></ul>'
          + '<div class="rw-next">Next · Hermes on the Field Wire</div>'
          + '</section></div>'
          + '<div class="chasm3d-reward-actions">'
          + '<button type="button" class="chasm3d-reward-wire">📻 Hermes is calling on the Field Wire</button>'
          + '<button type="button" class="chasm3d-btn chasm3d-reward-stay">Stay at the gate</button>'
          + '</div></div>';
        if (window.EclipseGlyphCard) window.EclipseGlyphCard.grant('W', 's20');
        if (!rewardOpen()) reward.back = document.activeElement;
        reward.box.hidden = false;
        reward.box.scrollTop = 0;
        reward.box.classList.remove('is-fast', 'is-on');
        void reward.box.offsetWidth;
        reward.box.classList.add('is-on');
        if (!cue('shimmer', { deg: 21 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        const goBtn = reward.box.querySelector('.chasm3d-reward-wire'), stayBtn = reward.box.querySelector('.chasm3d-reward-stay');
        if (goBtn) goBtn.addEventListener('click', () => { hideReward(true); leaveForWire(); });
        if (stayBtn) stayBtn.addEventListener('click', () => hideReward());
        if (goBtn) goBtn.focus({ preventScroll: true });
      }
      function hideReward(quietly) {
        clearTimeout(reward.timer);
        if (!rewardOpen()) return;
        reward.box.hidden = true;
        const back = reward.back; reward.back = null;
        if (quietly) return;
        const to = back && document.contains(back) && back.offsetParent ? back : el.rewardBtn;
        if (to && to.focus) to.focus({ preventScroll: true });
      }
      // as in the desert: the new relic's card first, then straight to Hermes on the Field Wire (Fragment I already sits in the mirror of Path III)
      function leaveForWire() {
        justSet = false;
        closeMasksModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
          else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ Fragment I is in the mirror of Tower III ✦ Hermes is waiting for you on the Field Wire.');
        };
        if (justWon && typeof window.openItemAcquiredModal === 'function') { justWon = false; setTimeout(() => window.openItemAcquiredModal({ id: 'mirror_fragment_1' }, go), 260); }
        else go();
      }
      function drawFragment() {
        const D = window.STAGE_MIRROR;
        if (!el.fragment || !D || el.fragment.childNodes.length) return;
        const pts = D.shards[0].points;
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
        el.fragment.setAttribute('viewBox', (x0 - 6) + ' ' + (y0 - 6) + ' ' + (s + 12) + ' ' + (s + 12));
        const ns = 'http://www.w3.org/2000/svg';
        const mk = (tag, attrs, parent) => { const n = document.createElementNS(ns, tag); Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k])); (parent || el.fragment).appendChild(n); return n; };
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + ' Z';
        const defs = mk('defs', {});
        const clip = mk('clipPath', { id: 'masks-frag-clip' }, defs);
        mk('path', { d }, clip);
        const grad = mk('linearGradient', { id: 'masks-frag-glass', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
        mk('stop', { offset: '0', 'stop-color': '#4a2a18' }, grad);
        mk('stop', { offset: '0.6', 'stop-color': '#2a1430' }, grad);
        mk('stop', { offset: '1', 'stop-color': '#120a1c' }, grad);
        mk('path', { d, fill: 'url(#masks-frag-glass)' });
        const lines = mk('g', { 'clip-path': 'url(#masks-frag-clip)', fill: 'none', stroke: '#f6e3b0', 'stroke-width': 2, 'stroke-linecap': 'round' });
        D.facade.forEach((pl) => mk('path', { d: pl.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') }, lines));
        mk('path', { d, fill: 'none', stroke: '#f7dc8c', 'stroke-width': 3 });
      }
      function applyVictory() {
        if (el.keyInput) { el.keyInput.value = WORD; el.keyInput.disabled = true; }
        if (el.speak) el.speak.disabled = true;
        drawFragment();
      }

      // ---- Part I: the word from Sheet 19B ----
      function speakWord() {
        if (isAwake()) return;
        const typed = letters(el.keyInput && el.keyInput.value);
        if (!typed) { feedback(el.keyFeedback, 'Type the six letters from the page “The Gate of a Thousand Masks”.', 'error'); return; }
        if (typed !== WORD) {
          set(KEYS.fails, String((parseInt(get(KEYS.fails) || '0', 10) || 0) + 1));
          if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
          if (typed === TRAP) {
            view.trapT = performance.now();
            subtitle('The six that lie grin on their nails and rock, as if the whole wall were laughing.', 3.2, 'act');
          }
          feedback(el.keyFeedback, typed === TRAP
            ? 'GOLDEN... and every mask on the wall smiles at once. Those are the letters of the six that lie, Silvia: trust only what is reflected true.'
            : 'The masks stay still. Look again at the two halves of each mask on the page “The Gate of a Thousand Masks”, then read the letters of the true ones on the wall.', 'error');
          wordHints.fail();
          return;
        }
        set(KEYS.awake, 'true');
        sceneWord();
        cue('whoosh', { dur: 1.6 });   // the wall of masks opening like a curtain
        if (!cue('reveal') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        if (el.keyInput) { el.keyInput.value = WORD; el.keyInput.disabled = true; }
        if (el.speak) el.speak.disabled = true;
        feedback(el.keyFeedback, 'SILVER. The wall of masks opens like a curtain.', 'ok');
        say("SILVER... and the whole wall moved, Silvia! Every mask turned on its nail at once, like a theatre full of heads, and then it opened down the middle like a curtain. Inside: a corridor of mirrors, and three masks carved on one side only. Aurelia says the house wants us to finish them.");
        render();
        featherArm();
        if (el.hold) setTimeout(() => el.hold.focus({ preventScroll: true }), 60);
      }

      function render() {
        const awake = isAwake(), done = isDone(), n = carved();
        wordHints.refresh(); halfHints.refresh();
        if (el.count) el.count.textContent = done ? 'All three masks whole' : 'Mask ' + (shownIdx() + 1) + ' of ' + MASKS.length;
        [el.undo, el.clear].forEach((b) => { if (b) b.disabled = !awake || done || revealed || !strokes.length; });
        if (el.hold) el.hold.disabled = !awake || done || revealed;
        if (el.helpRow) el.helpRow.style.display = awake && !done && guideShown() ? '' : 'none';
        if (el.canvas) {
          el.canvas.classList.toggle('is-carved', done);
          const mask = MASKS[shownIdx()];
          el.canvas.setAttribute('aria-label', done
            ? 'Three masks made whole in the mirror.'
            : 'Mask ' + (shownIdx() + 1) + ' of 3, ' + mask.name + ': carved on its left half only, beside a mirror. Draw its right half as the mirror would show it: with a finger, the mouse, or the arrow keys, with Space to put the pen down and lift it. ' + strokes.length + (strokes.length === 1 ? ' line' : ' lines') + ' drawn; ' + litNow().whole.filter(Boolean).length + ' of ' + mask.strokes.length + ' carved lines answered.');
        }
        if (el.status) el.status.textContent = done ? '✦ The gate is open · Fragment I' : !awake ? 'The gate is shut' : 'Mask ' + (shownIdx() + 1) + ' of 3 · ' + n + ' whole';
        // the pane of glass stands in the scene only while there is a half to draw
        if (el.glass) {
          const hide = !awake || done;
          if (el.glass.hidden !== hide) { el.glass.hidden = hide; if (!hide) sizeCanvas(); else sideCaptions(); }
        }
        if (el.game) el.game.classList.toggle('is-locked', !awake);
        if (el.inner) el.inner.inert = !awake;
        if (el.wordCard) el.wordCard.classList.toggle('is-collapsed', awake);
        if (awake && el.keyFeedback && !el.keyFeedback.textContent) feedback(el.keyFeedback, 'Word spoken: ' + WORD + ' ✓', 'ok');
        if (el.hint) {
          let hint = '';
          if (!done && awake && guideShown()) hint = '✦ Aurelia: fold the page in your mind along the dotted line. Every point of the gold half lands just as far on the other side, at the same height.';
          el.hint.style.display = hint ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        dockSync();
        draw();
        hmSync();
        syncWorld();
        mood();
      }
      // the stage music fills with each mask made whole
      function mood() {
        const amb = window.EclipseAmbience;
        if (amb && amb.intensity) amb.intensity(isDone() ? 0.6 : isAwake() ? 0.35 + 0.08 * carved() : 0.3);
      }

      // ---- The gate of Tower III in 3D. The wall of masks stands at z = 0, facing +z; the corridor of mirrors runs to -z ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const GATE_W = 7.8, GATE_H = 6.4, COR_W = 3.4, COR_H = 4.2, COR_END = -15.2;
      const STATION_Z = [-4, -8, -12];   // where each half-carved mask hangs, before its own mirror
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
      let G = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const view = { snapNext: true, phase: '', wordT: 0, endT: 0, missT: 0, leanT: 0, turnT: [0, 0, 0], endTimers: [], typed: '', trapT: 0 };
      const busyOverlay = () => (cine && cine.active) || (el.howto && !el.howto.hidden);

      // ---- A mask as a painted face: Venetian gesso & glaze, gold/silver lines on the carved side, eyes cut through ----
      const SILVER_3D = '#aeb6c6', GOLD_3D = '#d9a640', IVORY_3D = '#d8cdb8';   // the carved silver, and her half in gold leaf or plain
      let porcelainBumpCache = null;
      function porcelainBumpTex(P) {
        if (porcelainBumpCache) return porcelainBumpCache;
        porcelainBumpCache = P.canvasTex(128, 128, (g, w) => {
          const r = P.rng(2099);
          g.fillStyle = '#808080'; g.fillRect(0, 0, w, w);
          for (let i = 0; i < 420; i++) {
            const x = r() * w, y = r() * w, rad = 2 + r() * 7;
            const gr = g.createRadialGradient(x, y, 0, x, y, rad);
            gr.addColorStop(0, r() < 0.5 ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)');
            gr.addColorStop(1, 'rgba(128,128,128,0)');
            g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          }
        }, true);
        return porcelainBumpCache;
      }
      function faceCanvas(mask, sides, o) {
        o = o || {};
        const S = 2, cv = document.createElement('canvas');
        cv.width = W * S; cv.height = H * S;
        const g = cv.getContext('2d');
        g.scale(S, S);
        const outline = mask.strokes[0];
        const shape = outline.map(toCanvas(-1)).concat(outline.slice().reverse().map(toCanvas(1)));
        const trace = (pts, close) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); };
        // the face, Venetian gesso lit from upper left with warm cheek glow and cool porcelain rim
        trace(shape, true);
        const gr = g.createRadialGradient(AX - 40, CY - 70, 10, AX, CY, 190);
        gr.addColorStop(0, o.tint || '#fbf6ea'); gr.addColorStop(0.65, o.mid || '#e8dcc4'); gr.addColorStop(1, o.edge || '#b8a582');
        g.fillStyle = gr; g.fill();
        g.save(); trace(shape, true); g.clip();
        [-1, 1].forEach((sgn) => {
          const cg = g.createRadialGradient(AX + sgn * 48, CY + 12, 2, AX + sgn * 48, CY + 12, 42);
          cg.addColorStop(0, 'rgba(196, 148, 128, 0.14)'); cg.addColorStop(1, 'rgba(196, 148, 128, 0)');
          g.fillStyle = cg; g.fillRect(AX + sgn * 48 - 44, CY - 30, 88, 86);
        });
        // subtle antique gesso craquelure along the lower cheeks/chin only (forehead & mirror curves stay crisp)
        g.strokeStyle = 'rgba(92, 68, 56, 0.15)'; g.lineWidth = 0.7;
        [[72, 272, 84, 294, 96, 308], [228, 274, 214, 298, 202, 312], [116, 314, 134, 326, 146, 336]].forEach(([x0, y0, x1, y1, x2, y2]) => {
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        });
        if (!sides[1]) {   // the uncarved half: smooth and blank, a little paler, waiting
          g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(AX, 0, W - AX, H);
        }
        g.restore();
        g.lineCap = 'round'; g.lineJoin = 'round';
        [-1, 1].forEach((sgn, k) => {
          if (!sides[k]) return;
          // the eye is cut through the mask
          trace(mask.strokes[1].map(toCanvas(sgn)), true);
          g.fillStyle = '#1a0c10'; g.fill();
          mask.strokes.forEach((s, i) => {
            const pts = s.map(toCanvas(sgn));
            g.strokeStyle = 'rgba(70,40,10,0.58)'; g.lineWidth = 5.6; trace(pts.map((p) => [p[0] + 1, p[1] + 1.5])); g.stroke();
            g.strokeStyle = (o.lines && o.lines[k]) || o.line || SILVER_3D; g.lineWidth = i ? 3.4 : 4.4; trace(pts); g.stroke();
            g.strokeStyle = 'rgba(255,248,236,0.74)'; g.lineWidth = 1.2; trace(pts.map((p) => [p[0] - 0.8, p[1] - 0.8])); g.stroke();
          });
        });
        return cv;
      }
      function maskGeometry(T, w) {
        const h = w * H / W, geo = new T.PlaneGeometry(w, h, 20, 24), p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i) / (w / 2), v = p.getY(i) / (h / 2);
          const forehead = 0.025 * Math.max(0, v) * (1 - u * u * 0.7);
          const nY = (v - 0.03) * 3.1;
          const nose = 0.042 * Math.exp(-u * u * 36) * Math.exp(-nY * nY);
          const cy = (v + 0.03) * 4.0, cxL = (u - 0.45) * 3.8, cxR = (u + 0.45) * 3.8;
          const cheeks = 0.022 * (Math.exp(-cxL * cxL - cy * cy) + Math.exp(-cxR * cxR - cy * cy));
          const oy = (v - 0.22) * 5.5, oxL = (u - 0.34) * 5.2, oxR = (u + 0.34) * 5.2;
          const orbits = -0.016 * (Math.exp(-oxL * oxL - oy * oy) + Math.exp(-oxR * oxR - oy * oy));
          const baseCurve = 0.145 * Math.max(0, 1 - u * u) + 0.042 * Math.max(0, 1 - v * v);
          p.setZ(i, w * (baseCurve + forehead + nose + cheeks + orbits));   // anatomical brow, orbits, cheekbones & nose ridge
        }
        geo.computeVertexNormals();
        return geo;
      }

      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.stage3d) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.stage3d, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.08; }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene();
        scene.background = new T.Color(0x05040c);
        scene.fog = new T.Fog(0x07050e, 12, 34);
        const camera = new T.PerspectiveCamera(50, 16 / 10, 0.05, 300);
        const paint = SC.paint();
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };
        const flameMap = SC.tex.flame();
        const flame = (x, y, z, s) => { const f = new T.Sprite(new T.SpriteMaterial({ map: flameMap, color: 0xffc070, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); f.scale.set(0.09 * s, 0.18 * s, 1); f.position.set(x, y, z); scene.add(f); return f; };

        // ---- Night on the plateau: a cold moon high behind thin cloud, the gate's two braziers ----
        // The moon gives its light but shows no disc: the only moon to be seen here is the one in Fragment I.
        const NIGHT = 0x1b1b44;   // the sky's horizon as it shows: outside, the plateau melts into it
        const sky = SC.sky(scene, { radius: 175, zenith: 0x04041a, mid: 0x11123c, horizon: NIGHT, glow: 0x2a3474, sun: [-0.36, 0.72, 0.6],
          cloudA: new T.Color(0.16, 0.17, 0.34), cloudB: new T.Color(0.38, 0.4, 0.62), cloudK: 0.55, disc: new T.Color(0.19, 0.23, 0.45) });
        // the fill and the rim belong to the open night: drawFrame raises them outside and puts them out in the corridor
        const lit = SC.lights(scene, { key: 0xaab8ff, keyI: 0.45, kx: -6, ky: 12, kz: 10, tx: 0, tz: 0, fill: 0x5660b4, fillI: 0, back: 0x7484e6, backI: 0,
          sky: 0x6a72a8, ground: 0x1a0c10, hemi: 0.22, amb: 0, shadowExtent: 11, shadowSize: lowPower ? 1024 : 2048 });
        const stars = new T.BufferGeometry(), sp = [], sr = P.rng(2020);
        for (let i = 0; i < 1300; i++) { const u = sr() * Math.PI * 2, v = sr() * 1.42; sp.push(Math.sin(v) * Math.cos(u) * 155, 8 + Math.cos(v) * 120, Math.sin(v) * Math.sin(u) * 155); }
        stars.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
        scene.add(new T.Points(stars, new T.PointsMaterial({ color: 0xe6e8ff, size: 0.42, sizeAttenuation: true, fog: false })));

        // the plateau: low swells of wind-packed sand round a level shelf that carries the gate and all that stands behind it
        const LAND_Z = -1, LAND_K = 0.5;
        const land = SC.terrain(scene, paint, { seed: 20, flatRadius: 15.5, size: 200, segments: lowPower ? 96 : 128 });
        land.mesh.position.z = LAND_Z; land.mesh.scale.y = LAND_K;
        land.mesh.material.color.setHex(0x3a3858); land.mesh.material.bumpScale = 0.6;   // packed hard: the wind leaves little ripple on it
        const coldRim = (mat, k) => { if (mat.userData.rim) mat.userData.rim.value.set(0x8088d0).multiplyScalar(k); };   // the kit's rim is the desert sun's
        coldRim(land.mesh.material, 0.1);
        const groundAt = (x, z) => land.heightAt(x, z - LAND_Z) * LAND_K;
        // under the tower the land is let down a little: seen from the gate, the corridor's boards must never flicker against it
        const lp = land.mesh.geometry.attributes.position;
        for (let i = 0; i < lp.count; i++) if (lp.getZ(i) + LAND_Z < -0.05 && Math.abs(lp.getX(i)) < 6.5) lp.setY(i, -1.2);
        SC.ridges(scene, { horizon: NIGHT, rings: [
          { R: 88, h: 12, baseY: -4, seed: 20, col: SC.util.hex(0x21214e), haze: 0.48 },
          { R: 115, h: 22, baseY: -4, seed: 27, col: SC.util.hex(0x181840), haze: 0.68 },
          { R: 145, h: 34, baseY: -4, seed: 33, col: SC.util.hex(0x131332), haze: 0.84 }
        ] });
        // and the stage floor of the corridor
        const wood = SC.tex.wood(0x5a3424, 20).clone();
        wood.needsUpdate = true; wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(2, 9);
        const boards = new T.Mesh(new T.PlaneGeometry(COR_W, -COR_END - 0.2), paint({ map: wood, color: 0x624436, roughness: 0.58 }));
        boards.rotation.x = -Math.PI / 2; boards.position.set(0, 0.004, (COR_END - 0.4) / 2); boards.receiveShadow = true; scene.add(boards);

        // ---- The arch of the gate: two columns and a curved lintel of carved limestone with voussoirs ----
        const rep = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry); return c; };   // the textures are shared: clone before repeating
        const stoneMat = paint({ map: rep(SC.tex.ashlar(20, 4, 3, [148, 142, 158]), 1.2, 2.2), color: 0xb6b0c4, roughness: 0.84 }, 0xb8c0ff, 0.12);
        const bronzeMat = SC.mat.bronze({ seed: 29 }, paint);
        const ironMat = SC.mat.iron({ seed: 31 }, paint);
        const goldTrim = SC.mat.gold({ seed: 20, emissive: 0x1a0e02 }, paint);
        const slateMap = P.canvasTex(256, 256, (g, w) => {
          const r = P.rng(2044);
          g.fillStyle = '#181c30'; g.fillRect(0, 0, w, w);
          for (let row = 0; row < 8; row++) for (let col = -1; col < 8; col++) {
            const x = col * 32 + (row & 1) * 16, y = row * 32, shade = Math.round(28 + r() * 18);
            g.fillStyle = 'rgb(' + shade + ',' + (shade + 4) + ',' + (shade + 22) + ')';
            g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + 31, y); g.lineTo(x + 31, y + 24);
            g.quadraticCurveTo(x + 16, y + 34, x + 1, y + 24); g.closePath(); g.fill();
            g.strokeStyle = 'rgba(8,10,20,0.65)'; g.lineWidth = 2; g.stroke();
            g.strokeStyle = 'rgba(130,145,200,0.16)'; g.lineWidth = 1;
            g.beginPath(); g.moveTo(x + 3, y + 2); g.lineTo(x + 29, y + 2); g.stroke();
          }
        });
        slateMap.wrapS = slateMap.wrapT = T.RepeatWrapping; slateMap.anisotropy = 8;
        const slateBump = P.canvasTex(256, 256, (g, w) => {
          g.fillStyle = '#505050'; g.fillRect(0, 0, w, w);
          for (let row = 0; row < 8; row++) for (let col = -1; col < 8; col++) {
            const x = col * 32 + (row & 1) * 16, y = row * 32;
            g.fillStyle = '#c8c8c8';
            g.beginPath(); g.moveTo(x + 2, y + 1); g.lineTo(x + 30, y + 1); g.lineTo(x + 30, y + 24);
            g.quadraticCurveTo(x + 16, y + 32, x + 2, y + 24); g.closePath(); g.fill();
          }
        }, true);
        slateBump.wrapS = slateBump.wrapT = T.RepeatWrapping;
        [-1, 1].forEach((sd) => {
          const col = SC.props.column(paint, stoneMat, { height: GATE_H - 0.2, seed: 20 + sd });
          col.position.set(sd * (GATE_W / 2 + 0.45), 0, 0.2); col.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(col);
          solid(new T.BoxGeometry(1.16, 0.24, 1.08), stoneMat, sd * (GATE_W / 2 + 0.45), GATE_H - 1.24, 0.2);
        });
        const archRX = GATE_W / 2 + 0.45, archRY = archRX * 0.45;
        const lintel = solid(new T.TorusGeometry(archRX, 0.3, 12, 42, Math.PI), stoneMat, 0, GATE_H - 1.2, 0.2);
        lintel.scale.y = 0.45;
        const archLipOut = solid(new T.TorusGeometry(archRX + 0.28, 0.06, 8, 42, Math.PI), bronzeMat, 0, GATE_H - 1.2, 0.44);
        archLipOut.scale.y = 0.45;
        for (let vi = 1; vi < 14; vi++) {
          if (vi === 7) continue;   // keystone owns the crown
          const a = Math.PI * vi / 14;
          const vx = Math.cos(a) * archRX, vy = (GATE_H - 1.2) + Math.sin(a) * archRY;
          const vox = solid(new T.BoxGeometry(0.32, 0.56, 0.72), stoneMat, vx, vy, 0.22);
          vox.rotation.z = -Math.atan2(archRY * Math.cos(a), archRX * Math.sin(a));
        }

        // ---- The foot of Tower III round the arch: cut stone, a pier and a hanging cloth on each side, a carved band, a cornice ----
        // the broad walls are of large cut stone with fine joints (the kit's coursed masonry reads as brick at this size)
        const cutStone = (relief) => {
          const cv = document.createElement('canvas'); cv.width = cv.height = 512;
          const g = cv.getContext('2d'), r = P.rng(2026);
          g.fillStyle = relief ? '#2c2c2c' : '#4c4654'; g.fillRect(0, 0, 512, 512);
          for (let row = 0; row < 8; row++) for (let k = -1; k < 4; k++) {
            const x = k * 128 + (row & 1) * 64, y = row * 64, tone = r();
            const draw = (dx) => {
              if (relief) { const v = 176 + Math.round(tone * 40); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; }
              else g.fillStyle = 'rgb(' + Math.round(178 + tone * 34) + ',' + Math.round(168 + tone * 32) + ',' + Math.round(160 + tone * 30) + ')';
              g.fillRect(x + dx + 2, y + 2, 124, 60);
              g.fillStyle = relief ? 'rgba(255,255,255,0.35)' : 'rgba(255,250,240,0.16)'; g.fillRect(x + dx + 2, y + 2, 124, 3);
              g.fillStyle = relief ? 'rgba(0,0,0,0.35)' : 'rgba(40,30,40,0.2)'; g.fillRect(x + dx + 2, y + 58, 124, 4);
            };
            draw(0); if (x + 128 > 512) draw(-512);   // a block that runs off the right edge comes back on the left, so the wall tiles
          }
          for (let i = 0; i < 2600; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.03 + r() * 0.06) + ')'; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
          if (!relief) for (let i = 0; i < 9; i++) {   // old rain has left its stains
            const x = r() * 512, y = r() * 512, rad = 40 + r() * 70, gr = g.createRadialGradient(x, y, 2, x, y, rad);
            gr.addColorStop(0, 'rgba(40,34,50,0.2)'); gr.addColorStop(1, 'rgba(40,34,50,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          }
          const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
          if (!relief) t.encoding = T.sRGBEncoding;
          return t;
        };
        const ashlar = { map: cutStone(false), bump: cutStone(true) }, rough = SC.tex.masonry(20, 6, 4), long = SC.tex.masonry(22, 1, 3);
        const coursed = (ms, rx, ry, color) => paint({ map: rep(ms.map, rx, ry), bumpMap: rep(ms.bump, rx, ry), bumpScale: 1.1, color }, 0xb8c0ff, 0.1);
        const FRONT_W = 11.6, FRONT_H = 8.2, PIER_X = 5.72, BAY_X = 9.4;   // half the width of the front, its height, the middle of a pier and of the bay beyond it
        const wallMat = coursed(ashlar, 1.9, 2.3, 0x5a5674), pierMat = coursed(rough, 1.1, 3.1, 0x5e5878);
        const trimAshlar = SC.tex.ashlar(24, 3, 2, [120, 114, 140]);
        const trimMat = paint({ map: rep(trimAshlar, 1.4, 1.4), color: 0x9c98ba, roughness: 0.82 }, 0xb8c0ff, 0.14);
        const bandMat = coursed(long, 4, 1, 0x646080), flankMat = coursed(ashlar, 7.5, 2.3, 0x46425e);   // the long stones of a plinth or a cornice
        // The depth buffer behind the post look is coarse (about a hand at twenty paces): whatever lies on a wall stands well clear of it
        const voidMat = new T.MeshBasicMaterial({ color: 0x0a0814, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -1 });
        const wingMat = coursed(rough, 0.8, 3.1, 0x545070), turretMat = coursed(ashlar, 2.2, 3.5, 0x545070);
        const roofMatTurret = paint({ map: rep(slateMap, 6, 3), bumpMap: rep(slateBump, 6, 3), bumpScale: 0.8, color: 0x8a92b8, roughness: 0.62, metalness: 0.14 }, 0x8e9cff, 0.25);
        const roofMatDrum = paint({ map: rep(slateMap, 14, 5), bumpMap: rep(slateBump, 14, 5), bumpScale: 0.8, color: 0x8a92b8, roughness: 0.62, metalness: 0.14 }, 0x8e9cff, 0.25);
        const stone = (w, h, d, mat, x, y, z) => solid(new T.BoxGeometry(w, h, d), mat, x, y, z);
        // a mass too far or too high for the moon's shadow map: it neither casts nor takes one
        const mass = (geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); return m; };
        const put = new T.Object3D();
        const many = (geo, mat, list, shadow) => {   // list of [x, y, z, yaw]
          const m = new T.InstancedMesh(geo, mat, list.length);
          list.forEach((q, i) => { put.position.set(q[0], q[1], q[2]); put.rotation.set(0, q[3] || 0, 0); put.updateMatrix(); m.setMatrixAt(i, put.matrix); });
          m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.castShadow = !!shadow; scene.add(m);
          return m;
        };
        const archGeo = (w, h) => { const s = new T.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); return new T.ShapeGeometry(s, 10); };
        const banners = [];
        [-1, 1].forEach((sd) => {
          stone(FRONT_W - 4.8, FRONT_H, 1.2, wallMat, sd * (4.8 + FRONT_W) / 2, FRONT_H / 2, -0.4);
          // the pier and its wing stand proud of the wall: when the gate is open, the half of the wall of masks that slid aside is behind them
          stone(2.05, 5.9, 0.3, pierMat, sd * PIER_X, 3.65, 0.35);
          stone(1.5, 5.9, 0.22, wingMat, sd * 7.495, 3.65, 0.31);
          stone(FRONT_W + 0.15 - 4.95, 0.7, 0.55, bandMat, sd * (FRONT_W + 0.15 + 4.95) / 2, 0.35, 0.475);
          stone(FRONT_W + 0.1 - 4.7, 0.3, 0.5, bandMat, sd * (FRONT_W + 0.1 + 4.7) / 2, 6.75, 0.45);
          // a round stair turret closes each corner of the front and stands up against the stars
          solid(new T.CylinderGeometry(1.25, 1.32, 12.6, 22, 1, true), turretMat, sd * (FRONT_W + 0.2), 6.3, -0.2);
          solid(new T.CylinderGeometry(1.5, 1.3, 0.4, 22), bandMat, sd * (FRONT_W + 0.2), 12.6, -0.2);
          mass(new T.ConeGeometry(1.62, 2.9, 24), roofMatTurret, sd * (FRONT_W + 0.2), 14.25, -0.2);
          mass(new T.TorusGeometry(0.11, 0.03, 8, 16), bronzeMat, sd * (FRONT_W + 0.2), 15.65, -0.2).rotation.x = Math.PI / 2;
          mass(new T.ConeGeometry(0.06, 0.72, 10), bronzeMat, sd * (FRONT_W + 0.2), 16.0, -0.2);
          // between the pier and the turret, a blind niche with an urn in it
          const niche = new T.Mesh(archGeo(1.3, 3.4), voidMat); niche.position.set(sd * BAY_X, 1.7, 0.33); scene.add(niche);
          const hood = solid(new T.TorusGeometry(0.73, 0.09, 8, 20, Math.PI), trimMat, sd * BAY_X, 4.45, 0.36);
          hood.scale.z = 2;
          hood.castShadow = false;
          [-1, 1].forEach((j) => stone(0.18, 2.75, 0.34, trimMat, sd * BAY_X + j * 0.73, 3.075, 0.37));
          stone(1.75, 0.14, 0.62, trimMat, sd * BAY_X, 1.63, 0.51);
          try {
            const urn = SC.props.amphora(paint, { scale: 1.35, body: 0x6a6480, band: 0x2a2440, seed: 20 });
            urn.position.set(sd * BAY_X, 1.7, 0.52); urn.rotation.y = sd * 0.7; scene.add(urn);
          } catch (e) { /* the niche stays empty */ }
          // a long cloth with the Order's sign hangs on the pier, over the brazier, and takes the wind
          try {
            const b = SC.props.banner(paint, { width: 0.9, height: 3.0, color: 0x4a2058, color2: 0x36163f, wind: [0.7, 0, 1.5] });
            b.position.set(sd * PIER_X, 6.5, 0.72); scene.add(b);
            banners.push(b);
          } catch (e) { /* bare stone */ }
          // the flank of the tower goes back into the dark
          mass(new T.BoxGeometry(1.2, FRONT_H, 28), flankMat, sd * (FRONT_W - 0.6), FRONT_H / 2, -15);
        });
        stone(9.6, FRONT_H - 6.6, 1.2, coursed(ashlar, 2.7, 0.45, 0x5a5674), 0, (FRONT_H + 6.6) / 2, -0.4);
        // Sculpted keystone inlaid with the Order's bronze Eclipse medallion ◐
        stone(0.56, 0.78, 0.46, trimMat, 0, 7.12, 0.46);
        stone(0.68, 0.14, 0.54, bandMat, 0, 7.50, 0.46);
        solid(new T.TorusGeometry(0.16, 0.024, 8, 24), bronzeMat, 0, 7.12, 0.70);
        solid(new T.CircleGeometry(0.145, 24), paint({ map: SC.tex.eclipse(0xf2c25c, 0x22162a), metalness: 0.85, roughness: 0.3 }, 0xfff0b0, 0.25), 0, 7.12, 0.705);
        stone(FRONT_W * 2 + 0.3, 0.12, 0.34, bandMat, 0, 7.46, 0.3);
        // the band under the cornice: lozenges cut in the stone, one raised and one sunk, like a harlequin's coat
        const lozenges = (relief) => {
          const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
          const g = cv.getContext('2d');
          g.fillStyle = relief ? '#707070' : '#aaa3b8'; g.fillRect(0, 0, 256, 128);
          for (let i = -1; i <= 8; i++) {
            const cx = i * 32, up = (i & 1) === 0;
            g.beginPath(); g.moveTo(cx, 12); g.lineTo(cx + 32, 64); g.lineTo(cx, 116); g.lineTo(cx - 32, 64); g.closePath();
            g.fillStyle = relief ? (up ? '#d8d8d8' : '#3c3c3c') : (up ? '#d2cbe0' : '#847d98'); g.fill();
            g.lineWidth = 4; g.strokeStyle = relief ? '#181818' : '#5a5470'; g.stroke();
          }
          g.fillStyle = relief ? '#b0b0b0' : '#bcb5ca'; g.fillRect(0, 0, 256, 9); g.fillRect(0, 119, 256, 9);
          const t = new T.CanvasTexture(cv); t.wrapS = T.RepeatWrapping; t.repeat.set(6, 1); t.anisotropy = 8;
          if (!relief) t.encoding = T.sRGBEncoding;
          return t;
        };
        stone(FRONT_W * 2, 0.46, 0.12, paint({ map: lozenges(false), bumpMap: lozenges(true), bumpScale: 1.2, color: 0x6a6686 }, 0xb8c0ff, 0.1), 0, 7.75, 0.26);
        many(new T.BoxGeometry(0.15, 0.17, 0.24), bandMat, Array.from({ length: 72 }, (_, i) => [-FRONT_W + 0.16 + i * (FRONT_W * 2 - 0.32) / 71, FRONT_H - 0.1, 0.32]), true);
        stone(FRONT_W * 2 + 1, 0.3, 1.05, bandMat, 0, FRONT_H + 0.15, 0.22);
        // a parapet with a post and an urn every few paces
        stone(FRONT_W * 2, 0.7, 0.35, coursed(ashlar, 6.4, 0.2, 0x5a5674), 0, FRONT_H + 0.65, 0.1);
        const posts = Array.from({ length: 9 }, (_, i) => -FRONT_W + 0.26 + i * (FRONT_W * 2 - 0.52) / 8);
        many(new T.BoxGeometry(0.52, 0.95, 0.52), trimMat, posts.map((x) => [x, FRONT_H + 0.775, 0.1]));
        many(new T.LatheGeometry([[0.001, 0], [0.13, 0.02], [0.07, 0.1], [0.2, 0.3], [0.21, 0.42], [0.11, 0.54], [0.15, 0.6], [0.001, 0.62]].map((q) => new T.Vector2(q[0], q[1])), 12), trimMat, posts.map((x) => [x, FRONT_H + 1.25, 0.1]));

        // ---- The tower above: a house with a row of blind arches over the gate, then the round tower and its pointed roof ----
        const TIER_Y = FRONT_H + 1.0, TIER_H = 4.4, DRUM_Y = TIER_Y + TIER_H + 0.3, DRUM_H = 12, DRUM_Z = -10, DRUM_R = 6.6;   // the house is kept low, so that the round tower shows when she looks up
        const upperMat = coursed(ashlar, 5.6, 1.2, 0x403c58);
        mass(new T.BoxGeometry(FRONT_W * 2 - 2.8, TIER_H, 26), upperMat, 0, TIER_Y + TIER_H / 2, -15.5);
        mass(new T.BoxGeometry(FRONT_W * 2 - 2, 0.35, 26.8), bandMat, 0, TIER_Y + TIER_H + 0.17, -15.5);
        many(archGeo(1.2, 3.2), voidMat, Array.from({ length: 9 }, (_, i) => [-8.8 + i * 2.2, TIER_Y + 0.6, -2.24]));
        many(new T.CylinderGeometry(0.17, 0.19, 3.3, 10), trimMat, Array.from({ length: 10 }, (_, i) => [-9.9 + i * 2.2, TIER_Y + 2.25, -2.2]));
        mass(new T.BoxGeometry(17, 24, 11), coursed(ashlar, 4.7, 6.7, 0x343048), 0, 12, -23.5);   // the stage house at the back
        mass(new T.CylinderGeometry(DRUM_R - 0.2, DRUM_R + 0.2, DRUM_H, 40, 1, true), coursed(ashlar, 11.5, 3.3, 0x3c3854), 0, DRUM_Y + DRUM_H / 2, DRUM_Z);
        const round = (n, r, y, turn) => Array.from({ length: n }, (_, i) => { const a = (i + (turn || 0)) / n * Math.PI * 2; return [Math.sin(a) * r, y, DRUM_Z + Math.cos(a) * r, a]; });
        many(new T.BoxGeometry(0.45, DRUM_H, 0.9), trimMat, round(16, DRUM_R + 0.25, DRUM_Y + DRUM_H / 2));
        many(archGeo(0.8, 3.0), voidMat, round(16, DRUM_R + 0.4, DRUM_Y + 2.2, 0.5));
        mass(new T.CylinderGeometry(DRUM_R + 0.5, DRUM_R + 0.25, 0.45, 40), trimMat, 0, DRUM_Y + DRUM_H + 0.22, DRUM_Z);
        const roofTop = DRUM_Y + DRUM_H + 0.45 + 5.2;
        mass(new T.ConeGeometry(DRUM_R + 0.7, 5.2, 40), roofMatDrum, 0, roofTop - 2.6, DRUM_Z);
        mass(new T.CylinderGeometry(0.05, 0.09, 3.2, 8), bronzeMat, 0, roofTop + 1.5, DRUM_Z);
        mass(new T.SphereGeometry(0.16, 12, 10), bronzeMat, 0, roofTop + 2.95, DRUM_Z);

        // ---- Before the gate: a half round of old flagstones, a worn sill, the last slabs of the road, rocks and dry scrub ----
        const flags = SC.tex.flagDisc(5);
        const court = new T.Mesh(new T.CircleGeometry(9.6, 48, Math.PI, Math.PI),
          paint({ map: flags.map, bumpMap: flags.bump, bumpScale: 1.1, alphaTest: 0.5, color: 0x4e4a66, polygonOffset: true, polygonOffsetFactor: -2 }, 0xb8c0ff, 0.08));
        court.rotation.x = -Math.PI / 2; court.position.set(0, 0.012, 0.2); court.receiveShadow = true; scene.add(court);
        stone(GATE_W + 1.3, 0.03, 1.5, paint({ map: rep(trimAshlar, 4.2, 0.8), color: 0x7a7698, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4 }, 0xb8c0ff, 0.08), 0, 0.004, -0.05).castShadow = false;
        const rr = P.rng(2041), slabs = [];
        for (let z = 9.6; z < 46; z += 0.98) [-1.15, 0, 1.15].forEach((x) => { if (rr() < 0.82 - z * 0.008) { const sx = x + (rr() - 0.5) * 0.3, sz = z + (rr() - 0.5) * 0.25; slabs.push([sx, groundAt(sx, sz) + 0.02, sz, (rr() - 0.5) * 0.3]); } });
        many(new T.PlaneGeometry(1.02, 0.8).rotateX(-Math.PI / 2), paint({ map: rep(trimAshlar, 0.6, 0.5), color: 0x767294, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -3 }, 0xb8c0ff, 0.08), slabs).receiveShadow = true;
        let rockMat = null;
        const crag = (x, z, scale, seed, turn) => {
          const rk = SC.props.rocks(paint, { seed, scale, count: lowPower ? 3 : 5 });
          rk.traverse((o) => {   // one cold stone for every rock of the plateau
            if (!o.isMesh) return;
            if (!rockMat) { rockMat = o.material; rockMat.color.setHex(0x46425e); coldRim(rockMat, 0.14); }
            o.material = rockMat;
          });
          rk.position.set(x, groundAt(x, z) - 0.04, z); rk.rotation.y = turn; scene.add(rk);
        };
        // none of them stands where she can bring the camera (see bindPointer), nor between it and the wall of masks
        [[-6.25, 1.05, 0.42, 3, 1.1], [6.2, 1.0, 0.36, 4, 2.6], [-13.6, 3.2, 1.3, 5, 0.4], [14.2, 3.8, 1.6, 6, 2.2], [-15, 9, 2.3, 7, 1.7], [15.6, 8.4, 2.0, 8, 0.2],
          [-21, 1.5, 3.6, 9, 3.0], [22.5, 0.5, 3.2, 10, 1.2], [-31, -8, 5, 11, 0.7], [32, -12, 5.5, 12, 2.4],
          [-7, 24, 2.4, 13, 0.5], [6.5, 30, 3.0, 14, 1.9], [-16, 36, 4, 15, 2.8], [14, 42, 4.5, 16, 0.9]].forEach((c) => crag(c[0], c[1], c[2], c[3], c[4]));
        // pebbles, dry tufts and scrub over the plateau; whatever falls where the tower stands, or on the ground she can bring the
        // camera down to (a tuft against the lens would hide the wall of masks), is put out of sight under the land
        const kept = (x, z) => (z < 0.8 ? Math.abs(x) > FRONT_W + 2.5 : Math.hypot(x, z) > 19.5 || Math.abs(Math.atan2(x, z)) > 0.9);
        SC.scatter(scene, paint, (x, z) => (kept(x, z) ? groundAt(x, z) : -40),
          { cx: 0, cz: 6, clear: 6.8, pebbles: lowPower ? 150 : 260, tufts: lowPower ? 200 : 380, scrub: lowPower ? 12 : 22, seed: 20 })
          .forEach((m) => { m.material.color.setHex(0x8682a6); coldRim(m.material, 0.05); });   // their colours are the day's
        // the air: dust and blown sand crossing the forecourt, and a low mist lying against the flanks
        let air = null;
        try {
          const n0 = scene.children.length;
          air = SC.air(scene, { cz: 12, dust: lowPower ? 40 : 70, sand: lowPower ? 60 : 110, birds: 0, seed: 20 });
          scene.children.slice(n0).forEach((o) => { if (o.isPoints) { o.material.color.set(0xa8a4d0); o.material.opacity *= 0.45; } });   // the kit's motes are lit by day
        } catch (e) { air = null; }
        const mistBankTex = P.canvasTex(256, 128, (g, w, h) => {
          const r = P.rng(2088);
          g.clearRect(0, 0, w, h);
          for (let i = 0; i < 14; i++) {
            const cx = w * (0.14 + r() * 0.72), cy = h * (0.28 + r() * 0.44);
            const rx = w * (0.12 + r() * 0.2), ry = h * (0.14 + r() * 0.18);
            g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
            const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
            gr.addColorStop(0, 'rgba(205,212,255,0.22)'); gr.addColorStop(0.55, 'rgba(155,165,230,0.08)'); gr.addColorStop(1, 'rgba(130,140,210,0)');
            g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
            g.restore();
          }
        });
        const mist = [
          [-12, 0.8, 4, 13, 2.8, 0.12, 0.045, 3.2, 0], [13, 0.9, 5, 14, 3.0, 0.11, 0.04, 3.5, 1.4],
          [-17, 1.1, 12, 16, 3.4, 0.13, 0.036, 4.0, 2.6], [18, 1.2, 13, 16, 3.4, 0.12, 0.038, 3.8, 3.9],
          [-9, 1.4, 22, 18, 3.8, 0.12, 0.032, 4.4, 5.1], [10, 1.5, 26, 20, 4.2, 0.13, 0.03, 4.6, 0.7],
          [-24, 1.6, -2, 18, 4.0, 0.11, 0.034, 4.2, 2.2], [25, 1.6, -4, 19, 4.2, 0.11, 0.031, 4.5, 4.4],
          [-32, 2.2, 18, 22, 4.8, 0.10, 0.025, 5.0, 1.1], [30, 2.4, 20, 24, 5.0, 0.10, 0.024, 5.2, 3.3],
          [-18, 2.5, 34, 24, 5.2, 0.09, 0.022, 5.5, 5.6], [20, 2.6, 38, 24, 5.2, 0.09, 0.02, 5.5, 2.0],
          [0, 1.9, 32, 22, 4.5, 0.08, 0.028, 4.8, 4.8], [-2, 0.7, 16, 12, 2.4, 0.08, 0.05, 3.0, 3.1]
        ].map((q) => {
          const s = new T.Sprite(new T.SpriteMaterial({ map: mistBankTex, color: 0x52589c, transparent: true, opacity: q[5], depthWrite: false, fog: false }));
          s.position.set(q[0], q[1], q[2]); s.scale.set(q[3], q[4], 1);
          s.userData = { x: q[0], y: q[1], op: q[5], spd: q[6], amp: q[7], ph: q[8] };
          scene.add(s); return s;
        });
        const pSnowN = lowPower ? 80 : 160, pSnowPos = new Float32Array(pSnowN * 3), pFlakes = [];
        const pSnowRng = P.rng(2099);
        for (let i = 0; i < pSnowN; i++) {
          const fx = (pSnowRng() - 0.5) * 34, fy = 0.2 + pSnowRng() * 11, fz = 0.6 + pSnowRng() * 26;
          pFlakes.push({ x: fx, y: fy, z: fz, vy: 0.35 + pSnowRng() * 0.55, vx: 0.65 + pSnowRng() * 0.85, ph: pSnowRng() * 6.28 });
          pSnowPos[i * 3] = fx; pSnowPos[i * 3 + 1] = fy; pSnowPos[i * 3 + 2] = fz;
        }
        const pSnowGeo = new T.BufferGeometry(); pSnowGeo.setAttribute('position', new T.BufferAttribute(pSnowPos, 3));
        const pSnowMat = new T.PointsMaterial({ map: glowTex, color: 0xdce4ff, size: 0.11, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
        const plateauSnow = new T.Points(pSnowGeo, pSnowMat); plateauSnow.frustumCulled = false; scene.add(plateauSnow);
        // two braziers burn before the gate (each has its own fire and light)
        const braziers = [];
        [-1, 1].forEach((sd) => {
          try {
            const b = SC.props.brazier(paint, { intensity: 1.1, range: 8 });
            b.position.set(sd * (GATE_W / 2 + 1.4), 0, 1.4); scene.add(b);
            braziers.push({ b, ph: sd * 2.1 });
          } catch (e) { /* the gate stands in moonlight alone */ }
        });

        // ---- The wall of masks: two halves that part like a curtain; every mask on its own nail ----
        const porcelainBump = porcelainBumpTex(P);
        const velvet = paint({ map: rep(SC.tex.damask(0x360b18, 0x6a1c38, 20), 1.8, 2.6) }, 0x805070, 0.1);
        const halves = [-1, 1].map((sd) => {
          const half = new T.Group(); scene.add(half);
          solid(new T.BoxGeometry(GATE_W / 2, GATE_H - 0.2, 0.18), velvet, sd * GATE_W / 4, (GATE_H - 0.2) / 2, -0.12, half);
          solid(new T.BoxGeometry(0.036, GATE_H - 0.22, 0.04), goldTrim, sd * 0.018, (GATE_H - 0.2) / 2, -0.02, half).castShadow = false;
          // gilt border framing the central cabinet of the twelve great masks (splits cleanly down the seam)
          solid(new T.BoxGeometry(1.98, 0.048, 0.05), goldTrim, sd * 0.99, 5.26, -0.018, half).castShadow = false;
          solid(new T.BoxGeometry(1.98, 0.048, 0.05), goldTrim, sd * 0.99, 1.62, -0.018, half).castShadow = false;
          solid(new T.BoxGeometry(0.052, 3.69, 0.05), goldTrim, sd * 1.98, 3.44, -0.018, half).castShadow = false;
          return half;
        });
        const gateGeo = maskGeometry(T, 0.5);
        const kinds = [0, 1, 2].map((k) => {
          const tex = new T.CanvasTexture(faceCanvas(MASKS[k], [true, true], { tint: ['#fbf6ea', '#f4ecf8', '#fff1dc'][k] }));
          tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
          return paint({ map: tex, bumpMap: porcelainBump, bumpScale: 0.2, roughness: 0.4, metalness: 0.04, clearcoat: 0.22, clearcoatRoughness: 0.34, alphaTest: 0.5, side: T.DoubleSide }, 0xd8c8ff, 0.3);
        });
        const slots = [];
        const COLS = 12, ROWS = 9;
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const x = -GATE_W / 2 + 0.33 + c * (GATE_W - 0.66) / (COLS - 1), y = 0.62 + r * 0.66;
            if (y > GATE_H - 0.9 - 0.9 * (Math.abs(x) / (GATE_W / 2)) ** 4) continue;   // the arch cuts the top corners
            if (Math.abs(x) < 2.1 && y > 1.6 && y < 5.3) continue;                          // room for the twelve great masks
            slots.push({ x, y, side: x < 0 ? 0 : 1, kind: (r * 5 + c * 3) % 3, delay: (Math.abs(x) * 0.12 + (ROWS - r) * 0.07) * (0.8 + 0.4 * ((r * 7 + c * 13) % 5) / 5), tilt: ((r * 11 + c * 7) % 7 - 3) * 0.03 });
          }
        }
        const inst = [];
        [0, 1].forEach((side) => [0, 1, 2].forEach((k) => {
          const list = slots.filter((s) => s.side === side && s.kind === k);
          if (!list.length) return;
          const m = new T.InstancedMesh(gateGeo, kinds[k], list.length);
          m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
          halves[side].add(m);
          inst.push({ m, list });
        }));
        const dummy = new T.Object3D();
        function poseMasks(turnT) {
          inst.forEach(({ m, list }) => {
            list.forEach((s, i) => {
              const u = turnT == null ? 0 : clamp((turnT - s.delay) / 1.1, 0, 1);
              dummy.position.set(s.x, s.y, 0.04);
              dummy.rotation.set(0, Math.PI * 2 * ease(u), s.tilt);
              dummy.updateMatrix();
              m.setMatrixAt(i, dummy.matrix);
            });
            m.instanceMatrix.needsUpdate = true;
          });
        }
        poseMasks(null);

        // ---- The twelve great masks, in the order of the page: plain faces (the flaws are only on paper), a letter on each brow ----
        const greatGeo = maskGeometry(T, 0.84);
        const TRUE_AT = [0, 2, 5, 6, 8, 11];   // the six true ones, in the order of SILVER
        const great = GREAT.map((ch, i) => {
          const col = i % 4, row = Math.floor(i / 4), x = -1.44 + col * 0.96, y = 4.62 - row * 1.18;
          const k = TRUE_AT.indexOf(i);
          // its face, and (for a liar) the same face with a grin cut under it, for the moment she speaks their word
          const face = (grin) => {
            const cv = faceCanvas(MASKS[0], [true, true], { tint: '#fbf3e2' });
            const g = cv.getContext('2d');
            g.font = '700 84px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
            g.fillStyle = 'rgba(255,248,230,0.9)'; g.fillRect(AX - 38, CY - 142, 76, 84);   // a smooth brow, the letter cut into it
            g.fillStyle = 'rgba(70,30,10,0.5)'; g.fillText(ch, AX + 2, CY - 98 + 3);
            g.fillStyle = '#8a1c12'; g.fillText(ch, AX, CY - 98);
            if (grin) {
              g.lineCap = 'round';
              g.beginPath(); g.moveTo(AX - 50, CY + 58); g.quadraticCurveTo(AX, CY + 112, AX + 50, CY + 58); g.quadraticCurveTo(AX, CY + 84, AX - 50, CY + 58);
              g.fillStyle = '#1a0c10'; g.fill();
              g.strokeStyle = SILVER_3D; g.lineWidth = 3.4; g.stroke();
            }
            const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
            return tex;
          };
          const tex = face(false), grin = k < 0 ? face(true) : null;
          const mat = paint({ map: tex, bumpMap: porcelainBump, bumpScale: 0.2, roughness: 0.38, metalness: 0.04, clearcoat: 0.2, clearcoatRoughness: 0.34, alphaTest: 0.5, side: T.DoubleSide }, 0xffd9a0, 0.28);
          const m = new T.Mesh(greatGeo, mat); m.castShadow = true; m.receiveShadow = true;
          m.position.set(x, y, 0.05);
          const halfGroup = halves[x < 0 ? 0 : 1];
          halfGroup.add(m);
          const nailPin = solid(new T.CylinderGeometry(0.014, 0.01, 0.08, 6), ironMat, x, y + 0.38, 0.02, halfGroup);
          nailPin.rotation.x = Math.PI / 2; nailPin.castShadow = false;
          return { m, mat, tex, grin, ch, k, x, y, gl: 0, delay: Math.abs(x) * 0.12 + (2 - row) * 0.1, ph: i * 1.7 };
        });
        // two wrought-iron lanterns hang inside the arch shoulders, casting warm light on the wall of masks
        const lGlassMat = new T.MeshBasicMaterial({ color: 0xffc878, transparent: true, opacity: 0.85, toneMapped: false });
        const lanterns = [-1, 1].map((sd) => {
          const lx = sd * 3.25, ly = 5.14, lz = 0.54;
          const lg = new T.Group(); lg.position.set(lx, ly, lz); scene.add(lg);
          solid(new T.CylinderGeometry(0.012, 0.012, 0.62, 6), ironMat, 0, 0.45, 0, lg).castShadow = false;
          solid(new T.ConeGeometry(0.16, 0.14, 6), ironMat, 0, 0.16, 0, lg);
          solid(new T.CylinderGeometry(0.14, 0.1, 0.06, 6), ironMat, 0, -0.15, 0, lg);
          for (let ri = 0; ri < 4; ri++) {
            const ra = ri * Math.PI / 2 + Math.PI / 4;
            solid(new T.CylinderGeometry(0.008, 0.008, 0.26, 4), ironMat, Math.cos(ra) * 0.11, 0.0, Math.sin(ra) * 0.11, lg).castShadow = false;
          }
          lg.add(new T.Mesh(new T.CylinderGeometry(0.085, 0.072, 0.22, 8), lGlassMat));
          const lHalo = glow(0xffaa48, 0.42); lHalo.scale.set(0.65, 0.65, 1); lg.add(lHalo);
          const l = new T.PointLight(0xffb060, 0.9, 6.2, 1.6); l.position.set(sd * 1.15, 3.6, 1.45); scene.add(l);
          return l;
        });
        const poseGreat = (turnT, t) => great.forEach((gm) => {
          const u = turnT == null ? 0 : clamp((turnT - gm.delay) / 1.1, 0, 1);
          gm.m.rotation.y = Math.PI * 2 * ease(u);
          gm.mat.emissiveIntensity = 0.24 + 0.08 * Math.sin(t * 7.3 + gm.ph) * Math.sin(t * 2.9 + gm.ph * 0.5);
        });

        // ---- The corridor of mirrors: damask brocade, oak wainscoting, mitred gilt mirrors, turned brass candlesticks ----
        const corridor = new T.Group(); scene.add(corridor);
        const damaskCor = SC.tex.damask(0x2e0d1a, 0x64223a, 202);
        const plaster = paint({ map: rep(damaskCor, 9, 2), roughness: 0.92 }, 0x60384c, 0.08);
        const endWallMat = paint({ map: rep(damaskCor, 2.2, 2.2), roughness: 0.92 }, 0x60384c, 0.08);
        const zF = -0.7, zB = COR_END - 0.2, cLen = zF - zB, cMid = (zF + zB) / 2;   // the corridor starts behind the curtain
        [-1, 1].forEach((sd) => solid(new T.BoxGeometry(0.2, COR_H, cLen), plaster, sd * (COR_W / 2 + 0.1), COR_H / 2, cMid, corridor));
        solid(new T.BoxGeometry(COR_W + 0.4, 0.2, cLen), paint({ map: rep(SC.tex.wood(0x24120c, 22), 2, 7), color: 0x5c443c, roughness: 0.78 }), 0, COR_H + 0.1, cMid, corridor).castShadow = false;
        // the back of the stage behind the arch: wine damask with a corridor-shaped door in it
        const sideW = GATE_W / 2 + 0.9 - COR_W / 2 - 0.2;
        [-1, 1].forEach((sd) => solid(new T.BoxGeometry(sideW, GATE_H + 0.6, 0.3), endWallMat, sd * (COR_W / 2 + 0.2 + sideW / 2), (GATE_H + 0.6) / 2, -0.55, corridor));
        solid(new T.BoxGeometry(COR_W + 0.4, GATE_H + 0.6 - COR_H, 0.3), endWallMat, 0, COR_H + (GATE_H + 0.6 - COR_H) / 2, -0.55, corridor);
        const gilt = goldTrim;
        const woodCorTex = SC.tex.wood(0x3a2016, 21);
        const darkWood = paint({ map: rep(woodCorTex, 4, 1), color: 0x866858, roughness: 0.64 }, 0x805030, 0.1);
        const panelWood = paint({ map: rep(woodCorTex, 10, 1), color: 0x765a4c, roughness: 0.68 }, 0x805030, 0.08);
        const glassTex = P.canvasTex(256, 512, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, w, h);
          gr.addColorStop(0, '#44345a'); gr.addColorStop(0.36, '#1a1228'); gr.addColorStop(0.49, '#6e5c82'); gr.addColorStop(0.6, '#1c142a'); gr.addColorStop(1, '#322444');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          const r = P.rng(77);
          for (let i = 0; i < 140; i++) { g.fillStyle = 'rgba(210,192,232,' + (r() * 0.055) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
          // aged silvering edge patina
          const vg = g.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, h * 0.56);
          vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,6,18,0.52)');
          g.fillStyle = vg; g.fillRect(0, 0, w, h);
          g.strokeStyle = 'rgba(220,210,240,0.16)'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12);
        });
        const glassMat = new T.MeshPhysicalMaterial({ color: 0xa090b8, map: glassTex, roughness: 0.08, metalness: 0.62, clearcoat: 0.86, clearcoatRoughness: 0.1, envMapIntensity: 1.5, emissive: 0xffffff, emissiveMap: glassTex, emissiveIntensity: 0.22 });
        const cornerBossGeo = new T.CylinderGeometry(0.068, 0.078, 0.09, 10);
        const cornerStudGeo = new T.SphereGeometry(0.032, 8, 6);
        function mirror(w, h, parent, crest) {
          const g = new T.Group();
          solid(new T.PlaneGeometry(w, h), glassMat, 0, 0, 0, g).castShadow = false;
          // closed-corner baroque gilt frame + recessed inner bronze slip + corner medallions
          [
            [0, h / 2 + 0.055, w + 0.24, 0.11], [0, -h / 2 - 0.055, w + 0.24, 0.11],
            [-w / 2 - 0.055, 0, 0.11, h + 0.04], [w / 2 + 0.055, 0, 0.11, h + 0.04]
          ].forEach(([x, y, bw, bh]) => { solid(new T.BoxGeometry(bw, bh, 0.075), gilt, x, y, 0.02, g).castShadow = false; });
          [
            [0, h / 2 + 0.016, w + 0.06, 0.032], [0, -h / 2 - 0.016, w + 0.06, 0.032],
            [-w / 2 - 0.016, 0, 0.032, h + 0.02], [w / 2 + 0.016, 0, 0.032, h + 0.02]
          ].forEach(([x, y, bw, bh]) => { solid(new T.BoxGeometry(bw, bh, 0.05), bronzeMat, x, y, 0.028, g).castShadow = false; });
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
            const cx = sx * (w / 2 + 0.055), cy = sy * (h / 2 + 0.055);
            const boss = solid(cornerBossGeo, gilt, cx, cy, 0.024, g); boss.rotation.x = Math.PI / 2; boss.castShadow = false;
            solid(cornerStudGeo, bronzeMat, cx, cy, 0.062, g).castShadow = false;
          });
          if (crest !== false) {
            const cr = solid(new T.SphereGeometry(0.088, 12, 8), gilt, 0, h / 2 + 0.15, 0.02, g);
            cr.scale.set(1.5, 0.9, 0.45); cr.castShadow = false;
          }
          (parent || scene).add(g);
          return g;
        }
        // the corridor is dressed like the house it belongs to: wine velvet runner with brass rods, wainscot oak panelling, gilt dado rail, beams
        const runner = new T.Mesh(new T.PlaneGeometry(1.5, cLen - 0.7), paint({ map: rep(SC.tex.velvet(0x621528, 20), 2, 16), polygonOffset: true, polygonOffsetFactor: -4 }, 0x803048, 0.08));
        runner.rotation.x = -Math.PI / 2; runner.position.set(0, 0.008, cMid - 0.15); runner.receiveShadow = true; corridor.add(runner);
        const brassEdgeMat = paint({ color: 0xd4a442, metalness: 0.86, roughness: 0.28, emissive: 0x1a0e02, polygonOffset: true, polygonOffsetFactor: -8 });
        [-1, 1].forEach((sd) => {
          const edge = new T.Mesh(new T.PlaneGeometry(0.05, cLen - 0.7), brassEdgeMat);
          edge.rotation.x = -Math.PI / 2; edge.position.set(sd * 0.66, 0.01, cMid - 0.15); corridor.add(edge);
          solid(new T.BoxGeometry(0.05, 0.88, cLen), panelWood, sd * (COR_W / 2 - 0.025), 0.44, cMid, corridor).castShadow = false;
          solid(new T.BoxGeometry(0.072, 0.055, cLen), darkWood, sd * (COR_W / 2 - 0.036), 0.90, cMid, corridor).castShadow = false;
          solid(new T.BoxGeometry(0.032, 0.024, cLen), gilt, sd * (COR_W / 2 - 0.03), 0.935, cMid, corridor).castShadow = false;
          solid(new T.BoxGeometry(0.1, 0.1, cLen), gilt, sd * (COR_W / 2 - 0.05), COR_H - 0.3, cMid, corridor).castShadow = false;
        });
        for (let rz = -1.2; rz > COR_END + 0.4; rz -= 2.1) {
          const rod = solid(new T.CylinderGeometry(0.008, 0.008, 1.48, 6), brassEdgeMat, 0, 0.011, rz, corridor);
          rod.rotation.z = Math.PI / 2; rod.castShadow = false;
        }
        many(new T.BoxGeometry(COR_W, 0.16, 0.2), darkWood, Array.from({ length: 9 }, (_, k) => [0, COR_H - 0.08, -0.55 - k * 1.75]));
        // shared turned candlestick LatheGeometry + ivory wax taper
        const standGeo = new T.LatheGeometry([
          [0.001, 0], [0.105, 0.015], [0.095, 0.05], [0.048, 0.1], [0.028, 0.22],
          [0.045, 0.48], [0.025, 0.72], [0.044, 0.96], [0.024, 1.13], [0.086, 1.185], [0.001, 1.19]
        ].map((q) => new T.Vector2(q[0], q[1])), 18);
        const waxGeo = new T.CylinderGeometry(0.025, 0.031, 0.19, 10);
        const waxMat = paint({ color: 0xf2e8d4, roughness: 0.44, metalness: 0.02 }, 0xffe4b8, 0.18);
        const pilGeo = new T.BoxGeometry(0.055, COR_H - 0.94, 0.14);
        const candles = [];
        for (let k = 0; k < 8; k++) {
          const z = -1.4 - k * 1.75;
          [-1, 1].forEach((sd) => {
            solid(pilGeo, panelWood, sd * (COR_W / 2 - 0.028), 0.94 + (COR_H - 0.94) / 2, z, corridor).castShadow = false;
            const m = mirror(0.95, 2.5, corridor); m.position.set(sd * (COR_W / 2 - 0.01), 1.75, z - 0.85); m.rotation.y = -sd * Math.PI / 2;
            const cx = sd * (COR_W / 2 - 0.3);
            solid(standGeo, gilt, cx, 0, z, corridor).castShadow = false;
            solid(waxGeo, waxMat, cx, 1.28, z, corridor).castShadow = false;
            solid(new T.CylinderGeometry(0.003, 0.003, 0.025, 4), ironMat, cx, 1.385, z, corridor).castShadow = false;
            candles.push({ f: flame(cx, 1.44, z, 1), sd, z, ph: k * 1.3 + sd });
          });
        }
        const corLights = [0, 1, 2].map(() => { const l = new T.PointLight(0xffb066, 0.7, 6, 1.8); scene.add(l); return l; });

        // ---- The three masks, each hanging on a nail before its own tall mirror, which swings open once the face is whole ----
        const hangGeo = maskGeometry(T, 0.62);
        const hingeGeo = new T.CylinderGeometry(0.02, 0.02, 0.11, 8);
        const stations = STATION_Z.map((z, i) => {
          const frame = new T.Group(); frame.position.set(-0.8, 0, z - 0.25); scene.add(frame);   // the hinge is on the left
          const m = mirror(1.5, 2.9, frame); m.position.set(0.8, 1.6, 0);
          [0.72, 2.48].forEach((hy) => { solid(hingeGeo, gilt, 0.0, hy, 0.045, frame).castShadow = false; });
          const nail = new T.Group(); nail.position.set(0.8, 2.05, 0.16); frame.add(nail);
          solid(new T.CylinderGeometry(0.004, 0.004, 0.2, 4), ironMat, 0, -0.1, 0, nail).castShadow = false;
          const nailHead = solid(new T.CylinderGeometry(0.015, 0.008, 0.06, 6), ironMat, 0, 0, 0, nail); nailHead.rotation.x = Math.PI / 2; nailHead.castShadow = false;
          const half = new T.CanvasTexture(faceCanvas(MASKS[i], [true, false])); half.encoding = T.sRGBEncoding; half.anisotropy = 4;
          const whole = new T.CanvasTexture(faceCanvas(MASKS[i], [true, true], { lines: [SILVER_3D, featherOn() ? GOLD_3D : IVORY_3D] })); whole.encoding = T.sRGBEncoding; whole.anisotropy = 4;
          const mat = paint({ map: half, bumpMap: porcelainBump, bumpScale: 0.2, roughness: 0.38, metalness: 0.04, clearcoat: 0.22, clearcoatRoughness: 0.34, alphaTest: 0.5, side: T.DoubleSide }, 0xffe0c0, 0.32);
          const face = new T.Mesh(hangGeo, mat); face.position.y = -0.48; face.castShadow = true; nail.add(face);
          const halo = glow(0xffd890); halo.scale.set(0.95, 1.15, 1); halo.position.set(0, -0.48, -0.05); nail.add(halo);
          return { z, frame, nail, face, mat, half, whole, halo, spin: 0, open: 0 };
        });

        // ---- The end wall: a recessed niche lined with black velvet, closed-corner baroque frame, and carved Fragment I ----
        solid(new T.BoxGeometry(COR_W + 0.4, COR_H, 0.3), endWallMat, 0, COR_H / 2, COR_END - 0.15);
        const niche = new T.Group(); niche.position.set(0, 1.45, COR_END + 0.02); scene.add(niche);
        const nicheVelvet = paint({ map: SC.tex.velvet(0x0b0510, 25), roughness: 0.94 }, 0x201028, 0.04);
        solid(new T.BoxGeometry(0.92, 0.92, 0.04), nicheVelvet, 0, 0, -0.01, niche).castShadow = false;
        [
          [0, 0.51, 1.14, 0.11], [0, -0.51, 1.14, 0.11],
          [-0.51, 0, 0.11, 0.94], [0.51, 0, 0.11, 0.94]
        ].forEach(([x, y, bw, bh]) => { solid(new T.BoxGeometry(bw, bh, 0.12), gilt, x, y, 0.04, niche); });
        [
          [0, 0.47, 0.95, 0.032], [0, -0.47, 0.95, 0.032],
          [-0.47, 0, 0.032, 0.94], [0.47, 0, 0.032, 0.94]
        ].forEach(([x, y, bw, bh]) => { solid(new T.BoxGeometry(bw, bh, 0.08), bronzeMat, x, y, 0.05, niche).castShadow = false; });
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
          const boss = solid(cornerBossGeo, gilt, sx * 0.51, sy * 0.51, 0.06, niche); boss.rotation.x = Math.PI / 2; boss.castShadow = false;
          solid(cornerStudGeo, bronzeMat, sx * 0.51, sy * 0.51, 0.105, niche).castShadow = false;
        });
        const D = window.STAGE_MIRROR;
        let shard = null;
        if (D && D.shards && D.shards[0]) {
          const pts = D.shards[0].points, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, sc = 0.55 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
          const shape = new T.Shape(pts.map((p) => new T.Vector2((p[0] - cx) * sc, -(p[1] - cy) * sc)));
          const shardTex = P.canvasTex(256, 256, (g, w) => {
            const gr = g.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#4a2a18'); gr.addColorStop(0.6, '#2a1430'); gr.addColorStop(1, '#120a1c');
            g.fillStyle = gr; g.fillRect(0, 0, w, w);
            g.fillStyle = '#f6e3b0'; g.beginPath(); g.arc(w * 0.6, w * 0.38, w * 0.12, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#2a1430'; g.beginPath(); g.arc(w * 0.66, w * 0.34, w * 0.11, 0, Math.PI * 2); g.fill();
          });
          const geo = new T.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
          geo.translate(0, 0, -0.008);
          const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
          for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / 0.55 + 0.5; uv[i * 2 + 1] = pos.getY(i) / 0.55 + 0.5; }
          geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
          shard = new T.Mesh(geo, new T.MeshPhysicalMaterial({ map: shardTex, roughness: 0.1, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.08, emissive: 0xffffff, emissiveMap: shardTex, emissiveIntensity: 0.35, side: T.DoubleSide }));
          // far enough off the plate of the niche that its tips never sink into it as it turns (±0.25 rad swings them ±0.07 back)
          shard.position.z = 0.16; niche.add(shard);
          const edge = new T.LineLoop(new T.BufferGeometry().setFromPoints(shape.getPoints().map((v) => new T.Vector3(v.x, v.y, 0.014))), new T.LineBasicMaterial({ color: 0xf7dc8c, toneMapped: false }));
          shard.add(edge);
        }
        const shardGlow = glow(0xf7dc8c); shardGlow.scale.set(1.3, 1.3, 1); shardGlow.position.set(0, 0, 0.12); niche.add(shardGlow);
        const shardLight = new T.PointLight(0xffe0a0, 0, 2.6, 1.8); shardLight.position.set(0, 0, 0.6); niche.add(shardLight);

        // ---- The Mirror Speaker: for a moment, in the last mirror of the left wall, a woman in a grey gown and the line she draws ----
        // she is never seen in the room, only in the glass: flattened against the last mirror of the right wall and cut to its frame
        const LAST_MZ = -1.4 - 7 * 1.75 - 0.85;   // the centre of that mirror (see the corridor above)
        renderer.localClippingEnabled = true;
        const inGlass = [new T.Plane(new T.Vector3(0, 0, 1), -(LAST_MZ - 0.475)), new T.Plane(new T.Vector3(0, 0, -1), LAST_MZ + 0.475),
          new T.Plane(new T.Vector3(0, 1, 0), -0.5), new T.Plane(new T.Vector3(0, -1, 0), 3.0)];
        let speaker = null;
        try {
          speaker = SC.chars.oracle(paint, { robe: 0x8a8a94, trim: 0xc8c8d0, mantle: 0x6a6a76, scale: 0.9 });
          speaker.userData.lift(1);
          speaker.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0; o.material.depthWrite = false; o.material.clippingPlanes = inGlass; o.castShadow = false; } });
          speaker.scale.z *= 0.3;
          speaker.position.set(COR_W / 2 - 0.07, 0.5, LAST_MZ); speaker.rotation.y = Math.PI / 2; speaker.visible = false; scene.add(speaker);
        } catch (e) { speaker = null; }
        const signLine = new T.Mesh(new T.BoxGeometry(0.02, 0.02, 0.8), new T.MeshBasicMaterial({ color: 0xe9d5ff, transparent: true, opacity: 0, toneMapped: false }));
        signLine.position.set(COR_W / 2 - 0.1, 2.25, LAST_MZ); scene.add(signLine);

        // ---- Hermes, and Aurelia with an ornate Venetian brass hand lantern ----
        let HM = null;
        try {
          HM = P.buildHermes(T, glowTex);
          HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(HM.hermes);
        } catch (e) { HM = null; }
        let aurelia = null;
        const lampLight = new T.PointLight(0xffc27a, 1.0, 6, 1.6); scene.add(lampLight);
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.12 });
          aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          const lamp = new T.Group();
          solid(new T.CylinderGeometry(0.058, 0.068, 0.028, 12), gilt, 0, -0.012, 0, lamp);
          for (let li = 0; li < 4; li++) {
            const la = li * Math.PI / 2 + Math.PI / 4;
            solid(new T.CylinderGeometry(0.005, 0.005, 0.13, 4), gilt, Math.cos(la) * 0.052, 0.065, Math.sin(la) * 0.052, lamp).castShadow = false;
          }
          solid(new T.CylinderGeometry(0.044, 0.044, 0.11, 10), new T.MeshBasicMaterial({ color: 0xffd8a0, transparent: true, opacity: 0.72 }), 0, 0.065, 0, lamp).castShadow = false;
          solid(new T.ConeGeometry(0.064, 0.055, 8), gilt, 0, 0.148, 0, lamp);
          const lRing = solid(new T.TorusGeometry(0.018, 0.005, 6, 12), gilt, 0, 0.185, 0, lamp); lRing.castShadow = false;
          const lf = glow(0xffc070, 0.8); lf.scale.set(0.3, 0.3, 1); lf.position.y = 0.07; lamp.add(lf);
          lamp.position.set(0, -0.02, 0.06);
          aurelia.userData.hold.add(lamp);
          aurelia.userData.lampAt = lf;
          scene.add(aurelia);
        } catch (e) { aurelia = null; }

        let fx = null, dust = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HM, {
              look: { bloom: 0.8, threshold: 0.8, knee: 0.2, vignette: 0.5, grain: 0.035, ca: 0.14, sat: 1.04, contrast: 1.06, gain: [1.02, 0.98, 1.04], shade: 0.32, shadeColor: [0.5, 0.36, 0.62] },
              sandColor: 0x6a5a54, printsOn: false, scale: 1, wind: [0.1, 0, 0], ambient: null, sparkColor: 0xf7dc8c
            });
            dust = window.EclipseFX.particles(scene, { max: lowPower ? 140 : 260, additive: true, wind: [0.02, 0, 0] });
          }
        } catch (e) { fx = null; }

        return { T, renderer, scene, camera, lowPower, sky, lit, air, banners, mist, plateauSnow, pSnowPos, pSnowGeo, pSnowMat, pFlakes, fogIn: new T.Color(0x07050e), fogOut: new T.Color(NIGHT), outK: -1,
          halves, poseMasks, poseGreat, great, lanterns, inst, stations, candles, corLights, braziers, niche, shard, shardGlow, shardLight, groundAt,
          speaker, signLine, H: HM, hermes: HM && HM.hermes, aurelia, lampLight, fx, dust, dustAcc: 0, gateOpen: 0, turning: false,
          hMove: null, aMove: null, spot: null, cam: { yaw: 0, pitch: 0, dist: 1, tYaw: 0, tPitch: 0, tDist: 1, p: null, l: null } };
      }

      // ---- Keeping the scene in step with the game ----
      function shortTurn(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
      function moveTo(obj, x, z, dur, yaw) {
        if (dur <= 0 || reduced()) { obj.position.x = x; obj.position.z = z; if (yaw != null) obj.rotation.y = yaw; return null; }
        return { fx: obj.position.x, fz: obj.position.z, tx: x, tz: z, t: 0, dur, ry0: obj.rotation.y, ry1: yaw == null ? obj.rotation.y : yaw };
      }
      function stepMv(obj, mv, dt) {
        if (!mv) return null;
        mv.t += dt;
        const u = Math.min(1, mv.t / mv.dur), e = ease(u);
        obj.position.x = mv.fx + (mv.tx - mv.fx) * e;
        obj.position.z = mv.fz + (mv.tz - mv.fz) * e;
        obj.rotation.y = mv.ry0 + shortTurn(mv.ry0, mv.ry1) * Math.min(1, mv.t / Math.min(0.3, mv.dur));
        return u >= 1 ? null : mv;
      }
      // the mask that has just turned keeps the camera (and the two of them) while its mirror swings open
      function camIdx(now) {
        if (!reduced()) for (let i = 2; i >= 0; i--) if (view.turnT[i] && (now || performance.now()) - view.turnT[i] < 3400) return i;
        return shownIdx();
      }
      const turning = (now) => camIdx(now) !== shownIdx() || (isDone() && !reduced() && view.turnT[2] && (now || performance.now()) - view.turnT[2] < 3400);
      const opening = (now) => !!(view.wordT && !reduced() && (now || performance.now()) - view.wordT < 6200);
      // where the two of them stand: before the gate, then before the mask they are working on, then at the niche
      function spots(now) {
        if (!isAwake() || opening(now)) return { h: [1.5, 3.0], a: [-1.4, 3.3] };
        if (isDone() && !revealed && !turning(now)) return { h: [-0.35, COR_END + 2.6], a: [-1.1, COR_END + 1.8] };
        const z = STATION_Z[camIdx(now)];
        return { h: [-1.2, z + 1.05], a: [-0.3, z + 2.2] };
      }
      function steer(snap) {
        if (!G) return;
        const s = spots();
        const key = s.h.join() + '|' + s.a.join();
        if (!snap && G.spot === key) return;
        G.spot = key;
        const go = (obj, [x, z], face) => {
          if (!obj) return null;
          if (snap) { obj.position.set(x, 0.02, z); obj.rotation.y = face; return null; }
          const d = Math.hypot(x - obj.position.x, z - obj.position.z);
          return moveTo(obj, x, z, Math.min(5, d / 1.5), faceYaw(x - obj.position.x, z - obj.position.z));
        };
        G.hMove = go(G.hermes, s.h, 0);
        G.aMove = go(G.aurelia, s.a, 0);
      }
      // what they look at when they stand still: the gate, the mask before them, or the niche
      function lookYaw(obj) {
        const ph = view.phase;
        if (ph === 'mask') return faceYaw(0 - obj.position.x, STATION_Z[camIdx()] - obj.position.z);
        if (ph === 'end') return faceYaw(0 - obj.position.x, COR_END - obj.position.z);
        return 0;
      }
      function syncWorld() {
        if (!G) return;
        const snap = view.snapNext;
        if (snap) {
          G.gateOpen = isAwake() ? 1 : 0;
          G.poseMasks(null);
          G.halves.forEach((h, i) => { h.position.x = (i ? 1 : -1) * G.gateOpen * (GATE_W / 2 + 0.3); });
          G.stations.forEach((st, i) => { st.spin = 0; st.nail.rotation.y = 0; st.open = i < carved() ? 1 : 0; st.frame.rotation.y = st.open * 1.45; });
        }
        // a whole face, or the half still waiting
        G.stations.forEach((st, i) => {
          const whole = isDone() || i < carved() || (revealed && revealIdx === i);
          const want = whole ? st.whole : st.half;
          if (st.mat.map !== want) { st.mat.map = want; st.mat.needsUpdate = true; }
        });
        steer(snap);
        view.snapNext = false;
      }

      // ---- The camera: the wall of masks from the plateau, the gate opening, each mask close beside the glass, the niche ----
      function cameraPhase(now) {
        if (!isAwake()) return 'gate';
        if (opening(now)) return 'open';
        if (isDone() && !revealed && !turning(now)) return 'end';
        return 'mask';
      }
      function shotFor(ph, idx) {
        if (ph === 'gate') return { p: [0.9, 2.2, 11.2], l: [0, 2.9, 0] };
        if (ph === 'open') return { p: [0.3, 2.2, 9.6], l: [0, 2.3, -2] };
        if (ph === 'end') return { p: [0.75, 1.72, COR_END + 5.0], l: [0.2, 1.45, COR_END] };
        // the mask sits left of centre: the pane of glass stands on the right of the picture
        const z = STATION_Z[idx === undefined ? camIdx() : idx], narrow = el.stage && el.stage.clientWidth < 700;
        // (on a narrow screen a little right of the middle: straight down the middle the eye stood in Aurelia's hood)
        return narrow ? { p: [0.65, 1.72, z + 3.0], l: [0.1, 1.74, z] } : { p: [1.0, 1.72, z + 3.2], l: [0.62, 1.5, z] };
      }
      // Where her drag and her wheel may take the eye: above the plateau, and in the corridor between its walls, boards and
      // ceiling. (Dragged down and wheeled out from the gate, the eye used to sink under the plateau and look up through it.)
      const COR_IN = -0.75, COR_X = COR_W / 2 - 0.32, COR_LOW = 0.4, COR_TOP = COR_H - 0.35, OUT_LOW = 0.5;
      const floorAt = (x, z) => (z < -0.05 && Math.abs(x) < 6.5 ? 0 : G.groundAt(x, z));   // the tower's boards, or the land
      const camRoom = (ph) => (ph === 'mask' || ph === 'end' ? 'corridor' : 'plateau');
      // how far she may turn, tilt and wheel the eye: wide on the plateau; in the corridor, narrow enough that the eye stays
      // with the mask and never ends up in Hermes's or Aurelia's shoulder (they stand on its left: it turns little that way)
      const camLimits = () => (camRoom(view.phase) === 'corridor'
        ? { yLo: -0.08, yHi: 0.26, pLo: -0.2, pHi: 0.3, dLo: 0.8, dHi: 1.2 } : { yLo: -0.6, yHi: 0.6, pLo: -0.3, pHi: 0.4, dLo: 0.6, dHi: 1.6 });
      function camFits(p, room) {
        if (room === 'corridor') return Math.abs(p[0]) <= COR_X && p[1] >= COR_LOW && p[1] <= COR_TOP && p[2] <= COR_IN;
        return p[1] >= floorAt(p[0], p[2]) + OUT_LOW;
      }
      function placeCamera(dt, now, snap) {
        const cam = G.camera, c = G.cam;
        let p, l, room = null;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else {
          const ph = cameraPhase(now);
          if (ph !== view.phase) { view.phase = ph; c.tYaw = 0; c.tPitch = 0; c.tDist = 1; }
          const k = Math.min(1, dt * 4);
          c.yaw += (c.tYaw - c.yaw) * k; c.pitch += (c.tPitch - c.pitch) * k; c.dist += (c.tDist - c.dist) * k;
          const s = shotFor(ph);
          const ox = s.p[0] - s.l[0], oy = s.p[1] - s.l[1], oz = s.p[2] - s.l[2];
          const d0 = Math.hypot(ox, oy, oz), yaw0 = Math.atan2(ox, oz), pit0 = Math.asin(oy / d0);
          const yaw = yaw0 + c.yaw, d = d0 * c.dist;
          let pit = clamp(pit0 + c.pitch, -0.5, 1.1);
          const at = (pt, dd) => [s.l[0] + Math.sin(yaw) * Math.cos(pt) * dd, s.l[1] + Math.sin(pt) * dd, s.l[2] + Math.cos(yaw) * Math.cos(pt) * dd];
          room = camRoom(ph);
          p = at(pit, d);
          if (!camFits(p, room)) {
            // outside, the eye rises over the ground and keeps its distance; in the corridor (or if rising is not enough) it comes nearer
            if (room === 'plateau' && camFits(at(1.1, d), room)) {
              let lo = pit, hi = 1.1;
              for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (camFits(at(m, d), room)) hi = m; else lo = m; }
              pit = hi; p = at(pit, d);
            } else {
              let lo = 0, hi = d;
              for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (camFits(at(pit, m), room)) lo = m; else hi = m; }
              p = at(pit, lo);
            }
          }
          l = s.l.slice();
        }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else {
          const k = 1 - Math.exp(-dt * 1.9);
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
          // and on its way from one shot to the next the eye never dips under the ground, nor through a wall of the corridor
          if (room) {
            c.p[1] = Math.max(c.p[1], floorAt(c.p[0], c.p[2]) + (c.p[2] < COR_IN ? COR_LOW : OUT_LOW));
            if (c.p[2] < COR_IN) { c.p[0] = clamp(c.p[0], -COR_X, COR_X); c.p[1] = Math.min(c.p[1], COR_TOP); }
          }
        }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
      }
      function openingShots() {
        return [
          { from: { p: [-6, 6.5, 16], l: [0, 3, 0] }, to: { p: [-2.5, 4.2, 12], l: [0, 3, 0] }, dur: 5.5, kicker: 'STATION 20', title: 'THE GATE OF A THOUSAND MASKS', line: 'Eighteen hours east of Tower II, on a bare plateau, the third tower waits in the dark.' },
          { from: { p: [-3.2, 1.4, 2.4], l: [-1, 2.2, 0] }, to: { p: [2.6, 3.4, 2.2], l: [1, 3.2, 0] }, dur: 5.5, line: 'Its gate is not a door. It is a wall of masks, hundreds of them, all white, all staring.' },
          { from: { p: [2.6, 1.8, 7.5], l: [0, 1.5, 3.6] }, to: { p: [1.8, 1.75, 6.4], l: [0, 1.6, 3.7] }, dur: 5, line: 'Hermes and Aurelia stand before it with one lamp between them.' }
        ];
      }
      function bindPointer() {
        const c = el.stage3d;
        if (!c || c.__masksPointer) return;
        c.__masksPointer = true;
        c.style.touchAction = 'none';
        const pt = { down: false, id: null, x: 0, y: 0 };   // one finger turns the view; a second one is ignored, so the view cannot jump between them
        c.addEventListener('pointerdown', (e) => { if (pt.down && e.pointerType !== 'mouse') return; pt.down = true; pt.id = e.pointerId; pt.x = e.clientX; pt.y = e.clientY; try { c.setPointerCapture(e.pointerId); } catch (err) {} });
        c.addEventListener('pointermove', (e) => {
          if (!pt.down || !G || e.pointerId !== pt.id) return;
          if (e.pointerType === 'mouse' && !e.buttons) { pt.down = false; return; }   // its release was lost: a bare hover never turns the view
          const lim = camLimits();
          G.cam.tYaw = clamp(G.cam.tYaw - (e.clientX - pt.x) * 0.003, lim.yLo, lim.yHi);
          G.cam.tPitch = clamp(G.cam.tPitch + (e.clientY - pt.y) * 0.003, lim.pLo, lim.pHi);
          pt.x = e.clientX; pt.y = e.clientY;
        });
        const up = (e) => { if (e.pointerId === pt.id) pt.down = false; };
        c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('lostpointercapture', up);
        c.addEventListener('wheel', (e) => { if (!G) return; e.preventDefault(); const lim = camLimits(); G.cam.tDist = clamp(G.cam.tDist * Math.exp(e.deltaY * 0.0012), lim.dLo, lim.dHi); }, { passive: false });
      }

      // ---- The frame ----
      function drawFrame(now, dt) {
        if (!G) return;
        const t = now / 1000, rm = reduced(), done = isDone();
        // the wall: every mask turns once on its nail, then the two halves part like a curtain
        if (view.wordT && !rm) {
          const e = (now - view.wordT) / 1000;
          if (e < 3.4) { G.poseMasks(e); G.poseGreat(e, t); G.turning = true; }
          else if (G.turning) { G.poseMasks(null); G.poseGreat(null, t); G.turning = false; }
          const open = ease(clamp((e - 2.3) / 2.6, 0, 1));
          if (open > G.gateOpen) {
            G.gateOpen = open;
            if (G.fx && open < 1) { G.fx.shake.add(0.012); if (Math.random() < dt * 10) G.fx.puff({ x: (Math.random() - 0.5) * 2, y: 0.1, z: 0.3 }, 2, { color: 0x8a7a70, alpha: 0.25, size: [0.2, 0.4], up: [0.1, 0.4] }); }
          }
        } else if (isAwake()) G.gateOpen = 1;
        if (!G.turning) G.poseGreat(null, rm ? 0 : t);
        greatFx(now, dt, rm);
        G.lanterns.forEach((l, i) => { l.intensity = (1 - G.gateOpen) * (rm ? 0.9 : 0.8 + 0.25 * Math.sin(t * 9.1 + i * 2) * Math.sin(t * 3.7 + i)); });
        G.halves.forEach((h, i) => { h.position.x = (i ? 1 : -1) * G.gateOpen * (GATE_W / 2 + 0.3); });
        // each mask made whole turns on its nail, and then its mirror swings open on the hinge
        G.stations.forEach((st, i) => {
          const tt = view.turnT[i];
          if (tt && !rm) {
            const e = (now - tt) / 1000;
            st.nail.rotation.y = Math.PI * 2 * ease(clamp(e / 1.2, 0, 1));
            st.halo.material.opacity = Math.max(0, 0.32 * Math.sin(clamp(e / 1.6, 0, 1) * Math.PI));
            st.open = Math.max(st.open, i < carved() || done ? ease(clamp((e - 1.0) / 1.6, 0, 1)) : 0);
          } else {
            st.halo.material.opacity = 0;
            if (i < carved() || done) st.open = 1;
          }
          st.frame.rotation.y = st.open * 1.45;
          // a failed try: the glass of the current mirror shivers
          if (!done && i === shownIdx() && view.missT && !rm) {
            const m = (now - view.missT) / 1000;
            st.frame.position.x = -0.8 + (m < 0.5 ? Math.sin(m * 60) * 0.01 * (1 - m / 0.5) : 0);
          }
        });
        // the two of them walk, and look at the mask (or at each other at the gate)
        steer(false);
        if (G.hermes) {
          if (G.hMove) G.hMove = stepMv(G.hermes, G.hMove, dt);
          else G.hermes.rotation.y += shortTurn(G.hermes.rotation.y, lookYaw(G.hermes)) * Math.min(1, dt * 4);
          G.hermes.position.y = 0.02;
        }
        if (G.aurelia) {
          if (G.aMove) G.aMove = stepMv(G.aurelia, G.aMove, dt);
          else G.aurelia.rotation.y += shortTurn(G.aurelia.rotation.y, lookYaw(G.aurelia)) * Math.min(1, dt * 4);
          G.aurelia.position.y = 0.02;
          if (G.aurelia.userData.update) G.aurelia.userData.update(t);
          if (G.aurelia.userData.lampAt) G.aurelia.userData.lampAt.getWorldPosition(G.lampLight.position);
          G.lampLight.intensity = 1.0 + (rm ? 0 : Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.03);
        }
        // the candles: they breathe; after the second mask they all lean toward the glass at once
        const lean = view.leanT && !rm ? Math.max(0, Math.sin(clamp((now - view.leanT) / 3500, 0, 1) * Math.PI)) : 0;
        G.candles.forEach((c) => {
          const fl = rm ? 1 : 1 + Math.sin(t * 9 + c.ph) * 0.08 + Math.sin(t * 21 + c.ph) * 0.04;
          c.f.scale.set(0.09 * (2 - fl), 0.18 * fl * (1 + 0.3 * lean), 1);
          c.f.material.rotation = c.sd * 0.6 * lean;
        });
        const zc = view.phase === 'end' ? COR_END + 2 : view.phase === 'mask' ? STATION_Z[camIdx(now)] : -1.4;
        G.corLights.forEach((l, i) => {
          l.position.set(i === 2 ? 0 : (i ? 1 : -1) * (COR_W / 2 - 0.35), i === 2 ? 3.4 : 1.6, zc + (i === 2 ? -0.6 : 0.9));
          l.intensity = (view.phase === 'gate' ? 0.2 : 0.7) * (rm ? 1 : 1 + Math.sin(t * 8 + i) * 0.06);
        });
        G.braziers.forEach((br) => { if (br.b.userData.update) br.b.userData.update(rm ? 0 : t, br.ph, 1); });
        // the end: the niche shines, and a woman in grey stands for a moment in the last mirror and draws a line in the air
        const e = view.endT ? (now - view.endT) / 1000 : (done ? 99 : -1);
        const shine = done ? (rm ? 1 : clamp((e - 2.5) / 1.6, 0, 1)) : 0;
        if (G.shard) G.shard.rotation.y = rm ? 0 : Math.sin(t * 0.8) * 0.25 * shine;
        G.shardGlow.material.opacity = 0.55 * shine * (rm ? 1 : 0.85 + 0.15 * Math.sin(t * 2.2));
        G.shardLight.intensity = 0.8 * shine;
        const ghost = view.endT && !rm ? Math.max(0, Math.min(1, (e - 5) / 1.2, (12.5 - e) / 1.5)) : 0;
        if (G.speaker) {
          G.speaker.visible = ghost > 0.01;
          if (G.speaker.visible) {
            G.speaker.traverse((o) => { if (o.isMesh) o.material.opacity = (o.userData.base == null ? (o.userData.base = 1) : o.userData.base) * 0.42 * ghost; });
            if (G.speaker.userData.update) G.speaker.userData.update(t);
          }
        }
        const line = done ? (view.endT && !rm ? clamp((e - 6.8) / 1.4, 0, 1) : 1) : 0;
        G.signLine.scale.z = Math.max(0.001, ease(line));
        G.signLine.material.opacity = 0.9 * line * (view.endT && !rm ? Math.max(0.25, Math.min(1, (14 - e) / 2)) : 0.25);
        // dust in the lamplight
        if (G.dust && !rm) {
          G.dustAcc += dt * (G.lowPower ? 5 : 10);
          const n = Math.floor(G.dustAcc); G.dustAcc -= n;
          for (let i = 0; i < n; i++) {
            G.dust.emit({ x: (Math.random() - 0.5) * 2.8, y: 0.3 + Math.random() * 3, z: zc + (Math.random() - 0.3) * 4 }, 1, { color: 0xffd8a8, size: [0.015, 0.04], speed: [0, 0.04], up: [-0.02, 0.04], gravity: 0, drag: 0.2, life: [3, 6], alpha: 0.4, fadeIn: 0.4, spread: 0.1 });
          }
        }
        if (G.fx) G.fx.frame(dt, G.camera);
        if (G.dust) G.dust.update(dt, G.camera, G.renderer);
        placeCamera(dt, now, false);
        // outside, the night reaches to the far mesas and the moon rims the stone; in the corridor the dark stays close, as it was
        const out = clamp((G.camera.position.z + 0.5) / 3, 0, 1);
        if (out !== G.outK) {
          G.outK = out;
          G.scene.fog.color.copy(G.fogIn).lerp(G.fogOut, out);
          G.scene.fog.near = 12 + 14 * out; G.scene.fog.far = 34 + 71 * out;
          G.lit.fill.intensity = 0.1 * out; G.lit.back.intensity = 0.26 * out;
          try {
            if (window.EclipseAmbience) {
              if (window.EclipseAmbience.setEnv) {
                window.EclipseAmbience.setEnv('amb_brazier_night', out * 0.55, 0.7);
                window.EclipseAmbience.setEnv('amb_stone_vault', (1 - out) * 0.45, 0.7);
              }
              if (window.EclipseAmbience.setRoomProfile) window.EclipseAmbience.setRoomProfile(out > 0.45 ? 'exterior' : 'stone_hall');
            }
          } catch (err) {}
        }
        // the plateau's own life: clouds drift, the cloths take the wind, dust and mist cross the forecourt
        if (G.pSnowMat) G.pSnowMat.opacity = out * 0.45;
        if (out > 0 && !rm) {
          G.sky.uniforms.uTime.value = t;
          G.banners.forEach((b) => b.userData.update(t));
          if (G.air) G.air.update(t, dt, false);
          G.mist.forEach((s) => {
            const u = s.userData;
            s.position.x = u.x + Math.sin(t * u.spd + u.ph) * u.amp;
            s.position.y = u.y + Math.sin(t * u.spd * 1.4 + u.ph) * 0.25;
            s.material.opacity = out * u.op * (0.85 + 0.2 * Math.sin(t * 0.21 + u.ph * 2));
          });
          if (out > 0.05 && G.pFlakes) {
            const flk = G.pFlakes, posArr = G.pSnowPos;
            for (let i = 0; i < flk.length; i++) {
              const f = flk[i];
              f.y -= f.vy * dt;
              f.x += (f.vx + Math.sin(t * 0.55 + f.ph) * 0.3) * dt;
              f.z += Math.cos(t * 0.4 + f.ph) * 0.16 * dt;
              if (f.y < 0.15) f.y += 11;
              if (f.x > 17) f.x -= 34; else if (f.x < -17) f.x += 34;
              if (f.z > 26.6) f.z -= 26; else if (f.z < 0.6) f.z += 26;
              posArr[i * 3] = f.x; posArr[i * 3 + 1] = f.y; posArr[i * 3 + 2] = f.z;
            }
            G.pSnowGeo.attributes.position.needsUpdate = true;
          }
        }
        if (G.fx) G.fx.render(G.scene, G.camera, dt); else G.renderer.render(G.scene, G.camera);
        if (G.adapt) G.adapt(dt); else if (P.fitSpeed) G.adapt = P.fitSpeed(G.renderer);
      }
      // The twelve great masks answer her: each letter she types lights the masks that carry it; the word of the liars makes
      // those six grin and rock on their nails as if laughing; the true word lights the six, one after another, as SILVER
      function greatFx(now, dt, rm) {
        const typed = isAwake() ? '' : view.typed;
        const trapE = view.trapT ? (now - view.trapT) / 1000 : 99;
        const wordE = view.wordT ? (now - view.wordT) / 1000 : 99;
        G.great.forEach((gm) => {
          let want = typed.indexOf(gm.ch) >= 0 ? 0.55 : 0;
          if (gm.k >= 0 && wordE < 4) want = Math.max(want, wordE >= gm.k * 0.22 ? 1.3 * Math.max(0, 1 - (wordE - gm.k * 0.22) / 1.8) : 0);
          const grinning = !!gm.grin && trapE < 2.8;
          if (grinning) want = Math.max(want, 0.35);
          gm.gl += (want - gm.gl) * (rm ? 1 : Math.min(1, dt * 9));
          gm.mat.emissiveIntensity += gm.gl;
          gm.m.position.z = 0.05 + (rm ? 0 : 0.07 * Math.min(1, gm.gl));   // a lit mask leans a little out of the wall
          const map = grinning ? gm.grin : gm.tex;
          if (gm.mat.map !== map) { gm.mat.map = map; gm.mat.needsUpdate = true; }
          gm.m.rotation.z = grinning && !rm ? Math.sin(trapE * 21 + gm.ph) * 0.09 * (1 - trapE / 2.8) : 0;
        });
      }
      function frame(t) {
        if (!G || modal.style.display === 'none') return;
        const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0.016;   // real time down to 10 fps (springs below are substepped)
        lastT = t;
        drawFrame(t, dt);
        raf = requestAnimationFrame(frame);
      }
      function fit() {
        if (!G || !el.stage) return;
        const w = el.stage.clientWidth || 800, h = el.stage.clientHeight || 450;
        G.renderer.setSize(w, h, false);
        G.camera.aspect = w / Math.max(1, h);
        G.camera.updateProjectionMatrix();
      }

      // ---- The moments the scene acts out ----
      const react = (kind) => { if (G && G.fx && G.fx.gait) G.fx.gait.react(kind); };
      const aureliaDoes = (kind) => { if (G && G.aurelia && G.aurelia.userData.react) G.aurelia.userData.react(kind); };
      function sceneWord() {
        view.wordT = performance.now();
        react('wonder');
        // the glass she draws on comes once the curtain has parted
        if (el.glass && !reduced()) { el.glass.classList.add('is-arriving'); setTimeout(() => el.glass.classList.remove('is-arriving'), 6400); }
        subtitle('Every mask on the wall turns on its nail at once, like a theatre full of heads turning to look at them. Then the wall parts down the middle, like a curtain.', 6, 'act');
      }
      function sceneMiss(res) {
        view.missT = performance.now();
        react('worry');
        subtitle(res && res.empty ? 'The glass stays empty. Aurelia raises the lamp a little higher.' : 'The mirror shivers, and shows nothing it can close.', 3.2, 'act');
      }
      function sceneCarve(i, last) {
        view.turnT[i] = performance.now();
        if (i === 1) view.leanT = performance.now() + 900;
        aureliaDoes('nod');
        react('wonder');
        if (G && G.fx) {
          const p = new G.T.Vector3(); G.stations[i].face.getWorldPosition(p);
          G.fx.triumph({ x: p.x, y: p.y, z: p.z }, last ? 0.8 : 0.45);
        }
        const lines = [
          'The mask turns on its nail, all the way round, and stops. Its mirror swings open like a door.',
          'The weeping mask turns, and weeps on both sides now. Down the corridor every candle leans toward the glass.',
          'The last mask turns, and the last mirror opens on a little niche lined with black velvet.'
        ];
        subtitle(lines[i], 4.6, 'act');
      }
      function sceneEnd() {
        view.endT = performance.now();
        view.endTimers.forEach(clearTimeout);
        view.endTimers = [
          setTimeout(() => { if (modal.style.display !== 'none') subtitle('In the niche, wrapped in velvet: a piece of mirror the size of a hand. Fragment I. There is a moon in it that is not in the sky.', 5.5, 'act'); }, reduced() ? 100 : 4400),
          setTimeout(() => { if (modal.style.display !== 'none') subtitle('And in the glass beside them, for one moment, a woman in a grey gown raises her hand and draws a straight line in the air.', 6, 'act'); }, reduced() ? 6000 : 9800)
        ];
      }

      // ---- Controls ----
      if (el.speak) el.speak.addEventListener('click', speakWord);
      if (el.keyInput) el.keyInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') speakWord(); });
      // On a narrow screen the panel lies under the wall, and the word would be typed out of sight of the masks it is read
      // from: until the gate opens, the field and its button stand in a bar at the foot of the window instead (the same
      // two elements, moved, so nothing has to be kept in step), and go back into the card when the screen widens
      var dock = (() => {   // (var: render() may run before this line, and finds it simply not there yet)
        const win = modal.querySelector('.chasm3d-window');
        if (!win || !el.keyInput || !el.speak) return null;
        const d = document.createElement('div');
        d.className = 'masks-word-dock';
        d.setAttribute('role', 'group');
        d.setAttribute('aria-label', 'The word of the gate');
        d.hidden = true;
        win.appendChild(d);
        return d;
      })();
      var dockMq = window.matchMedia ? window.matchMedia('(max-width: 980px)') : null;
      var dockHome = el.keyInput ? el.keyInput.previousElementSibling : null;   // the field's label, in the card
      function dockSync() {
        if (!dock || !dockHome) return;
        const on = !!(dockMq && dockMq.matches) && !isAwake() && modal.style.display !== 'none';
        dock.hidden = !on;
        const inDock = el.keyInput.parentNode === dock;
        if (on === inDock) return;
        const had = document.activeElement === el.keyInput;
        if (on) dock.append(el.keyInput, el.speak); else dockHome.after(el.keyInput, el.speak);
        if (had) el.keyInput.focus({ preventScroll: true });
      }
      if (dockMq) { if (dockMq.addEventListener) dockMq.addEventListener('change', dockSync); else if (dockMq.addListener) dockMq.addListener(dockSync); }
      // each letter she types lights the great masks that carry it (greatFx), with a soft tick a little higher each time
      if (el.keyInput) el.keyInput.addEventListener('input', () => {
        const now = letters(el.keyInput.value);
        if (now.length > view.typed.length) cue('tick', { f: 1500 + 90 * Math.min(8, now.length), v: 0.04 });
        view.typed = now;
      });
      if (el.undo) el.undo.addEventListener('click', () => { strokes.pop(); cue('tick', { f: 1800, v: 0.06 }); feedback(el.drawFeedback, '', null); render(); });
      if (el.clear) el.clear.addEventListener('click', () => { strokes = []; cue('paper'); feedback(el.drawFeedback, '', null); render(); });
      if (el.hold) el.hold.addEventListener('click', holdToMirror);
      if (el.finish) el.finish.addEventListener('click', letSpeakerCarve);

      // ---- How to play ----
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const count = $('masks3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of 4';
        const dots = $('masks3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-masks-howto-next'); if (next) next.textContent = howtoPage === 3 ? 'Begin' : 'Next →';
      }
      function focusTarget() {
        if (isDone()) return el.rewardBtn;
        if (!isAwake()) return el.keyInput;
        return el.hold;
      }
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-masks-howto-back'), hn = $('btn-masks-howto-next'), hs = $('btn-masks-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= 3) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      // ---- Open / close ----
      const marchOver = () => typeof window.isMasksMarchOver === 'function' && window.isMasksMarchOver();
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get('order_oracle_horizon_completed') === 'true' && marchOver();
      }
      let returnFocusTo = null, scrollLockY = 0;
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
        if (e.target === el.stage3d) return;
        e.preventDefault();   // the glass too: a finger drawing on it must never scroll the hub behind
      }
      function openMasksModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const eta = typeof window.getMasksMarchEta === 'function' ? window.getMasksMarchEta() : '';
          if (get('order_oracle_horizon_completed') !== 'true') toast('✦ THE CURTAIN IS DOWN ✦ The Stage Path opens after the audience with the Oracle (Station 19).');
          else if (eta) toast('Hermes and Aurelia are crossing the plateau toward the third tower. Arrival in ' + eta + '. Keep the page “The Gate of a Thousand Masks” close.');
          else toast('Hermes and Aurelia will leave Tower II once you answer him on the wire: eighteen hours east to the third tower.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        if (!G && el.stage3d) G = buildWorld();
        bindPointer();
        if (G && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => { if (sh.line) subtitle(sh.line, sh.dur - 0.4); if (i === 0) cue('whoosh', { dur: 1.8 }); }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !G);
        if (G && 'ResizeObserver' in window && !el.stage.__masksFit) { el.stage.__masksFit = true; new ResizeObserver(fit).observe(el.stage); }
        if (el.glass && 'ResizeObserver' in window && !el.glass.__masksFit) {
          el.glass.__masksFit = true;
          new ResizeObserver(() => { if (modal.style.display !== 'none' && !el.glass.hidden) sizeCanvas(); }).observe(el.glass);
        }
        fit();
        view.snapNext = true; view.wordT = 0; view.endT = 0; view.missT = 0; view.leanT = 0; view.turnT = [0, 0, 0]; view.phase = '';
        if (el.glass) el.glass.classList.remove('is-arriving');
        if (G) { G.cam.p = null; G.spot = null; G.hMove = null; G.aMove = null; }
        if (el.fade) el.fade.classList.remove('is-on');
        if (isDone()) { applyVictory(); say("We sleep tonight behind the gate, Silvia, in the dressing rooms, on piles of old costumes. The masks have all turned back to face the corridor. Every one of them is smiling now."); }
        else if (!isAwake()) say("Silvia, we are at the gate of Tower III, and it is not a door: it is a wall of masks, hundreds of them, all white, all staring. In the middle, twelve great masks carry a letter each on the forehead. Six of them lie, Aurelia says. Find their page in your journal: “The Gate of a Thousand Masks”.");
        else say("The three masks are waiting, Silvia, each carved on one side only. Give each its other half. Aurelia is holding the lamp.");
        hmDemoStop(); hmPutBack();
        hm.x = HM_REST[0]; hm.y = HM_REST[1]; hm.vx = 0; hm.vy = 0; hm.lift = 0; hm.ang = HM_LEAN; hm.demoed = false;
        render();
        sizeCanvas();
        if (el.canvas) el.canvas.classList.toggle('is-feather', featherOn());
        hmArm();
        featherArm();
        setTimeout(mood, 700);   // the bed starts on its next poll (600 ms) and resets the intensity to 0.5
        const finishOpen = () => {
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          // won, but closed before the closing film: it plays now, and the reward rises after it
          if (isDone() && G && cine && !reduced() && get(CINE_OUTRO) !== 'seen') { outro(showReward); return; }
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (G) raf = requestAnimationFrame(frame);
        if (G && cine && !reduced() && !isDone() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          cine.start(openingShots(), finishOpen);
        } else finishOpen();
      }
      function closeMasksModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        current = null; activePointer = null;   // a line cut short by closing must not leave the pen (and the mirror) waiting for a release that went elsewhere
        clearInterval(hm.armT); hmDemoStop(); hmPutBack();
        hideReward(true);
        clearTimeout(reward.timer);
        if (cine && cine.active) cine.skip();
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearTimeout(subtitle.t); if (el.subtitle) el.subtitle.classList.remove('is-on');
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
        setTimeout(() => { modal.style.display = 'none'; modal.classList.remove('closing'); lockHubScroll(false); }, 220);
        if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) returnFocusTo.focus();
        returnFocusTo = null;
        if (justSet) { justSet = false; showMirror(); }
      }
      // Path III on the Quest Map, with Fragment I flashing into its place
      function showMirror() {
        if (document.documentElement.dataset.mapPath !== 'stage' && typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
        else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
        const wrap = document.getElementById('stage-map-canvas-wrap');
        if (wrap && wrap.offsetParent) setTimeout(() => wrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
      }
      window.openMasksModal = openMasksModal;
      window.closeMasksModal = closeMasksModal;
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.STAGE_OPENERS[NODE] = openMasksModal;
      if (el.close) el.close.addEventListener('click', closeMasksModal);
      if (el.rewardBtn) el.rewardBtn.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeMasksModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (hm.keys || hm.ptr !== null) { e.stopImmediatePropagation(); e.preventDefault(); hmPutBack(); return; }
        if (rewardOpen() && (!$('modal-item-acquired') || $('modal-item-acquired').style.display === 'none')) { e.stopImmediatePropagation(); hideReward(); return; }
        closeMasksModal();
      }, true);
      window.addEventListener('resize', () => { if (modal.style.display !== 'none') sizeCanvas(); });

      // ---- The card of the room on the Quest Map ----
      window.STAGE_CARDS = window.STAGE_CARDS || {};
      window.STAGE_CARDS[NODE] = () => {
        const thumb = './assets/thumbnails/masks_gate_preview.webp';
        if (isDone()) {
          return {
            badge: 'STATION 20 // FRAGMENT I',
            status: 'THE GATE OPENED ✓',
            statusClass: 'status-done-badge',
            title: 'The Gate of a Thousand Masks · Tower III',
            thumb,
            lore: 'Silvia found the six masks that tell the truth and spoke their word, and the wall of masks opened like a curtain. She gave three half-carved masks their missing halves, the way a mirror would, and the first piece of the mirror of Tower III was hers.',
            rewards: [
              { icon: '🪞', label: 'Fragment I', desc: 'Set in the mirror of Tower III' },
              { icon: '✉️', label: 'A Note Sealed in Ash', desc: 'Pinned on the last mask' }
            ],
            btnText: 'Revisit the Gate ➔',
            action: openMasksModal,
            hideReturnBtn: true
          };
        }
        const eta = typeof window.getMasksMarchEta === 'function' ? window.getMasksMarchEta() : '';
        const arrived = marchOver() || (typeof window.isAdminTester === 'function' && window.isAdminTester());
        return {
          badge: 'STATION 20 // STAGE PATH',
          status: arrived ? 'AT THE GATE OF TOWER III ✦' : (eta ? 'CROSSING THE PLATEAU ✦' : 'AT TOWER II, READY TO LEAVE ✦'),
          statusClass: 'status-live-badge',
          title: 'The Gate of a Thousand Masks · Tower III',
          thumb,
          lore: arrived
            ? 'The gate of Tower III is a wall of masks, and six of them lie. Solve the page of the same name in your journal and speak the word of the gate. Inside, three masks wait to be made whole.'
            : (eta
              ? 'Hermes and Aurelia are walking east across the plateau, after the raiders\' ruts. Arrival at the third tower in ' + eta + '. Keep its page in your journal close.'
              : 'Hermes and Aurelia will leave Tower II once you answer him on the wire: eighteen hours east to the third tower. Begin with the page “The Unsent Letter”.'),
          rewards: [
            { icon: '🎭', label: 'The Word of the Gate', desc: 'Your journal · twelve masks, six that lie' },
            { icon: '✍️', label: 'The Missing Halves', desc: 'A second trial, at the mirror' },
            { icon: '🪞', label: 'Fragment I', desc: 'One ninth of the mirror of Tower III' }
          ],
          btnText: arrived ? '✦ SPEAK AT THE GATE ➔' : 'Hermes is on his way',
          btnDisabled: !arrived,
          action: openMasksModal,
          hideReturnBtn: true
        };
      };

      // For the smoke tests: the state of the drawing, and a perfect or a wrong drawing on demand
      window.__masks = {
        carved, strokes: () => strokes.length,
        // the great masks of the wall: their letter, how lit they are, whether they grin; and where the word is typed
        great: () => (G ? G.great.map((gm) => ({ ch: gm.ch, lit: +gm.gl.toFixed(2), grin: gm.mat.map === gm.grin })) : null),
        dock: () => ({ shown: !!dock && !dock.hidden, input: !!dock && el.keyInput && el.keyInput.parentNode === dock }),
        targets: () => MASKS[maskIdx()].strokes.map((s) => s.map(toCanvas(1))),
        size: [W, H],
        pen: () => pen,
        drawTrue: () => { strokes = MASKS[maskIdx()].strokes.map((s) => s.map(toCanvas(1))); render(); },
        setStrokes: (list) => { strokes = list; render(); },
        drawHalf: () => { strokes = [MASKS[maskIdx()].strokes[0].map(toCanvas(1))]; render(); },
        drawWrong: () => { strokes = MASKS[maskIdx()].strokes.map((s) => s.map(toCanvas(-1))); render(); },
        judge: () => judge(MASKS[maskIdx()]),
        lit: () => { const L = litNow(); return { whole: L.whole.slice(), share: L.flags.map((on) => +(on.reduce((n, v) => n + v, 0) / on.length).toFixed(2)) }; },
        gfx: () => G,
        // every place the camera can stand: the films, and each resting shot (for the camera probe)
        camShots: () => ({ open: openingShots(), close: endingShots(), phases: { gate: shotFor('gate'), open: shotFor('open'), end: shotFor('end'), mask0: shotFor('mask', 0), mask1: shotFor('mask', 1), mask2: shotFor('mask', 2) } }),
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => rewardOpen(),
        // the Gilded Feather: its state, whether her ink is gold, and the colours the corridor's whole masks were painted with
        feather: () => ({ state: get(KEYS.feather) || '', on: featherOn(), nib: !!(el.canvas && el.canvas.classList.contains('is-feather')),
          ink: herInk().line, waiting: featherWaiting(), steady: STEADY }),
        world: () => {
          if (!G) return { gl: false };
          return {
            gl: true, phase: view.phase, hermes: G.hermes ? [+G.hermes.position.x.toFixed(2), +G.hermes.position.z.toFixed(2)] : null,
            gate: +G.gateOpen.toFixed(2), open: G.stations.map((st) => +st.open.toFixed(2)),
            whole: G.stations.filter((st) => st.mat.map === st.whole).length, shard: +G.shardLight.intensity.toFixed(2),
            glass: el.glass ? !el.glass.hidden : null, post: !!(G.fx && G.fx.post)
          };
        },
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        // the hand mirror: where its glass is (mask units and screen pixels), whether it is in her hand, and how much of each
        // layer lies inside the glass (points of the carved half, of her half, and of each folded over the dotted line)
        mirror: () => {
          const r = el.canvas.getBoundingClientRect(), rad = hm.R / hm.k, L = hmLayers();
          const inside = (list) => [].concat(...list.map((st) => resample(st, 3))).filter((p) => Math.hypot(p[0] - hm.x, p[1] - hm.y) <= rad).length;
          return { at: [+hm.x.toFixed(1), +hm.y.toFixed(1)], rest: HM_REST.slice(), look: HM_LOOK.slice(), lift: +hm.lift.toFixed(2), held: hmHeld(), by: hm.ptr !== null ? 'hand' : hm.keys ? 'keys' : hm.demo ? 'ghost' : null,
            screen: [+(r.left + hm.x * hm.k).toFixed(1), +(r.top + hm.y * hm.k).toFixed(1)], radius: +hm.R.toFixed(1), grip: +(HM_GRIP * hm.R).toFixed(1), hold: HM_HOLD,
            reach: [+(Math.sin(-HM_HOLD) * HM_GRIP * hm.R).toFixed(1), +(Math.cos(HM_HOLD) * HM_GRIP * hm.R).toFixed(1)],   // from the middle of the glass to the hand that holds it, in pixels
            seen: hmSeen(), ghost: !!hm.demo, tip: !!(hm.tip && !hm.tip.hidden), snap: hm.snap,
            sees: hm.lift > 0.5 ? { gold: inside(L.gold), hers: inside(L.hers), goldFold: inside(L.goldFold), hersFold: inside(L.hersFold) } : null };
        },
        settle: () => { view.wordT = 0; view.endT = 0; view.turnT = [0, 0, 0]; view.snapNext = true; syncWorld(); }
      };
    })();
