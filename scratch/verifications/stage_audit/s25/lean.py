"""S25 taper lean probe (04-12-2026): moves the mouse at a steady 300 px/s across the theatre and samples the taper's lean every
animation frame. At a steady pace the lean should settle near -vx * 0.045 = -13.5 degrees whatever the frame rate.
Env SOFT=1 / THR=n. Args: OUT [PORT 8987]."""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from walk_common import W as WC  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8987
if os.environ.get("SOFT"): WC.CHROMIUM_ARGS = []
H.serve(PORT, [])
SEEN = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_gesture_seen": "seen"}
SAMPLER = """(() => { const out = []; let go = true; const f = (t) => { if (!go) return; out.push([t, window.__shadow.taper().lean]); requestAnimationFrame(f); };
  requestAnimationFrame(f); window.__probeStop = () => { go = false; return out; }; })()"""
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state("s23", "s24", extra=SEEN), PORT, 1440, 900)
    w.open(); js = w.js
    if os.environ.get("THR"):
        cdp = w.ctx.new_cdp_session(w.page); cdp.send("Emulation.setCPUThrottlingRate", {"rate": float(os.environ["THR"])})
    js("window.STAGE_OPENERS[45]()"); w.wait(3000)
    r = js("(() => { const b = document.getElementById('shadow3d-stage').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()")
    y = r[1] + r[3] * 0.3; x0 = r[0] + r[2] * 0.15; x1 = r[0] + r[2] * 0.85
    w.page.mouse.move(x0, y); w.wait(600)
    js(SAMPLER)
    t0 = time.time(); dur = (x1 - x0) / 300
    while True:
        u = (time.time() - t0) / dur
        if u >= 1: break
        w.page.mouse.move(x0 + (x1 - x0) * u, y); w.wait(16)
    out = js("window.__probeStop()")
    mid = [o[1] for o in out[len(out) // 4: 3 * len(out) // 4]]
    gaps = [out[i + 1][0] - out[i][0] for i in range(len(out) - 1)]
    fps = 1000 / (sum(gaps) / len(gaps)) if gaps else 0
    print(f"fps={fps:.0f} frames={len(out)} lean mid-run: mean={sum(mid)/max(1,len(mid)):.1f} min={min(mid):.1f} max={max(mid):.1f} errors={[e for e in w.errors if 'JS' in e][:2]}")
    w.b.close()
