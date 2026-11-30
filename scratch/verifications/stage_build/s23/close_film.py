"""S23: a burst of page screenshots through the closing film (door, stair, drawer), to judge it by eye. Args: OUT [PORT 8843]."""
import os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8843
H.serve(PORT, ["s23"])
with sync_playwright() as p:
    extra = {"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen", "order_orchestra_heard": "true",
             "order_orchestra_pins": "[2,1,5,0,5,3]"}
    w = H.stage_walk(p, OUT, H.stage_state(extra=extra), PORT, 1440, 900)
    w.open(); js = w.js
    js("window.STAGE_OPENERS[43]()"); w.wait(2500)
    js("window.__orchestra.play()")
    t0 = time.time()
    for i in range(40):
        if js("window.__orchestra.rewardOpen()"): break
        sub = js("(document.getElementById('orchestra3d-subtitle') || {}).textContent || ''")[:24]
        w.page.screenshot(path=os.path.join(OUT, "f%02d.jpg" % i), type="jpeg", quality=70)
        print("f%02d %.1fs %s" % (i, time.time() - t0, sub))
        w.wait(700)
    print("errors", [e for e in w.errors if "favicon" not in e][:5])
