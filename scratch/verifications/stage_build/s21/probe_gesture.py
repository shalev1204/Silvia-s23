"""S21 gesture probe: TURN THE LENS with real pointer events, on a Mac (mouse) and a phone (touch).
Args: [VIEWS mac,phone] [PORT 8902]. Env: S21_CALM=1 (reduced motion)."""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
VIEWS = (sys.argv[1] if len(sys.argv) > 1 else "mac,phone").split(",")
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8902
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s21"
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
fails = []
def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:400]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]; touch = tag == "phone"
        st = H.stage_state(extra={"order_camera_howto": "seen", "order_camera_cine_intro": "seen"})
        for k in ("order_camera_obscura_completed", "order_camera_obscura_fails", "order_camera_obscura_found"): st.pop(k, None)
        w = H.stage_walk(p, os.path.join(OUT, tag + ("_calm" if os.environ.get("S21_CALM") else "")), st, PORT, vw, vh)
        if os.environ.get("S21_CALM"): w.page.emulate_media(reduced_motion="reduce")
        w.open(); js = w.js
        cdp = w.ctx.new_cdp_session(w.page) if touch else None
        js("window.STAGE_OPENERS[41]()"); w.wait(2600)
        w.shot("0_curtain")
        w.wait(1600)
        L = js("window.__camera.lens()")
        print(tag, "lens:", L, "angle", js("window.__camera.angle()"), "picture", js("window.__camera.world().rect"))
        check(L["shown"] and L["rect"][2] >= 88 and L["teaching"] and not L["seen"], "the lens stands under the picture, with its lesson", L)
        w.wait(900); w.shot("1_ghost_mid")
        w.wait(3200); w.shot("2_ghost_after")
        cx, cy = L["rect"][0] + L["rect"][2] / 2, L["rect"][1] + L["rect"][3] / 2
        R = L["rect"][2] * 0.36
        pt = lambda deg, r=R: (cx + r * math.sin(math.radians(deg)), cy - r * math.cos(math.radians(deg)))
        def down(x, y):
            if touch: cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y, "id": 1}]})
            else: w.page.mouse.move(x, y); w.page.mouse.down()
        def move(x, y):
            if touch: cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y, "id": 1}]})
            else: w.page.mouse.move(x, y)
        def up():
            if touch: cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            else: w.page.mouse.up()
        def arc(a0, a1, step=3, pause=12, hold=0):
            n = max(1, int(abs(a1 - a0) / step))
            down(*pt(a0)); w.wait(40)
            for i in range(1, n + 1):
                move(*pt(a0 + (a1 - a0) * i / n)); w.wait(pause)
            if hold: w.wait(hold)
        # 1. a slow quarter turn, held: the picture follows the hand 1:1
        arc(180, 270, hold=200)
        a = js("window.__camera.angle()")
        check(abs(a - 270) < 1.5 and js("window.__camera.lens()")["held"], "a quarter circle of the hand is a quarter turn of the picture (1:1)", a)
        w.shot("3_quarter_held")
        up(); w.wait(500)
        a2 = js("window.__camera.angle()"); L2 = js("window.__camera.lens()")
        check(abs(a2 - a) < 1 and L2["seen"] and not L2["teaching"] and js("localStorage.getItem('order_camera_gesture_seen')") == "true",
              "let go at rest: it stays, and the lesson is over", (a2, L2))
        # 2. on to the mark, let go while moving: the notch draws it in and seats it at 0
        s0 = js("window.__camera.lens()")["slides"]
        arc(270, 345, step=4, pause=10); up()
        w.wait(160); mid = js("window.__camera.angle()"); w.shot("4_coasting")
        w.wait(1600)
        a3 = js("window.__camera.angle()"); L3 = js("window.__camera.lens()")
        check(a3 == 0 and js("window.__camera.sharp()") and L3["seat"] == 0 and not L3["coasting"] and L3["slides"] == s0 + 1,
              "let go while turning, near the mark: it coasts into the notch, upright and sharp, with one slide of brass", (mid, a3, L3, s0))
        w.wait(1200); w.shot("5_sharp")
        # 3. the notch holds softly: 4 degrees of hand move the picture less than 2
        arc(0, 4, step=1, hold=150)
        a4 = js("window.__camera.angle()")
        check(0 < a4 < 2.2 and js("window.__camera.sharp()"), "inside the notch the ring clings (4 degrees of hand, under 2.2 of picture)", a4)
        up(); w.wait(900)
        check(js("window.__camera.angle()") == 0, "and settles back on the mark")
        # 4. a flick back from upright: it leaves the notch, coasts, and the upside-down notch catches it
        s1 = js("window.__camera.lens()")["slides"]
        arc(0, -140, step=6, pause=8); up(); w.wait(2200)
        a5 = js("window.__camera.angle()"); L5 = js("window.__camera.lens()")
        print(tag, "after the flick back:", a5, L5)
        if not os.environ.get("S21_CALM"):
            # (how far a flick carries depends on the speed the events arrive at: it either reaches the notch, or dies outside its reach)
            check((a5 == 180 and L5["seat"] == 180 and L5["slides"] == s1 + 1) or (abs(a5 - 180) >= 14 and L5["seat"] is None and not L5["coasting"]),
                  "a flick towards upside down seats at 180 with a softer slide, or dies short of the notch's reach", (a5, L5, s1))
        w.shot("6_back_at_180")
        # 5. the old ways still work, and a pick still needs a sharp picture
        js("window.__camera.pick('house_d')"); w.wait(200)
        check(js("localStorage.getItem('order_camera_obscura_completed')") is None, "blurred: pointing does nothing")
        w.shot("7_blurred_notice")
        w.page.focus("#camera-ring"); w.page.keyboard.press("PageUp"); w.page.keyboard.press("ArrowRight")
        base = 180 if a5 == 180 else a5
        check(abs(js("window.__camera.angle()") - (base + 50) % 360) < 0.01, "the keys still turn it (Page Up, right arrow: +50)", js("window.__camera.angle()"))
        w.page.keyboard.press("Home")
        check(js("window.__camera.angle()") == 0 and js("window.__camera.sharp()"), "Home: upright")
        print(tag, "errors:", w.errors[:6]); check(not w.errors, "no page or console errors", w.errors[:3])
        w.close()
print("FAILS:", fails)
