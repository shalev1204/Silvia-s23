"""S25 · how many frames a second while the taper moves over the linen with three lamps burning (the heaviest case)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H
from playwright.sync_api import sync_playwright
PORT = 8906; H.serve(PORT, [])
S = "window.__shadow"
with sync_playwright() as p:
    extra = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_set": "true"}
    w = H.stage_walk(p, sys.argv[1], H.stage_state("s23", "s24", extra=extra), PORT, 1440, 900)
    w.open(); w.js("window.STAGE_OPENERS[45]()"); w.wait(4500)
    w.js("window.__n = 0; (function f() { window.__n++; requestAnimationFrame(f); })()")
    def fps(move):
        n0 = w.js("window.__n"); t0 = w.js("performance.now()")
        for k in range(60):
            if move: w.page.mouse.move(300 + (k % 20) * 25, 350 + (k % 7) * 20)
            w.wait(33)
        return round((w.js("window.__n") - n0) / (w.js("performance.now()") - t0) * 1000)
    print("three lamps, pointer away:", fps(False))
    print("three lamps, taper moving:", fps(True))
    for i in range(3): w.js(S + ".light(%d,false)" % i)
    w.wait(800)
    print("no lamp, taper moving:", fps(True))
    w.shot("linen_dark_taper")
    print(w.errors)
    w.close()
