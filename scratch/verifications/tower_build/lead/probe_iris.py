"""Probe of the frame of Tower I: the iris over the map, frame by frame, and with reduced motion."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8936
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/iris"
H.serve(PORT, [])
st = H.peak_state("s29", extra={"order_active_map_path": "peaks"})
with sync_playwright() as p:
    for vw, vh in ((1440, 900), (390, 844)):
        w = H.walk(p, OUT, st, PORT, vw, vh)
        w.page.goto(w.base + "/index.html"); w.page.wait_for_timeout(1500)
        w.page.evaluate("document.getElementById('peaks-map-canvas-wrap').scrollIntoView({block:'center'})")
        # play it again under control: pause every animation and step through it
        w.page.evaluate("window.TowerFrame.iris(document.getElementById('peaks-map-canvas-wrap'))")
        for t in (300, 1100, 1600, 2100, 2800):
            w.page.evaluate("""t => { document.querySelectorAll('.tower-iris *').forEach(e => e.getAnimations().forEach(a => { a.pause(); a.currentTime = t; })); }""", t)
            w.page.wait_for_timeout(120)
            w.page.screenshot(path=os.path.join(OUT, f"iris_{vw}_{t}.png"))
        print(vw, "iris present:", w.js("() => !!document.querySelector('.tower-iris')"), "errors:", w.errors[:4])
        w.b.close()
    w = H.walk(p, OUT, st, PORT, 1440, 900)
    w.page.emulate_media(reduced_motion="reduce")
    w.page.goto(w.base + "/index.html"); w.page.wait_for_timeout(1800)
    print("reduced motion, iris:", w.js("() => !!document.querySelector('.tower-iris')"), "call:", w.js("() => typeof window.TowerFrame.call"), "sound:", w.js("() => window.TowerFrame.sound('iris_open')"), w.errors[:3])
    w.b.close()
