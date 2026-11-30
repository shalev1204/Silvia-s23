"""S21 gesture · frame rate while the lens is turned by the mouse (Mac size), normal and lowPower. Args: [PORT 8908]"""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8908
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s21/fps"
H.serve(PORT, [])
COUNT = "(() => { window.__n = 0; window.__t0 = performance.now(); const f = () => { window.__n++; window.__raf = requestAnimationFrame(f); }; f(); })()"
READ = "(() => { cancelAnimationFrame(window.__raf); return Math.round(window.__n / ((performance.now() - window.__t0) / 1000)); })()"
with sync_playwright() as p:
    for low in (False, True):
        st = H.stage_state(extra={"order_camera_howto": "seen", "order_camera_cine_intro": "seen", "order_camera_gesture_seen": "true"})
        for k in ("order_camera_obscura_completed", "order_camera_obscura_fails", "order_camera_obscura_found"): st.pop(k, None)
        w = H.stage_walk(p, OUT, st, PORT, 1440, 900)
        if low: w.page.add_init_script("Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 })")
        w.open(); js = w.js
        js("window.STAGE_OPENERS[41]()"); w.wait(4500)
        L = js("window.__camera.lens()"); cx, cy, R = L["rect"][0] + L["rect"][2] / 2, L["rect"][1] + L["rect"][3] / 2, L["rect"][2] * 0.36
        js(COUNT); w.wait(2000); idle = js(READ)
        w.page.mouse.move(cx, cy + R); w.page.mouse.down(); js(COUNT)
        for d in range(180, 180 + 720, 3):
            w.page.mouse.move(cx + R * math.sin(math.radians(d)), cy - R * math.cos(math.radians(d))); w.wait(8)
        turning = js(READ); w.page.mouse.up(); w.wait(300)
        print("lowPower" if low else "normal  ", "fps idle:", idle, "fps while turning two full circles:", turning, "lite beam:", js("document.querySelector('.camera3d-beam').classList.contains('is-lite')"),
              "lesson shown:", js("window.__camera.lens()")["teaching"], "errors:", w.errors[:3])
        if not low: w.shot("turning_end")
        w.close()
