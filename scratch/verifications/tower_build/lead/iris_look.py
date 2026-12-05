"""4 Dec: the brass iris with real leaves, held at several openings over the map of the Peaks. Port 8941."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
from PIL import Image
import harness as H
PORT = 8941
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/iris"
H.serve(PORT, [])
with sync_playwright() as p:
    for vname, (vw, vh) in (("mac", (1440, 900)), ("phone", (390, 844))):
        w = H.walk(p, OUT + "/" + vname, H.peak_state(extra={"order_active_map_path": "peaks"}), PORT, vw, vh)
        w.open(); w.js("window.switchMapPath && window.switchMapPath('peaks')"); w.wait(4500)
        w.js("document.getElementById('peaks-map-canvas-wrap').scrollIntoView({block: 'center'})"); w.wait(400)
        shots = []
        for i, (e, first) in enumerate(((0, True), (0.1, True), (0.2, True), (0.35, False), (0.55, False), (0.8, False), (1, False))):
            w.js("window.TowerFrame.irisAt(document.getElementById('peaks-map-canvas-wrap'), %f, %s)" % (e, "true" if first else "false")); w.wait(500)
            f = os.path.join(w.out, "iris_%d.png" % i); w.page.locator("#peaks-map-canvas-wrap").screenshot(path=f); shots.append(f)
        ims = [Image.open(f).convert("RGB") for f in shots]; h = 420; ims = [i.resize((int(i.width * h / i.height), h)) for i in ims]
        s = Image.new("RGB", (sum(i.width for i in ims), h)); x = 0
        for i in ims: s.paste(i, (x, 0)); x += i.width
        s.save(OUT + "/sheet_%s.jpg" % vname, quality=85); print(vname, s.size, [e for e in w.errors if "favicon" not in e][:3])
        w.ctx.close()
