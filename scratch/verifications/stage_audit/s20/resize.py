"""S20 resize and reduced-motion probe, 04-12-2026: Mac -> phone -> Mac in the middle of a mirror drag and between strokes, with
and without reduced motion; the mirror must stay on the pane, her lines must stay, and both gestures must still answer.
Args: [PORT 8960]."""
import os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "scratch", "verifications", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8960
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/s20resize"
H.serve(PORT, [])
M = "window.__masks"
SEED = {"order_masks_gate_awake": "true", "order_masks_carved": "1", "order_masks_gate_completed": "", "order_sheet_seal_41": "",
        "order_camera_obscura_completed": "", "order_whispering_gallery_completed": "", "order_masks_feather": "pen",
        "order_masks_gesture_seen": "true", "order_masks_howto": "seen", "order_masks_cine_intro": "seen", "order_masks_cine_outro": "seen",
        "order_field_wire_step": "34"}
res = []


def check(name, ok, info=""):
    res.append((name, ok)); print(("PASS " if ok else "FAIL ") + name + ("  " + str(info) if info else ""))


with sync_playwright() as p:
    for rm in (False, True):
        tag = "rm" if rm else "anim"
        w = H.stage_walk(p, OUT + "/" + tag, H.stage_state(extra=SEED), PORT, 1440, 900)
        pg = w.page
        if rm: pg.emulate_media(reduced_motion="reduce")
        w.open(); w.js("window.STAGE_OPENERS[40]()"); w.wait(2500)
        def at(x, y):
            b = pg.locator("#masks-canvas").bounding_box(); Wd, Hd = w.js(M + ".size")
            return (b["x"] + x * b["width"] / Wd, b["y"] + y * b["height"] / Hd)
        def stroke():
            pg.mouse.move(*at(190, 110)); pg.mouse.down(); pg.mouse.move(*at(225, 210), steps=8); pg.mouse.up(); w.wait(200)
        stroke(); n = w.js(M + ".strokes()")
        m = w.js(M + ".mirror()"); pg.mouse.move(*m["screen"]); pg.mouse.down(); pg.mouse.move(m["screen"][0] + 80, m["screen"][1] - 120, steps=8)
        pg.set_viewport_size({"width": 390, "height": 844}); w.wait(900); w.shot(tag + "_phone_mid_drag")
        pg.mouse.move(*at(150, 160), steps=8); w.wait(400)
        inside = w.js("""(() => { const b = document.querySelector('.masks-hm-lens').getBoundingClientRect(), c = document.getElementById('masks-canvas').getBoundingClientRect();
          const x = b.left + b.width / 2, y = b.top + b.height / 2; return [x >= c.left - 2 && x <= c.right + 2 && y >= c.top - 2 && y <= c.bottom + 2, Math.round(x - c.left), Math.round(y - c.top), Math.round(c.width)]; })()""")
        w.shot(tag + "_phone_on_dotted_line")
        pg.mouse.up(); w.wait(1500)
        check(tag + ": mirror on the pane after resize mid-drag", inside[0], inside)
        stroke(); check(tag + ": lines kept, pen draws on phone", w.js(M + ".strokes()") == n + 1, (n, w.js(M + ".strokes()")))
        pg.set_viewport_size({"width": 1440, "height": 900}); w.wait(900)
        home = w.js("""(() => { const b = document.querySelector('.masks-hm-lens').getBoundingClientRect(), c = document.getElementById('masks-canvas').getBoundingClientRect();
          return [Math.round(b.left + b.width / 2 - c.left), Math.round(b.top + b.height / 2 - c.top), Math.round(c.width), Math.round(c.height)]; })()""")
        w.shot(tag + "_mac_again")
        check(tag + ": mirror back at its corner on Mac", home[0] < home[2] * 0.3 and home[1] > home[3] * 0.7, home)
        m = w.js(M + ".mirror()"); pg.mouse.move(*m["screen"]); pg.mouse.down(); w.wait(300)
        held = w.js("document.querySelector('.masks-hm').classList.contains('is-held')"); pg.mouse.up(); w.wait(300)
        check(tag + ": mirror lifts again", held)
        errs = [e for e in w.errors if "JS" in e or "console" in e]
        check(tag + ": 0 JS errors", not errs, errs[:3])
        w.close()
print("RESULT", sum(1 for _, ok in res if ok), "/", len(res))
