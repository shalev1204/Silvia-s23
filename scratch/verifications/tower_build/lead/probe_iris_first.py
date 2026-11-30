"""The first iris of a visit (with frost), stepped frame by frame on the map of the dome."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8937
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/iris"
H.serve(PORT, [])
st = H.peak_state("s29", extra={"order_active_map_path": "peaks"})
STEP = "t => { document.querySelectorAll('.tower-iris *').forEach(e => e.getAnimations().forEach(a => { a.pause(); a.currentTime = t; })); }"
with sync_playwright() as p:
    for vw, vh in ((1440, 900), (390, 844)):
        w = H.walk(p, OUT, st, PORT, vw, vh)
        w.page.goto(w.base + "/index.html")
        w.page.wait_for_selector(".tower-iris.is-first", state="attached", timeout=20000)
        w.page.evaluate(STEP, 0)
        w.page.evaluate("document.getElementById('peaks-map-canvas-wrap').scrollIntoView({block:'center'})")
        for t in (200, 1300, 1800, 2400):
            w.page.evaluate(STEP, t); w.page.wait_for_timeout(90)
            w.page.screenshot(path=os.path.join(OUT, f"first_{vw}_{t}.png"))
        print(vw, w.errors[:4])
        w.b.close()
