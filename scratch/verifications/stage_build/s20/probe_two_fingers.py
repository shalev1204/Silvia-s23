"""Station 20 · two fingers on a phone: one holds the hand mirror, the other tries to draw. Usage: python3 probe_two_fingers.py [port]"""
import sys; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8901
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s20/more"
FRESH = {"order_masks_gate_completed": "", "order_masks_carved": "0", "order_masks_cine_intro": "seen", "order_masks_howto": "seen", "order_masks_gesture_seen": "true"}
H.serve(PORT, [])
M = lambda w: w.js("window.__masks.mirror()")
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state(extra=FRESH), PORT, 390, 844); pg = w.page
    cdp = pg.context.new_cdp_session(pg); cdp.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 2})
    touch = lambda kind, pts: cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in pts]})
    w.open(); w.js("window.STAGE_OPENERS[40]()"); w.wait(4500)
    w.js("""(() => { window.__ev = []; ['pointerdown','pointerup','pointercancel','lostpointercapture'].forEach(t => document.addEventListener(t, e => window.__ev.push(t + ':' + e.pointerId + ':' + (e.target.className && e.target.className.baseVal !== undefined ? e.target.className.baseVal : e.target.className || e.target.id)), true)); })()""")
    m = M(w); box = pg.locator("#masks-canvas").bounding_box(); k = box["width"] / 300
    a = tuple(m["screen"]); touch("touchStart", [(0, a)]); w.wait(200)
    a2 = (box["x"] + 200 * k, box["y"] + 300 * k)
    for i in range(1, 11):
        touch("touchMove", [(0, (a[0] + (a2[0] - a[0]) * i / 10, a[1] + (a2[1] - a[1]) * i / 10))]); w.wait(16)
    w.wait(300); print("one finger holds it:", M(w)["held"], M(w)["at"])
    b = (box["x"] + 220 * k, box["y"] + 80 * k)
    touch("touchStart", [(0, a2), (1, b)]); w.wait(50)
    for i in range(1, 9):
        touch("touchMove", [(0, a2), (1, (b[0], b[1] + i * 8))]); w.wait(16)
    w.wait(100)
    print("second finger drew:", w.js("window.__masks.strokes()"), "mirror still held:", M(w)["held"]); w.shot("two_fingers")
    touch("touchEnd", [(0, a2)]); w.wait(100)
    touch("touchEnd", []); w.wait(1000)
    print("events:", w.js("window.__ev"))
    touch("touchStart", [(0, b)])
    for i in range(1, 9):
        touch("touchMove", [(0, (b[0], b[1] + i * 8))]); w.wait(16)
    touch("touchEnd", []); w.wait(200)
    print("a finger alone draws:", w.js("window.__masks.strokes()"), "tip (seen before):", M(w)["tip"], "ghost:", M(w)["ghost"])
    print("errors", w.errors); w.close()
