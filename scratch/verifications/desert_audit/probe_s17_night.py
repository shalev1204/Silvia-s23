"""S17 part III, the night signal: how Tower II reads through the arch. Opens the station from Silvia's save with the dawn
already won and the little mirror handed over, and saves shots of the night scene (light off, light on, her own flash, the fire)
on a Mac, a fullscreen 4:3 window and a phone. Args: SCRATCH_DIR OUT [PORT]."""
import json, os, sys
from playwright.sync_api import sync_playwright
from walk_common import Walk, W
SP, OUT = sys.argv[1], sys.argv[2]
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8818
W.start_server(port=PORT)
save = (lambda s: s.get("data", s))(json.load(open(os.path.join(SP, "silvia_save.json"))))
save = dict(save)
save.update({"order_cairn5_awake": "true", "order_cairn5_dawn_done": "true", "order_cairn5_mirror_raised": "true", "order_cairn5_lamp": "lit",
             "order_cairn5_howto": "seen", "order_cairn5_cine_intro": "seen"})
M = "modal-solstice-arch"
with sync_playwright() as p:
    for vw, vh, tag in ((1440, 900, "mac"), (1624, 1224, "wide"), (390, 844, "phone")):
        w = Walk(p, os.path.join(OUT, tag), save, PORT, vw, vh)
        w.open(); w.js("window.openSolsticeModal()"); w.wait(1500)
        for _ in range(60):
            if not w.js("window.__cairn5.cine()"): break
            w.js("window.__cairn5.skipCine()"); w.wait(400)
        for _ in range(6):
            if w.js("(h => h && !h.hidden)(document.getElementById('solstice3d-howto'))"):
                w.js("document.getElementById('btn-solstice-howto-skip').click()"); w.wait(500)
        if tag == "wide": w.js("(b => b && b.click())(document.querySelector('#%s .gf-fold'))" % M); w.wait(600)
        w.wait(2500)
        print(tag, "state:", json.dumps(w.js("window.__cairn5.state()")), json.dumps(w.js("window.__cairn5.world()"))[:200])
        stage = w.page.locator("#solstice3d-stage")
        k = [0]
        def shot(name):
            k[0] += 1; stage.screenshot(path=os.path.join(w.out, "n%d_%s.png" % (k[0], name)))
        shot("dark")
        # the far light on: wait for the pattern to light it
        for _ in range(80):
            if w.js("window.__cairn5.world().tower") > 0.5: break
            w.wait(60)
        shot("light")
        w.wait(6000)
        box = stage.bounding_box()
        w.page.mouse.move(box["x"] + box["width"] * 0.5, box["y"] + box["height"] * 0.5); w.page.mouse.down(); w.wait(500)
        shot("flash"); w.page.mouse.up(); w.wait(400)
        print(tag, "errors:", [e for e in w.errors if "404" not in e][:5])
        w.b.close()
    # the same courtyard before and during the dawn, and in the spent day: the land and the sky at every hour
    day = dict(save); day.update({"order_cairn5_dawn_done": "false", "order_cairn5_mirror_raised": "false"})
    w = Walk(p, os.path.join(OUT, "hours"), day, PORT, 1440, 900)
    w.open(); w.js("window.openSolsticeModal()"); w.wait(1500)
    for _ in range(60):
        if not w.js("window.__cairn5.cine()"): break
        w.js("window.__cairn5.skipCine()"); w.wait(400)
    for _ in range(6):
        if w.js("(h => h && !h.hidden)(document.getElementById('solstice3d-howto'))"):
            w.js("document.getElementById('btn-solstice-howto-skip').click()"); w.wait(500)
    w.wait(2500)
    stage = w.page.locator("#solstice3d-stage")
    stage.screenshot(path=os.path.join(w.out, "h1_night_board.png"))
    w.js("(G => { G.cam.tYaw = 0.45; G.cam.tPitch = 0.5; G.cam.tDist = 40; })(window.__cairn5.gfx())"); w.wait(2500)
    stage.screenshot(path=os.path.join(w.out, "h2_night_low.png"))
    w.js("window.__cairn5.startDawn()"); w.wait(6000)
    stage.screenshot(path=os.path.join(w.out, "h3_dawn_low.png"))
    w.js("(G => { G.cam.tYaw = 0; G.cam.tPitch = 0.86; G.cam.tDist = 31; })(window.__cairn5.gfx())"); w.wait(2500)
    stage.screenshot(path=os.path.join(w.out, "h4_dawn_board.png"))
    w.js("window.__cairn5.expireStep()"); w.wait(2200)
    stage.screenshot(path=os.path.join(w.out, "h5_day.png"))
    print("hours errors:", [e for e in w.errors if "404" not in e][:5])
    w.b.close()

