"""S20 relic and revisit probe, 04-12-2026: the Gilded Feather asked while she draws (it must wait), declined then handed from the
satchel, a reload mid-room, the win, and a revisit after it. Args: [PORT 8960] [mac|phone]."""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "scratch", "verifications", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8960
MODE = sys.argv[2] if len(sys.argv) > 2 else "mac"
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/s20relic/" + MODE
H.serve(PORT, [])
M = "window.__masks"
SEED = {"order_masks_gate_awake": "true", "order_masks_carved": "0", "order_masks_gate_completed": "", "order_sheet_seal_41": "",
        "order_camera_obscura_completed": "", "order_whispering_gallery_completed": "", "order_masks_feather": "",
        "order_masks_gesture_seen": "true", "order_masks_howto": "seen", "order_masks_cine_intro": "seen", "order_masks_cine_outro": "seen",
        "order_field_wire_step": "34"}
res = []


def check(name, ok, info=""):
    res.append((name, ok)); print(("PASS " if ok else "FAIL ") + name + ("  " + str(info) if info else ""))


with sync_playwright() as p:
    vw, vh = (1440, 900) if MODE == "mac" else (390, 844)
    w = H.stage_walk(p, OUT, H.stage_state(extra=SEED), PORT, vw, vh)
    pg = w.page
    w.open()
    tray = lambda: w.js("!!document.querySelector('#relic-tray.is-on') && !document.getElementById('relic-tray').hidden")
    w.js("window.STAGE_OPENERS[40]()"); w.wait(400)
    box = pg.locator("#masks-canvas").bounding_box(); Wd, Hd = w.js(M + ".size")
    at = lambda x, y: (box["x"] + x * box["width"] / Wd, box["y"] + y * box["height"] / Hd)
    # 1. she starts drawing at once and keeps the finger down for 4 s: the ask must wait for her hand
    pg.mouse.move(*at(180, 100)); pg.mouse.down()
    opened_mid = False
    for i in range(16):
        pg.mouse.move(*at(180 + i * 2, 100 + i * 6), steps=2); w.wait(250)
        opened_mid = opened_mid or tray()
    pg.mouse.up()
    check("the ask waits while she draws", not opened_mid)
    for _ in range(20):
        if tray(): break
        w.wait(300)
    check("the ask comes after", tray()); w.shot("ask")
    # 2. declined ("His finger will do"), then handed from the satchel
    w.js("document.querySelector('#relic-tray .rt-cancel').click()"); w.wait(800)
    f = w.js(M + ".feather()"); check("declined", f["state"] == "declined" and not f["on"], f)
    n = w.js(M + ".strokes()")
    r = w.js("window.RelicUse.offer('gilded_feather')"); w.wait(800)
    f = w.js(M + ".feather()"); check("given from the satchel later", r["used"] and f["state"] == "pen" and f["nib"], (r, f)); w.shot("pen_from_satchel")
    check("her lines stay", w.js(M + ".strokes()") == n)
    # 3. reload mid-room, reopen: the pen stays gold, drawing works
    pg.reload(wait_until="load"); w.wait(3000); w.recap()
    w.js("window.STAGE_OPENERS[40]()"); w.wait(1500); box = pg.locator("#masks-canvas").bounding_box()
    n = w.js(M + ".strokes()"); pg.mouse.move(*at(190, 120)); pg.mouse.down(); pg.mouse.move(*at(220, 200), steps=8); pg.mouse.up(); w.wait(200)
    f = w.js(M + ".feather()"); check("after reload: gold pen and drawing", f["nib"] and w.js(M + ".strokes()") == n + 1, (f, n))
    check("no second ask after reload", not tray())
    # 4. the three faces closed with the true half; the feather is spent
    for i in range(3):
        w.js(M + ".drawTrue()"); w.js("document.getElementById('btn-masks-hold') && document.getElementById('btn-masks-hold').click()"); w.wait(4200)
    w.wait(3000)
    f = w.js(M + ".feather()"); done = w.get("order_masks_gate_completed")
    check("won, feather spent", done == "true" and f["state"] == "spent", (done, f, w.js(M + ".carved()")))
    w.shot("won")
    w.js("window.closeMasksModal()"); w.wait(800)
    # 5. revisit after the win: no ask, the pen does not draw, the mirror does not lift, Escape closes
    w.js("window.STAGE_OPENERS[40]()"); w.wait(2500)
    if w.js(M + ".rewardOpen()"): pg.keyboard.press("Escape"); w.wait(500)
    w.shot("revisit")
    n = w.js(M + ".strokes()"); pg.mouse.move(*at(190, 120)); pg.mouse.down(); pg.mouse.move(*at(220, 200), steps=8); pg.mouse.up(); w.wait(200)
    check("revisit: no ask, nothing drawn", not tray() and w.js(M + ".strokes()") == n, (tray(), n))
    pg.keyboard.press("Escape"); w.wait(600)
    check("revisit: Escape closes", w.js("document.getElementById('modal-masks-gate').style.display") == "none")
    check("revisit: satchel offer is refused kindly", not w.js("window.RelicUse.offer('gilded_feather').used"))
    errs = [e for e in w.errors if "JS" in e or "console" in e]
    check("0 JS errors", not errs, errs[:3])
    w.close()
print("RESULT", sum(1 for _, ok in res if ok), "/", len(res))
