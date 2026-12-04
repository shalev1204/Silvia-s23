// S20 hand mirror follow, 04-12-2026: the hmTick equations (copied) stepped at fixed frame times, from rest to a held target and back
// home. Prints overshoot past the target and the number of direction reversals per axis: none may grow at low fps.
const AX = 150, K1 = 680, C1 = 43, K0 = 170, C0 = 26;
function run(fps, mode) {
  const dt = Math.min(0.1, 1 / fps); let x = 31, v = 0; const tgt = 200, out = []; let t = 0;
  while (t < 2.5) {
    const T = t < 1.2 ? tgt : 31, held = t < 1.2, x0 = x;
    if (held && mode === 'hand') { x += (T - x) * (1 - Math.exp(-dt * 34)); v = (x - x0) / dt; }
    else { const K = held ? K1 : K0, C = held ? C1 : C0, n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n;
      for (let i = 0; i < n; i++) { v += ((T - x) * K - v * C) * h; x += v * h; } }
    out.push(x); t += dt;
  }
  let over = 0, under = 0, rev = 0;
  out.forEach((xx, i) => { if (i * dt < 1.2) over = Math.max(over, xx - tgt); else under = Math.max(under, 31 - xx);
    if (i > 1) { const a = out[i - 1] - out[i - 2], b = xx - out[i - 1]; if (a * b < 0 && Math.abs(a) > 0.05 && Math.abs(b) > 0.05) rev++; } });
  return `fps=${String(fps).padStart(3)} ${mode.padEnd(5)} overshoot=${over.toFixed(2)} undershoot-home=${under.toFixed(2)} reversals=${rev}`;
}
for (const mode of ['hand', 'ghost']) for (const fps of [120, 60, 30, 15, 7, 4, 2]) console.log(run(fps, mode));
