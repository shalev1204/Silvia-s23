"""S25 · the gesture (carry the flame), looked at with real pointer events. Args: OUT [mac|phone|calm] [PORT 8906]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; VIEW = sys.argv[2] if len(sys.argv) > 2 else "mac"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8906
H.serve(PORT, [])
S = "window.__shadow"
fails = []
def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:400]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    vw, vh = (390, 844) if VIEW == "phone" else (1440, 900)
    extra = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen"}
    w = H.stage_walk(p, os.path.join(OUT, VIEW), H.stage_state("s23", "s24", extra=extra), PORT, vw, vh)
    if VIEW == "phone":
        w.ctx.close()
        w.ctx = w.b.new_context(viewport={"width": vw, "height": vh}, service_workers="block", has_touch=True, is_mobile=True, device_scale_factor=2)
        w.ctx.set_default_timeout(60000); w.page = w.ctx.new_page()
        import json, walk_common
        w.page.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
        w.page.on("console", lambda m: w.errors.append("console: " + m.text[:300]) if m.type == "error" else None)
        w.page.add_init_script(walk_common.SEED % json.dumps(H.stage_state("s23", "s24", extra=extra)))
    if VIEW == "calm": w.page.emulate_media(reduced_motion="reduce")
    pg = w.page; js = w.js
    import glob
    for f in glob.glob(os.path.join(w.out, "*.png")): os.remove(f)
    w.open(); js("window.STAGE_OPENERS[45]()")
    tp = lambda: js(S + ".taper()")
    st = lambda: js(S + ".state()")
    box = lambda: js("(() => { const r = document.getElementById('shadow3d-canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    shot = lambda name: w.shot(name)
    # the ghost shows the motion once
    seen_ghost = False
    for i in range(40):
        w.wait(250)
        if tp()["ghost"]:
            seen_ghost = True; break
    check(seen_ghost, "the ghost taper appears by itself", tp())
    w.wait(900 if VIEW != "calm" else 300); shot("ghost_glide"); w.wait(1300); shot("ghost_hold")
    bx = box(); print("canvas", bx)
    if VIEW != "phone":
        # the flame is the pointer
        pg.mouse.move(bx[0] + bx[2] * 0.5, bx[1] + bx[3] * 0.62, steps=8); w.wait(500)
        t = tp(); check(t["flame"] and t["on"] > 0.8 and t["light"] > 0.5, "the pointer is a flame with its own light", t)
        check(js("getComputedStyle(document.getElementById('shadow3d-canvas')).cursor") == "none", "the arrow gives way to the flame")
        shot("flame_over_boards_fallen")
        for f in ("moon", "tower", "mask"): js(S + ".raise('%s')" % f)
        w.wait(7000)   # the toast that says a figure stood up lies over the boards for a few seconds
        walls = 0
        for k, (fx, fy) in enumerate([(0.30, 0.30), (0.5, 0.2), (0.75, 0.33), (0.5, 0.5), (0.3, 0.6), (0.42, 0.8), (0.6, 0.86), (0.25, 0.9), (0.8, 0.93)]):
            pg.mouse.move(bx[0] + bx[2] * fx, bx[1] + bx[3] * fy, steps=10); w.wait(450)
            t = tp(); print("   taper", (fx, fy), t["at"], "floor", t["floor"], "wall", t["wall"], "flame", t["flame"])
            walls = max(walls, t["wall"])
            shot("flame_%d" % k)
        check(tp()["floor"] >= 3 and walls >= 3, "standing figures throw shadows on the boards and on the back wall in the taper's light", tp())
        # fast sweep: the flame leans
        pg.mouse.move(bx[0] + bx[2] * 0.2, bx[1] + bx[3] * 0.4); w.wait(200)
        pg.mouse.move(bx[0] + bx[2] * 0.8, bx[1] + bx[3] * 0.4, steps=5); lean = tp()["lean"]; shot("lean")
        print("   lean", lean)
        if VIEW == "calm": check(abs(lean) < 0.5, "with reduced motion the flame does not lean", lean)
        w.wait(600)
        # hold the flame to a wick
        for i in range(3): js(S + ".light(%d,false)" % i)   # (the sweeps above may have rested on a wick)
        lit0 = tp()["lit"]
        x, y = js(S + ".wickOf(0)"); print("   wick 0 at", x, y)
        pg.mouse.move(x - 60, y + 50, steps=4); w.wait(200)
        pg.mouse.move(x + 3, y + 4, steps=8); w.wait(200); shot("dwell_mid")
        t = tp(); check(t["near"] == 0 and 0 < t["dwell"] < 0.62 and t["ring"] and not st()["stage"]["lamps"][0]["lit"], "held to the wick, the ring fills and the lamp is still cold", t)
        w.wait(600); shot("dwell_lit")
        t = tp(); check(st()["stage"]["lamps"][0]["lit"] and t["lit"] == lit0 + 1 and t["seen"], "after a moment the lamp takes, and the gesture is remembered", t)
        w.wait(1200)
        check(st()["stage"]["lamps"][0]["lit"], "the flame resting there does not toggle it again")
        # passing a wick quickly lights nothing
        x1, y1 = js(S + ".wickOf(1)")
        pg.mouse.move(x1 - 200, y1, steps=3); pg.mouse.move(x1 + 200, y1, steps=14); w.wait(300)
        check(not st()["stage"]["lamps"][1]["lit"], "passing a wick quickly lights nothing")
        # pinch
        pg.mouse.move(x, y + 3, steps=6); w.wait(200); pg.mouse.down(); w.wait(70); pg.mouse.up(); w.wait(400); shot("pinched")
        t = tp(); check(not st()["stage"]["lamps"][0]["lit"] and t["snuffed"] >= 1, "a quick press on the burning lamp pinches it out", t)
        w.wait(1500)
        check(not st()["stage"]["lamps"][0]["lit"], "and the flame still resting there does not relight it until it has gone away and come back")
        pg.mouse.move(x + 150, y + 90, steps=5); w.wait(250); pg.mouse.move(x + 2, y + 3, steps=6); w.wait(900)
        check(st()["stage"]["lamps"][0]["lit"], "gone and come back, it lights again")
        # the old ways: drag a lamp along the rail; second click toggles
        h0 = st()["stage"]["lamps"][0]["h"]
        lx, ly = js(S + ".screenOf(...%s.posOf('lamp0'))" % S)
        pg.mouse.move(lx, ly, steps=4); pg.mouse.down(); pg.mouse.move(lx - 220, ly, steps=14); w.wait(150); pg.mouse.up(); w.wait(500)
        check(st()["stage"]["lamps"][0]["h"] < h0, "a lamp is still dragged along the rail", (h0, st()["stage"]["lamps"][0]))
        shot("after_drag")
        # set the stage by the old way, then the linen
        for c in ["moveTo('lamp0', 1)", "moveTo('lamp1', 3)", "moveTo('lamp2', 5)", "light(0,true)", "light(1,true)", "light(2,true)", "moveTo('moon', 3)", "moveTo('tower', 7)"]:
            js(S + "." + c)
        w.wait(4200)
        check(st()["set"], "the stage sets", st())
        bx = box()
        pg.mouse.move(bx[0] + bx[2] * 0.4, bx[1] + bx[3] * 0.45, steps=6); w.wait(500); shot("linen_three_lamps_taper")
        check(tp()["hall"], "from the house, the taper burns behind the linen she points at", tp())
        for i in range(3): js(S + ".light(%d,false)" % i)
        w.wait(1200)
        for k, (fx, fy) in enumerate([(0.3, 0.4), (0.45, 0.35), (0.6, 0.4), (0.5, 0.6)]):
            pg.mouse.move(bx[0] + bx[2] * fx, bx[1] + bx[3] * fy, steps=10); w.wait(400); shot("linen_dark_taper_%d" % k)
        letters = js("document.querySelectorAll('#shadow-strip .shadow-slot.is-on').length")
        check(letters == 0 and st()["scenes"] == 0 and js(S + ".world()")["c"] == 0, "the taper's shadows write nothing")
        # light a lamp through the linen
        x, y = js(S + ".wickOf(1)"); pg.mouse.move(x - 80, y + 40, steps=4); w.wait(300); shot("linen_glint")
        pg.mouse.move(x + 2, y + 2, steps=6); w.wait(350); shot("linen_dwell"); w.wait(600)
        check(st()["stage"]["lamps"][1]["lit"], "a lamp is lit through the linen", tp())
        shot("linen_lit")
        pg.mouse.move(x + 200, y + 200, steps=4); w.wait(300); pg.mouse.move(x, y, steps=5); w.wait(150); pg.mouse.down(); w.wait(60); pg.mouse.up(); w.wait(400)
        check(not st()["stage"]["lamps"][1]["lit"], "and pinched out through the linen", tp())
        # behind the linen
        js(S + ".view('back')"); w.wait(2600)
        bx = box(); pg.mouse.move(bx[0] + bx[2] * 0.42, bx[1] + bx[3] * 0.3, steps=6); w.wait(500); shot("behind_taper")
        pg.mouse.move(bx[0] + bx[2] * 0.5, bx[1] + bx[3] * 0.62, steps=6); w.wait(500); shot("behind_taper_low")
        pg.mouse.move(5, 5); w.wait(1200)
        check(not tp()["flame"] and tp()["light"] < 0.05, "outside the scene the flame is gone", tp())
    else:
        cdp = w.ctx.new_cdp_session(pg)
        def touch(kind, x, y):
            cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if kind == "touchEnd" else [{"x": x, "y": y, "id": 1}]})
        check(not tp()["flame"], "on glass there is no flame until she presses", tp())
        for f in ("moon", "tower", "mask"): js(S + ".raise('%s')" % f)
        w.wait(1500)
        # press on the empty stage, carry the flame to a wick, hold
        x, y = js(S + ".wickOf(0)"); print("   wick 0 at", x, y)
        sx, sy = x - 70, y + 90
        touch("touchStart", sx, sy); w.wait(300)
        t = tp(); check(t["flame"] and t["touch"] and t["light"] > 0.4, "the flame appears under her finger while she presses", t)
        shot("touch_flame")
        for k in range(1, 9):
            touch("touchMove", sx + (x - sx) * k / 8, sy + (y + 4 - sy) * k / 8); w.wait(40)
        w.wait(320); shot("touch_dwell"); w.wait(600)
        check(st()["stage"]["lamps"][0]["lit"] and tp()["seen"], "carried to the wick and held, the lamp takes", tp())
        shot("touch_lit")
        touch("touchEnd", 0, 0); w.wait(400)
        check(not tp()["flame"], "she lifts her finger and the flame is gone", tp())
        # a tap on the burning lamp pinches it out
        touch("touchStart", x, y + 2); w.wait(70); touch("touchEnd", 0, 0); w.wait(400)
        check(not st()["stage"]["lamps"][0]["lit"] and tp()["snuffed"] == 1, "a tap on the burning lamp pinches it out", tp())
        # press on a cold lamp and hold: it takes; press and slide: it moves along the rail
        x2, y2 = js(S + ".wickOf(2)")
        touch("touchStart", x2, y2 + 3); w.wait(950)
        check(st()["stage"]["lamps"][2]["lit"], "a finger held on a cold lamp lights it", tp())
        touch("touchEnd", 0, 0); w.wait(300)
        check(st()["stage"]["lamps"][2]["lit"], "and lifting the finger does not put it out again", tp())
        h1 = st()["stage"]["lamps"][0]["h"]
        x1, y1 = js(S + ".screenOf(...%s.posOf('lamp0'))" % S)
        touch("touchStart", x1, y1); w.wait(60)
        for k in range(1, 9):
            touch("touchMove", x1 - 9 * k, y1); w.wait(30)
        touch("touchEnd", 0, 0); w.wait(400)
        check(st()["stage"]["lamps"][0]["h"] < h1 and not st()["stage"]["lamps"][0]["lit"], "a lamp is still dragged along the rail, and dragging does not light it", st()["stage"]["lamps"])
        shot("touch_after")
        for c in ["moveTo('lamp0', 1)", "moveTo('lamp1', 3)", "moveTo('lamp2', 5)", "light(0,true)", "light(1,true)", "light(2,true)", "moveTo('moon', 3)", "moveTo('tower', 7)"]:
            js(S + "." + c)
        w.wait(4200)
        for i in range(3): js(S + ".light(%d,false)" % i)
        w.wait(1000)
        bx = box()
        touch("touchStart", bx[0] + bx[2] * 0.35, bx[1] + bx[3] * 0.5); w.wait(200)
        for k in range(1, 9):
            touch("touchMove", bx[0] + bx[2] * (0.35 + 0.03 * k), bx[1] + bx[3] * 0.5); w.wait(40)
        w.wait(300); shot("touch_linen")
        check(tp()["hall"] and tp()["flame"], "on the linen the flame follows her finger", tp())
        x, y = js(S + ".wickOf(1)")
        for k in range(1, 7):
            touch("touchMove", x, y + 60 - 10 * k); w.wait(40)
        w.wait(900); shot("touch_linen_lit")
        check(st()["stage"]["lamps"][1]["lit"], "a lamp is lit through the linen with a finger", tp())
        touch("touchEnd", 0, 0); w.wait(300)
    # the old way still works: the panel button
    js(S + ".view('front')")
    w.wait(600); shot("end")
    errs = [e for e in w.errors]
    check(not errs, "no page or console errors", errs[:6])
    w.close()
print("FAILS:", fails)
