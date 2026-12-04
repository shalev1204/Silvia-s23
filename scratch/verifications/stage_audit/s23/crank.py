"""S23 crank robustness probe (04-12-2026): turns the crank with the real mouse in circles (a steady hand, 1.2 turns a second,
a move every 15 ms) and checks the old song plays through its six measures; samples the drum every animation frame (backward
steps, jumps). Then: the How to play opened mid-turn lets the crank go; a mouse lifted outside our hearing. Env SOFT=1 / THR=n.
Args: OUT [PORT 8990]."""
import os, sys, time, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from walk_common import W as WC  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8990
if os.environ.get("SOFT"): WC.CHROMIUM_ARGS = []
H.serve(PORT, [])
SEEN = {"order_sheet_seal_43": "true", "order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen", "order_orchestra_gesture_seen": "seen"}
SAMPLER = """(() => { const out = []; let go = true; const f = (t) => { if (!go) return; const c = window.__orchestra.crank(); out.push([t, c ? c.pos : -1, c ? c.held : false]); requestAnimationFrame(f); };
  requestAnimationFrame(f); window.__probeStop = () => { go = false; return out; }; })()"""
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
def circle(w, c, turns, tps, start=-math.pi / 2):
    t0 = time.time(); R = max(c["r"], 22)
    while True:
        u = (time.time() - t0) * tps
        if u >= turns: break
        a = start + u * math.pi * 2
        w.page.mouse.move(c["x"] + R * math.cos(a), c["y"] + R * math.sin(a)); time.sleep(0.015)
with sync_playwright() as p:
    for vw, vh in ((1440, 900), (390, 844)):
        w = H.stage_walk(p, os.path.join(OUT, f"{vw}"), H.stage_state(extra=SEEN), PORT, vw, vh)
        w.open(); js = w.js; O = "window.__orchestra"
        if os.environ.get("THR"):
            cdp = w.ctx.new_cdp_session(w.page); cdp.send("Emulation.setCPUThrottlingRate", {"rate": float(os.environ["THR"])})
        js("window.STAGE_OPENERS[43]()"); w.wait(3500); js(f"{O}.settle()"); w.wait(1500)
        c = js(f"{O}.crank()")
        print(f"== {vw}x{vh} crank", c and {k: c[k] for k in ('x', 'y', 'r', 'size', 'free')})
        # 1 · the old song by hand: six measures and a little more
        js(SAMPLER)
        w.page.mouse.move(c["gripX"], c["gripY"]); w.wait(200); w.page.mouse.down(); w.wait(100)
        circle(w, c, 6.6, 1.2)
        w.page.mouse.up(); w.wait(2500)
        out = js("window.__probeStop()")
        gaps = [out[i + 1][0] - out[i][0] for i in range(len(out) - 1)]
        fps = 1000 / (sum(gaps) / len(gaps)) if gaps else 0
        held = [o for o in out if o[2]]
        print("   pos samples", [round(o[1], 2) for o in held[::40]])
        back = sum(1 for i in range(1, len(held)) if held[i][1] < held[i - 1][1] - 0.002 and held[i - 1][1] - held[i][1] < 3)
        maxstep = max([abs(held[i][1] - held[i - 1][1]) for i in range(1, len(held)) if abs(held[i][1] - held[i - 1][1]) < 3] or [0])
        heard = js(f"{O}.heard()")
        check(heard, f"the old song heard by hand (fps={fps:.0f}, frames held={len(held)}, backward steps={back}, max step={maxstep:.3f} turn)", js("document.getElementById('orchestra-listen-feedback').textContent"))
        w.shot(f"after_old_{vw}")
        # 2 · the How to play opened mid-turn: the crank lets go, and works again after
        w.wait(1500); c = js(f"{O}.crank()")
        w.page.mouse.move(c["gripX"], c["gripY"]); w.page.mouse.down(); circle(w, c, 0.3, 1.0)
        js("document.getElementById('btn-orchestra-howto').click()"); w.wait(400)
        c2 = js(f"{O}.crank()")
        check(not c2 or not c2["held"], "the How to play opened mid-turn lets the crank go", c2)
        w.page.mouse.up(); w.page.keyboard.press("Escape"); w.wait(4500)
        c = js(f"{O}.crank()")
        check(c and c["free"] and not c["held"], "after the How to play the crank is free again", c)
        check(not [e for e in w.errors if "JS" in e], "no JS errors", w.errors[:3])
        w.b.close()
print("FAILS:", fails)
