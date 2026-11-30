"""S21 gesture · the other states: the ghost hand frame by frame, the How to play line, reduced motion, the film, the wheel zoom,
a room without WebGL, the room already won. Args: [PORT 8902]"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8902
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s21/states"
H.serve(PORT, [])
fails = []
def check(ok, what, extra=""):
    print(("  ok   " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:400]))
    if not ok: fails.append(what)
def fresh(**extra):
    st = H.stage_state(extra=extra)
    for k in ("order_camera_obscura_completed", "order_camera_obscura_fails", "order_camera_obscura_found"): st.pop(k, None)
    return st
SEEN = {"order_camera_howto": "seen", "order_camera_cine_intro": "seen"}
with sync_playwright() as p:
    # 1. the ghost hand, frame by frame (Mac), cropped round the lens
    w = H.stage_walk(p, os.path.join(OUT, "ghost"), fresh(**SEEN), PORT, 1440, 900)
    w.open(); js = w.js
    js("window.STAGE_OPENERS[41]()"); w.wait(3350)
    for i in range(8):
        L = js("window.__camera.lens()")
        if L["ghost"] or i:
            r = L["rect"]; w.page.screenshot(path=os.path.join(w.out, "ghost_%d.png" % i), clip={"x": r[0] - 60, "y": r[1] - 40, "width": r[2] + 260, "height": r[3] + 70})
        w.wait(520)
    L = js("window.__camera.lens()"); check(L["teaching"] and not L["seen"], "after the ghost has passed, the arrow stays", L)
    # a click without a turn does not end the lesson
    cx, cy = L["rect"][0] + L["rect"][2] / 2, L["rect"][1] + L["rect"][3] / 2
    w.page.mouse.click(cx + 30, cy); w.wait(200)
    check(js("window.__camera.angle()") == 180 and not js("window.__camera.lens()")["seen"], "a click on the lens turns nothing and teaches nothing")
    # the wheel zoom: the lens keeps under the picture
    w.page.mouse.move(700, 400); w.page.mouse.wheel(0, -600); w.wait(1800)
    L = js("window.__camera.lens()"); pr = js("window.__camera.world().rect")
    check(L["rect"][1] >= pr[1] + pr[3] and L["rect"][2] >= 88, "zoomed in: the lens stays under the picture", (L, pr))
    w.shot("zoomed"); w.page.mouse.wheel(0, 900); w.wait(1500)
    # the room won: no lens
    js("window.__camera.setAngle(0); window.__camera.pick(window.__camera.target)"); w.wait(600)
    check(not js("window.__camera.lens()")["shown"], "the room won: the lens is put away")
    print("ghost errors:", w.errors[:5]); check(not w.errors, "no errors (ghost)", w.errors[:3]); w.close()
    # 2. first visit: the film (no lens), then the How to play with its new line, then the ghost
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        w = H.stage_walk(p, os.path.join(OUT, "first_" + tag), fresh(), PORT, vw, vh); w.open(); js = w.js
        js("window.STAGE_OPENERS[41]()"); w.wait(4500)
        check(js("window.__camera.cine()") and not js("window.__camera.lens()")["shown"], tag + ": during the film there is no lens")
        w.shot("film"); js("window.__camera.skipCine()"); w.wait(800)
        js("document.getElementById('btn-camera-howto-next').click()"); w.wait(300); w.shot("howto_lens")
        txt = js("document.querySelector('#camera3d-howto .chasm3d-howto-page[data-page=\"1\"]').innerText")
        print(tag, "howto page 2:", json.dumps(txt))
        card = js("(() => { const c = document.querySelector('#camera3d-howto .chasm3d-howto-card').getBoundingClientRect(); return [Math.round(c.top), Math.round(c.bottom), innerHeight]; })()")
        check("brass lens" in txt and card[0] >= 0 and card[1] <= card[2], tag + ": the How to play has its line and fits the screen", card)
        check(not js("window.__camera.lens()")["teaching"], tag + ": no ghost under the How to play")
        js("document.getElementById('btn-camera-howto-skip').click()"); w.wait(1500)
        check(js("window.__camera.lens()")["ghost"], tag + ": the ghost starts when the How to play closes", js("window.__camera.lens()"))
        w.shot("after_howto")
        print(tag, "errors:", w.errors[:5]); check(not w.errors, "no errors (first " + tag + ")", w.errors[:3]); w.close()
    # 3. reduced motion: a static arrow, no tail
    w = H.stage_walk(p, os.path.join(OUT, "calm"), fresh(**SEEN), PORT, 1440, 900); w.page.emulate_media(reduced_motion="reduce"); w.open(); js = w.js
    js("window.STAGE_OPENERS[41]()"); w.wait(4500)
    L = js("window.__camera.lens()")
    anim = js("getComputedStyle(document.querySelector('.camera-lens-finger')).animationName + '|' + getComputedStyle(document.querySelector('.camera-lens-finger')).opacity + '|' + getComputedStyle(document.querySelector('.camera-lens-teach')).opacity")
    check(L["teaching"] and anim.startswith("none|0|1"), "reduced motion: the arrow stands still and no hand moves", anim)
    w.shot("calm_teach")
    cx, cy = L["rect"][0] + L["rect"][2] / 2, L["rect"][1] + L["rect"][3] / 2; R = L["rect"][2] * 0.36
    pt = lambda d: (cx + R * math.sin(math.radians(d)), cy - R * math.cos(math.radians(d)))
    w.page.mouse.move(*pt(180)); w.page.mouse.down()
    for d in range(184, 351, 4): w.page.mouse.move(*pt(d)); w.wait(8)
    w.page.mouse.up(); w.wait(60)
    L2 = js("window.__camera.lens()")
    check(js("window.__camera.angle()") == 0 and not L2["coasting"] and L2["seat"] == 0, "reduced motion: let go near the mark and it is seated at once, no tail", (js("window.__camera.angle()"), L2))
    w.page.mouse.move(*pt(0)); w.page.mouse.down()
    for d in range(4, 91, 4): w.page.mouse.move(*pt(d)); w.wait(8)
    w.page.mouse.up(); w.wait(400)
    check(abs(js("window.__camera.angle()") - 88) < 1.5 and not js("window.__camera.lens()")["coasting"], "reduced motion: let go while moving and it stops where it is", js("window.__camera.angle()"))
    print("calm errors:", w.errors[:5]); check(not w.errors, "no errors (calm)", w.errors[:3]); w.close()
    # 4. no WebGL: the lens still stands under the flat picture and turns it
    w = H.stage_walk(p, os.path.join(OUT, "flat"), fresh(**SEEN), PORT, 1440, 900)
    w.page.add_init_script("HTMLCanvasElement.prototype.getContext = ((g) => function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); })(HTMLCanvasElement.prototype.getContext)")
    w.open(); js = w.js
    js("window.STAGE_OPENERS[41]()"); w.wait(4200)
    L = js("window.__camera.lens()"); print("flat:", L, js("window.__camera.world()"))
    if not js("window.__camera.world()").get("gl"):
        check(L["shown"] and L["rect"][2] >= 88, "no WebGL: the lens stands on the flat stage", L)
        cx, cy = L["rect"][0] + L["rect"][2] / 2, L["rect"][1] + L["rect"][3] / 2; R = L["rect"][2] * 0.36
        w.page.mouse.move(*pt(180)); w.page.mouse.down()
        for d in range(184, 271, 4): w.page.mouse.move(cx + R * math.sin(math.radians(d)), cy - R * math.cos(math.radians(d))); w.wait(8)
        w.wait(150); w.shot("flat_turned"); a = js("window.__camera.angle()"); w.page.mouse.up()
        check(abs(a - 268) < 1.5, "no WebGL: the lens turns the picture", a)
    else:
        print("  (could not switch WebGL off in this browser: not checked)")
    print("flat errors:", [e for e in w.errors if "WebGL" not in e][:5]); w.close()
print("FAILS:", fails)
