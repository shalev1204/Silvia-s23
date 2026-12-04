"""S20 robustness probe, 04-12-2026: gestures cut short (Escape / close mid-stroke, mid-orbit, mid-mirror; the keyboard pen closed
mid-line; two fingers on the 3D stage; a lost mouse release) and the room must still answer afterwards.
Args: [PORT 8960] [mac|phone]. Prints one line per scenario: PASS/FAIL and the numbers behind it."""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "scripts", "audit")); sys.path.insert(0, os.path.join(ROOT, "scratch", "verifications", "stage_build"))
import web_smoke as S  # noqa: E402
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8960
MODE = sys.argv[2] if len(sys.argv) > 2 else "mac"
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/s20robust/" + MODE
H.serve(PORT, [])
M = "window.__masks"
SEED = {"order_masks_gate_awake": "true", "order_masks_carved": "0", "order_masks_gate_completed": "", "order_sheet_seal_41": "",
        "order_camera_obscura_completed": "", "order_whispering_gallery_completed": "", "order_masks_feather": "declined",
        "order_masks_gesture_seen": "true", "order_masks_howto": "seen", "order_masks_cine_intro": "seen", "order_masks_cine_outro": "seen",
        "order_field_wire_step": "34"}
res = []


def check(name, ok, info=""):
    res.append((name, ok)); print(("PASS " if ok else "FAIL ") + name + ("  " + str(info) if info else ""))


with sync_playwright() as p:
    vw, vh = (1440, 900) if MODE == "mac" else (390, 844)
    w = H.stage_walk(p, OUT, H.stage_state(extra=SEED), PORT, vw, vh)
    if MODE == "phone":   # a touch phone: a new context with touch
        w.ctx.close(); w.ctx = w.b.new_context(viewport={"width": vw, "height": vh}, has_touch=True, is_mobile=True, device_scale_factor=2, service_workers="block")
        import walk_common
        w.page = w.ctx.new_page(); pg = w.page
        pg.on("pageerror", lambda e: w.errors.append("JS error: " + str(e)[:300]))
        pg.add_init_script("window.__wireFast = true"); pg.add_init_script(walk_common.SEED % json.dumps(H.stage_state(extra=SEED)))
    pg = w.page
    w.open()
    opn = lambda: (w.js("window.STAGE_OPENERS[40]()"), w.wait(2500))
    def close():
        w.js("window.closeMasksModal()"); w.wait(600)
    opn()
    w.js("document.querySelectorAll('#relic-tray.is-on .rt-cancel, #relic-tray.is-on button').length"); w.shot("open")
    box = pg.locator("#masks-canvas").bounding_box(); Wd, Hd = w.js(M + ".size")
    at = lambda x, y: (box["x"] + x * box["width"] / Wd, box["y"] + y * box["height"] / Hd)

    def stroke(x0=180, y0=100, x1=220, y1=200, release=True):
        pg.mouse.move(*at(x0, y0)); pg.mouse.down()
        pg.mouse.move(*at(x1, y1), steps=8)
        if release: pg.mouse.up()

    # 1. a stroke with the mouse, then Escape mid-stroke (button still down): the room closes; on reopen she must still draw
    n0 = w.js(M + ".strokes()"); stroke(); w.wait(200)
    check("control: a plain stroke counts", w.js(M + ".strokes()") == n0 + 1, (n0, w.js(M + ".strokes()"), w.js("document.elementFromPoint(%f,%f).className" % at(200, 150))))
    stroke(release=False); pg.keyboard.press("Escape"); w.wait(500); pg.mouse.up(); w.wait(300)
    opn(); box = pg.locator("#masks-canvas").bounding_box()
    n1 = w.js(M + ".strokes()"); stroke(); w.wait(200); n2 = w.js(M + ".strokes()")
    check("draw after Escape mid-stroke", n2 == n1 + 1, (n0, n1, n2))
    # and the hand mirror lifts after it
    m = w.js(M + ".mirror()"); pg.mouse.move(*m["screen"]); pg.mouse.down(); w.wait(250)
    held = w.js("document.querySelector('.masks-hm').classList.contains('is-held')"); pg.mouse.up(); w.wait(900)
    check("mirror lifts after Escape mid-stroke", held)

    # 2. the keyboard pen: Space puts it down, arrows draw, Escape closes the room mid-line; on reopen the mouse must draw
    w.js("document.getElementById('masks-canvas').focus()"); pg.keyboard.press("Space")
    for _ in range(6): pg.keyboard.press("ArrowDown")
    pg.keyboard.press("Escape"); w.wait(500)
    opn(); box = pg.locator("#masks-canvas").bounding_box()
    n1 = w.js(M + ".strokes()"); stroke(); w.wait(200); n2 = w.js(M + ".strokes()")
    check("draw after Escape mid keyboard line", n2 == n1 + 1, (n1, n2))

    # 3. orbit on the 3D stage, Escape mid-orbit, release outside; on reopen a bare hover must not turn the camera
    sb = pg.locator("#modal-masks-gate canvas.chasm3d-canvas, #modal-masks-gate .masks-stage3d canvas, #modal-masks-gate canvas[id*='3d']").first
    st = w.js("(() => { const c = document.querySelector('#modal-masks-gate canvas'); const all = [...document.querySelectorAll('#modal-masks-gate canvas')].map(c => c.id || c.className); return all; })()")
    sid = w.js("(() => { const g = " + M + ".gfx(); return g && g.renderer ? (g.renderer.domElement.id || '') : ''; })()")
    sbox = w.js("(() => { const g = " + M + ".gfx(); const r = g.renderer.domElement.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()")
    sx, sy = sbox[0] + sbox[2] * 0.5, sbox[1] + sbox[3] * 0.25
    yaw = lambda: w.js("(() => { const g = " + M + ".gfx(); return +g.cam.tYaw.toFixed(3); })()")
    pg.mouse.move(sx, sy); pg.mouse.down(); pg.mouse.move(sx + 40, sy, steps=4)
    pg.keyboard.press("Escape"); w.wait(500); pg.mouse.up(); w.wait(200)
    opn()
    y0 = yaw(); pg.mouse.move(sx + 200, sy + 30, steps=10); w.wait(200); y1 = yaw()
    check("hover after Escape mid-orbit leaves the camera", abs(y1 - y0) < 1e-3, (st, y0, y1))

    # 4. a mouse release lost (pointerup never reaches the stage): a hover must not keep turning it
    pg.mouse.move(sx, sy); pg.mouse.down(); pg.mouse.move(sx + 20, sy, steps=3)
    w.js("(() => { const c = " + M + ".gfx().renderer.domElement; c.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 1, bubbles: true })); })()")
    pg.mouse.up()   # the real up still arrives here; emulate the lost one by a new hover with no button
    w.js("(() => { const c = " + M + ".gfx().renderer.domElement; c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, pointerType: 'mouse', clientX: %f, clientY: %f, buttons: 1, bubbles: true })); })()" % (sx, sy))
    w.js("(() => { const c = " + M + ".gfx().renderer.domElement; c.dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 1, pointerType: 'mouse', bubbles: true })); })()")
    y0 = yaw(); pg.mouse.move(sx - 150, sy, steps=6); w.wait(150); y1 = yaw()
    check("hover after a lost capture leaves the camera", abs(y1 - y0) < 1e-3, (y0, y1))

    # 5. two fingers on the 3D stage (CDP touch): the camera must not jump between them
    if MODE == "phone":
        cdp = w.ctx.new_cdp_session(pg)
        T = lambda typ, pts: cdp.send("Input.dispatchTouchEvent", {"type": typ, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in pts]})
        y0 = yaw()
        T("touchStart", [(0, (sx - 60, sy))]); T("touchStart", [(0, (sx - 60, sy)), (1, (sx + 60, sy))])
        T("touchMove", [(0, (sx - 61, sy)), (1, (sx + 61, sy))]); T("touchMove", [(0, (sx - 62, sy)), (1, (sx + 62, sy))])
        w.wait(100); y1 = yaw(); T("touchEnd", [])
        check("two fingers do not swing the camera", abs(y1 - y0) < 0.05, (y0, y1))

    # 6. the mirror: Escape mid-drag puts it back; reopen; it lifts again and the pen draws again
    m = w.js(M + ".mirror()"); pg.mouse.move(*m["screen"]); pg.mouse.down(); pg.mouse.move(m["screen"][0] + 60, m["screen"][1] - 80, steps=6)
    pg.keyboard.press("Escape"); w.wait(200); pg.keyboard.press("Escape"); w.wait(500); pg.mouse.up()
    opn(); box = pg.locator("#masks-canvas").bounding_box()
    n1 = w.js(M + ".strokes()"); stroke(); w.wait(200); n2 = w.js(M + ".strokes()")
    check("draw after Escape mid-mirror + close", n2 == n1 + 1, (n1, n2))
    w.shot("end")
    errs = [e for e in w.errors if "JS" in e or "console" in e]
    check("0 JS errors", not errs, errs[:3])
    w.close()
print("RESULT", sum(1 for _, ok in res if ok), "/", len(res))
