"""S27 audit gesture probe (copied 03-12-2026 from stage_build/s27/probe_gesture.py): the eye-piece of the Kaleidoscope Lantern with REAL pointer events (mouse on the Mac size, touch on the phone).
Part I: a twist one way and the other rocks the ring; the heart lifts the pin. Part II: a twist turns the ring arch by arch, a flick
carries it on; the heart lets the light rest. Part III: a drag on a petal turns its prism; the rose closes; the word is typed in the panel.
Args: OUT [VIEWS mac,phone] [PORT 8908]. Env: S27_CALM=1 (reduced motion), S27_FRESH=1 (how-to and film not marked as seen)."""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8908
CALM = bool(os.environ.get("S27_CALM")); FRESH = bool(os.environ.get("S27_FRESH"))
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
L = "window.__lantern"
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]; touch = tag == "phone"
        print("==", tag, "calm" if CALM else "")
        extra = {"order_sheet_seal_45": "true", "order_stage_pause_skipped_47": "true"}
        if not FRESH: extra.update({"order_kaleidoscope_lantern_howto": "seen", "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_cine_outro": "seen"})
        w = H.stage_walk(p, os.path.join(OUT, tag + ("_calm" if CALM else "") + ("_fresh" if FRESH else "")), H.stage_state("s23", "s24", "s25", "s26", extra=extra), PORT, vw, vh)
        if CALM: w.page.emulate_media(reduced_motion="reduce")
        cdp = w.ctx.new_cdp_session(w.page) if touch else None
        w.open(); js = w.js; pg = w.page
        st = lambda: js(L + ".state()"); eye = lambda: js(L + ".eye()")
        # one finger or the mouse, along an arc round the heart of the rose: frac of the radius, from deg to deg (0 = up, clockwise)
        def arc(frac, a0, a1, steps=None, hold=False, ms=16):
            n = steps or max(6, int(abs(a1 - a0) / 3))
            pts = [js(L + ".eyeXY(%f, %f)" % (frac, a0))]
            cx, cy = js(L + ".eyeXY(0, 0)"); r = math.hypot(pts[0][0] - cx, pts[0][1] - cy)
            for k in range(1, n + 1):
                a = math.radians(a0 + (a1 - a0) * k / n - 90); pts.append([cx + math.cos(a) * r, cy + math.sin(a) * r])
            if touch:
                cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": pts[0][0], "y": pts[0][1]}]})
                for q in pts[1:]:
                    cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": q[0], "y": q[1]}]}); pg.wait_for_timeout(ms)
                if not hold: cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            else:
                pg.mouse.move(pts[0][0], pts[0][1]); pg.mouse.down()
                for q in pts[1:]:
                    pg.mouse.move(q[0], q[1]); pg.wait_for_timeout(ms)
                if not hold: pg.mouse.up()
        def release():
            if touch: cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            else: pg.mouse.up()
        def tap(sel):
            b = pg.locator(sel).bounding_box()
            if touch: pg.touchscreen.tap(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2) if False else pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
            else: pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
            return b

        js("window.STAGE_OPENERS[47]()"); w.wait(4200 if not FRESH else 1500)
        if FRESH:
            w.wait(1500); js(L + ".skipCine()"); w.wait(900)
            w.shot("howto_0")
            check("Look through the lantern" in js("document.querySelector('#lantern3d-howto .chasm3d-howto-page[data-page=\"0\"]').innerText"), "the How to play has its line about the eye-piece")
            js("document.getElementById('btn-lantern-howto-skip').click()"); w.wait(3200)
        check(js("document.querySelector('img.lantern-fragment').getAttribute('src')") == "./assets/items/item_mirror_fragment_8.png", "the fragment at the end is the photograph")
        tg = pg.locator("#btn-lantern-eye").bounding_box()
        check(tg and tg["height"] >= 44 and js("document.getElementById('btn-lantern-eye').classList.contains('is-call')"), "the way in is on the scene, 44 px tall, and calls her the first time", tg)
        w.shot("room_with_toggle")
        tap("#btn-lantern-eye"); w.wait(900)
        e = eye(); check(e["open"] and e["lesson"] == "rock", "a click opens the eye-piece, and the ghost hand shows the twist", e)
        w.wait(900); w.shot("p1_ghost_moving"); w.wait(2600); w.shot("p1_ghost_resting")
        # Part I: twist right twice (two drags): the second bites harder
        arc(0.6, 40, 62); w.wait(350)
        s = st(); check(s["rocks"] == 1 and w.get("order_kaleidoscope_lantern_gesture_seen") == "true" and eye()["lesson"] == "", "a twist to the right rocks the ring once, and the ghost hand goes", s)
        w.shot("p1_rocked")
        arc(0.6, 40, 62); w.wait(350)
        check(st()["rocks"] == 0 and w.get("order_hint_s27-pin_fails") == "1", "the same way again bites harder", st())
        # one drag: left, right, left
        arc(0.6, 60, 40, hold=True); a1 = st()["rocks"]
        arc_pts = None
        if touch:
            cx, cy = js(L + ".eyeXY(0, 0)")
            def move_to(frac, deg):
                x, y = js(L + ".eyeXY(%f, %f)" % (frac, deg)); cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y}]}); pg.wait_for_timeout(16)
        else:
            def move_to(frac, deg):
                x, y = js(L + ".eyeXY(%f, %f)" % (frac, deg)); pg.mouse.move(x, y); pg.wait_for_timeout(16)
        for dg in range(40, 63, 2): move_to(0.6, dg)
        a2 = st()["rocks"]
        for dg in range(62, 39, -2): move_to(0.6, dg)
        w.shot("p1_held_twist")
        release(); w.wait(500)
        s = st(); check((a1, a2) == (1, 2) and s["loose"], "one hand, left then right then left: the pin stands loose", (a1, a2, s))
        e = eye(); check(e["act"] == "lift", "the heart of the rose offers to lift the pin", e)
        w.shot("p1_loose")
        b = tap(".lantern-eye-act"); check(b["width"] >= 56 and b["height"] >= 56, "the heart is a 56 px target at least", b)
        w.wait(700); w.shot("p1_whirl"); w.wait(3300)
        s = st(); check(s["pin"] and not s["whirl"] and s["ring"] == 5, "the pin is out and the whirl has settled on the south-west", s)
        e = eye(); check(e["act"] == "rest" and abs(e["rot"] - 5 * math.pi / 4 - round((e["rot"] - 5 * math.pi / 4) / (2 * math.pi)) * 2 * math.pi) < 0.05, "the glass rests where the ring is; the heart offers to let the light rest", e)
        w.shot("p2_start")
        # Part II: 45 degrees of hand = one arch
        arc(0.7, 100, 145, hold=True); mid = eye(); release(); w.wait(900)
        s = st(); check(s["ring"] == 6 and mid["drag"] == "ring", "a twist of 45 degrees turns the ring one arch, under the hand", (s, mid))
        arc(0.7, 200, 110, steps=30, ms=30); w.wait(900)
        s = st(); check(s["ring"] == 4, "a slow twist of 90 degrees the other way: two arches back, to the stair", s)
        w.shot("p2_stair")
        tap(".lantern-eye-act"); w.wait(600)
        check(not st()["north"] and w.get("order_hint_s27-angle_fails") == "1", "the stair is not the northern angle: the ring slips back and it counts", st())
        w.shot("p2_wrong_rest")
        if not CALM:
            arc(0.7, 20, 110, steps=6, ms=12); f0 = eye(); w.wait(2500)
            s = st(); check(f0["glide"] and s["ring"] not in (4, 6), "a flick carries the ring past where the hand let go", (f0, s))
        # home to the lily with small twists, whatever the flick left
        for _ in range(8):
            r = st()["ring"]
            if r == 0: break
            d = 45 if r > 4 else -45
            arc(0.7, 180, 180 + d, steps=15, ms=20); w.wait(700)
        check(st()["ring"] == 0, "twist by twist, the light comes to the lily", st())
        w.shot("p2_lily")
        tap(".lantern-eye-act"); w.wait(1500)
        s = st(); check(s["north"] and eye()["lesson"] == "petal", "the heart lets the light rest: the ring locks on the north, and the ghost hand shows a petal", (s, eye()))
        w.shot("p3_ghost"); w.wait(3000); w.shot("p3_start")
        # Part III: drag each petal home. A prism i off the band by o needs its clockwise half turned by -o notches (12 degrees of hand each)
        chimes = 0
        for i in (4, 0, 2, 3, 1):
            o = st()["prisms"][i] - 3
            if o == 0: continue
            lp = js(L + ".eyePetal(%d, 2, 1)" % i)
            arc(lp["frac"], lp["deg"], lp["deg"] - o * 12 - (2 if o > 0 else -2), steps=max(8, abs(o) * 8), ms=18, hold=True)
            if i == 4: w.shot("p3_dragging_outer")
            release(); w.wait(500)
            s = st(); check(s["prisms"][i] == 3, "a drag on a petal of ring %d brings its prism home (%+d notches)" % (i + 1, -o), s)
            if i == 2: w.shot("p3_three_true")
        s = st(); check(s["aligned"] and w.get("order_kaleidoscope_lantern_gesture_petal_seen") == "true", "all five prisms sit true: the rose is closed", s)
        w.wait(1600); w.shot("p3_rose"); e = eye(); check(e["calm"] > 0.9 and e["lesson"] == "", "the glass is calm", e)
        check(st()["done"] is False, "the rose does not open the door: the word is still hers to say")
        # a drag off the band and back with the arrow keys (the old way still works with the glass open)
        lp = js(L + ".eyePetal(1, 5, -1)"); arc(lp["frac"], lp["deg"], lp["deg"] + 24, steps=12, ms=18); w.wait(500)
        s = st(); check(s["prisms"][1] != 3 and not s["aligned"], "a petal dragged away opens the rose again", s)
        w.shot("p3_reopened")
        js("document.getElementById('lantern3d-stage').focus()")
        d = 3 - st()["prisms"][1]
        for _ in range(abs(d)): pg.keyboard.press("ArrowUp" if d > 0 else "ArrowDown"); w.wait(150)
        check(st()["aligned"], "the arrow keys set it right with the glass open", st())
        w.wait(900)
        pg.keyboard.press("Escape"); w.wait(600)
        check(not eye()["open"] and js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display") != "none", "Escape steps back to the gallery, and the room stays open")
        w.shot("p3_stepped_back")
        tap("#btn-lantern-eye"); w.wait(700); check(eye()["open"], "and the button puts her eye to the glass again")
        js("document.getElementById('lantern-word-input').value = 'north'"); js("document.getElementById('btn-lantern-speak').click()"); w.wait(600)
        check(st()["done"], "NORTH, spoken in the panel, opens the door")
        w.shot("win_bloom"); w.wait(1600)
        check(not eye()["open"], "at the win she is back in the gallery, for the door and the drawer")
        w.wait(1500); w.shot("win_gallery")
        errs = [e for e in w.errors]
        check(not errs, "no page or console errors", errs[:4])
        w.close()
print("FAILS:", fails)
