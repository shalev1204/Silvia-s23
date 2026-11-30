"""Station 22 · the listening horn: plays the gesture with real pointer events and saves screenshots.
usage: python3 probe.py [desktop|mobile] [port]"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
WHICH = sys.argv[1] if len(sys.argv) > 1 else "desktop"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8903
VW, VH = (1440, 900) if WHICH == "desktop" else (390, 844)
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s22/" + WHICH
fails = []


def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + (("  [" + str(extra)[:200] + "]") if extra != "" else ""))
    if not ok:
        fails.append(what)


CLOSE_JS = """(() => { const W = window.__gallery.gfx(), h = W.hermes.position; W.camera.position.set(h.x + %s, %s, h.z + %s); W.camera.lookAt(h.x, 1.3, h.z);
  W.camera.updateMatrixWorld(); W.sectors.forEach(s => s.g.visible = true); W.renderer.setRenderTarget(null); W.renderer.render(W.scene, W.camera); return W.renderer.domElement.toDataURL('image/jpeg', 0.9); })()"""

with sync_playwright() as p:
    H.serve(PORT, [])
    st = H.stage_state(extra={"order_gallery_howto": "seen", "order_gallery_cine_intro": "seen"})
    st = {k: v for k, v in st.items() if k not in ("order_whispering_gallery_focus", "order_whispering_gallery_completed")}
    st["order_stage_pause_skipped_42"] = "true"; st["order_sheet_seal_42"] = "true"
    w = H.stage_walk(p, OUT, st, PORT, VW, VH)
    js = w.js; pg = w.page
    # on the phone size the hand is a finger: real touch events through the browser's own input pipeline
    class Finger:
        def __init__(self):
            self.cdp = pg.context.new_cdp_session(pg)
            self.cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 1})
            self.at = [0, 0]
        def move(self, x, y):
            self.at = [x, y]
            if getattr(self, "is_down", False):
                self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y, "id": 1}]})
        def down(self):
            self.is_down = True
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": self.at[0], "y": self.at[1], "id": 1}]})
        def up(self):
            self.is_down = False
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        def click(self, x, y):
            self.move(x, y); self.down(); pg.wait_for_timeout(60); self.up()
    hand = pg.mouse if WHICH == "desktop" else Finger()
    world = lambda: js("window.__gallery.world()")
    pos = lambda: js("window.__gallery.pos()")
    at = lambda x, y: js("window.__gallery.screenOf(%f, 0, %f)" % (x * 1.15, -y * 1.15))   # varas -> screen
    pg.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
    js("document.getElementById('gallery3d-canvas').addEventListener('pointerdown', e => { window.__lastPT = e.pointerType; }, true)")
    js("window.STAGE_OPENERS[42]()"); w.wait(4200)
    w.shot("door")
    # the ghost hand: three stills of its slide
    seen = []
    for i in range(14):
        ww = world(); seen.append(ww.get("hand"))
        if ww.get("hand") and len([s for s in seen if s]) in (2, 5, 8):
            w.shot("ghost_%d" % len([s for s in seen if s]))
        w.wait(350)
    check(any(seen), "the ghost hand shows on the scene before she has slid the horn", seen)
    check(js("window.__gallery.gestureSeen()") is False, "the gesture is not yet marked as seen")

    # close-ups of the horn (for the eye)
    import base64
    for name, args in (("close_front", ("0.4", "1.9", "2.6")), ("close_side", ("2.4", "2.0", "0.6")), ("close_top", ("0.2", "4.5", "2.2"))):
        url = js(CLOSE_JS % args)
        open(os.path.join(OUT, name + ".jpg"), "wb").write(base64.b64decode(url.split(",", 1)[1]))
    w.wait(300)

    # hover: the horn answers the mouse
    h0 = js("window.__gallery.hornAt()")
    if WHICH == "desktop":
        pg.mouse.move(h0[0] + 300, h0[1] - 200); w.wait(200)
        check("is-grab" not in js("document.getElementById('gallery3d-canvas').className"), "away from the horn the cursor is the plain one")
        pg.mouse.move(h0[0], h0[1] - 6); w.wait(400)
        check("is-grab" in js("document.getElementById('gallery3d-canvas').className"), "over the horn the cursor is a hand")
        w.shot("hover")

    # a press on the horn without moving does nothing (no step, no listening)
    hand.move(h0[0], h0[1] - 4); hand.down(); w.wait(250); hand.up(); w.wait(300)
    check(pos() == [0, -3.5] and js("localStorage.getItem('order_hint_s22-focus_fails')") is None, "a press on the horn alone moves nothing and listens to nothing", pos())

    # slide it: from the door to the middle, slowly (the horn stays under the hand)
    def drag(to, steps=24, pause=30, hold=True):
        for i in range(1, steps + 1):
            hand.move(cur[0] + (to[0] - cur[0]) * i / steps, cur[1] + (to[1] - cur[1]) * i / steps); w.wait(pause)
        cur[0], cur[1] = to[0], to[1]
    cur = [h0[0], h0[1] - 4]
    hand.move(cur[0], cur[1]); hand.down(); w.wait(80)
    mid = at(0, 0)
    drag([mid[0], mid[1] - 4], 30, 30)
    w.wait(250)
    ww = world(); hp = js("window.__gallery.hornAt()")
    print("   stage:", js("(() => { const r = document.getElementById('gallery3d-stage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()"), "pointer:", js("window.__lastPT"))
    check(ww.get("held") and abs(hp[0] - cur[0]) < 14 and abs(hp[1] - (cur[1] + 4)) < 14, "sliding: the horn is under the hand", (hp, cur, ww.get("horn")))
    check(js("window.__gallery.gestureSeen()") is True and not ww.get("hand"), "she has slid it herself: the ghost hand is gone for good")
    w.shot("slide_mid")
    # on toward the pin: nothing until within a vara, then the rings tighten and brighten
    trail = []
    for x in (-1.5, -1.9, -2.2, -2.5, -2.8, -3.0, -3.3, -3.8):
        t = at(x, 0); drag([t[0], t[1] - 4], 10, 30); w.wait(450)
        ww = world(); trail.append((x, ww["horn"], ww["ring"], round(js("window.__gallery.liveClarity()"), 2)))
        if x in (-1.5, -2.2, -2.5, -3.0, -3.8):
            w.shot("slide_%s" % str(x).replace("-", "w").replace(".", "_"))
    for row in trail:
        print("   ", row)
    rings = {x: r for x, _, r, _ in trail}
    check(rings[-1.5] == [0, 0] and rings[-1.9] == [0, 0], "more than a vara from the pin: no ring, no whisper")
    check(0 < rings[-2.2][1] < rings[-2.5][1] < rings[-2.8][1] < rings[-3.0][1] and rings[-2.2][0] > rings[-2.5][0] > rings[-2.8][0] > rings[-3.0][0],
          "nearer the pin the rings are tighter and brighter", rings)
    check(rings[-3.3][1] < rings[-3.0][1] and rings[-3.8][1] < rings[-3.3][1], "past the pin they slacken and fade again")
    check(js("window.__gallery.atFocus()") is False, "the horn passing over the pin does not find it for her")
    # let go while moving: it runs on a little and drops into a half-vara
    t = at(-1.0, 1.0); drag([t[0], t[1] - 4], 6, 16)
    hand.up(); w.wait(900)
    ww = world(); pp = pos()
    check(not ww.get("held") and ww["horn"] == pp and all(abs(v * 2 - round(v * 2)) < 1e-6 for v in pp), "let go, the horn drops into the nearest half-vara", (ww["horn"], pp))
    w.wait(500)
    check(world().get("chip") is True, "at rest, the chip to listen stands by the horn")
    w.shot("rest_chip")
    # the chip listens where the horn rests (a miss here)
    pg.click("#btn-gallery-horn-listen"); w.wait(400)
    check("Nothing reaches him" in js("document.getElementById('gallery-focus-feedback').innerText") and js("localStorage.getItem('order_hint_s22-focus_fails')") == "1", "the chip listens: a miss away from the pin")
    # a tap on the floor still sends Hermes there (the old way), and the keyboard still walks him
    t = at(-2, -1); hand.click(t[0], t[1]); w.wait(200)
    check(pos() == [-2, -1], "a tap on the floor still sends Hermes there", pos())
    w.wait(2500)
    pg.focus("#gallery-plan"); pg.keyboard.press("ArrowUp"); pg.keyboard.press("ArrowUp"); w.wait(1500)
    check(pos() == [-2, 0] and world()["horn"] == [-2, 0], "the arrow keys still walk him, and the horn goes with him", (pos(), world()["horn"]))
    # the horn to the pin, by hand, and the chip
    h1 = js("window.__gallery.hornAt()"); cur = [h1[0], h1[1] - 4]
    hand.move(cur[0], cur[1]); hand.down(); w.wait(80)
    t = at(-3, 0); drag([t[0], t[1] - 4], 16, 40); w.wait(600)
    w.shot("on_pin_held")
    hand.up(); w.wait(1200)
    check(pos() == [-3, 0], "the horn rests three varas west on the long axis", pos())
    w.shot("on_pin_rest")
    pg.click("#btn-gallery-horn-listen"); w.wait(600)
    check(js("window.__gallery.atFocus()") and js("localStorage.getItem('order_whispering_gallery_focus')") == "true", "listening there: the west pin")
    check(world().get("chip") is False, "the chip leaves with the search")
    w.wait(2500); w.shot("focus")
    for _ in range(40):
        if not js("window.__gallery.playing()"):
            break
        w.wait(250)
    w.wait(1200); w.shot("bells")
    print("errors:", w.errors)
    check(not w.errors, "no page or console errors")
    print("FAILS:", fails)
    w.close()
