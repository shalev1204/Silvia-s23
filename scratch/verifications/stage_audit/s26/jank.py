"""S26 + S28 (04-12-2026): a quick tap while the page is busy (a slow machine: one long frame between the finger going down and
coming up). The finger is down 60 ms, but the page handles the lift only after a 400 ms busy spell. S26: the tap must still be a
step (not a look); a pad button tapped the same way must step. S28: a tap on a piece must leave it lifted in her hand (not drop it).
Args: OUT [PORT 9019] [VIEWS phone,mac]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import robust_common as R  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 9019
VIEWS = (sys.argv[3] if len(sys.argv) > 3 else "phone,mac").split(",")
R.H.serve(PORT, [])
BUSY = "setTimeout(() => { const t = performance.now(); while (performance.now() - t < 400); }, 20)"
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
seen26 = {"order_sheet_seal_46": "true", "order_mirrors_howto": "seen", "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen", "order_hall_of_mirrors_gesture_seen": "seen"}
with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = (1440, 900) if tag == "mac" else (390, 844); touch = tag == "phone"
        print("==", tag)
        def tap_busy(w, x, y):
            """returns how long the finger was really down, by the events' own clock (on a loaded machine the probe itself can be slow)"""
            w.page.evaluate("""() => { if (window.__holdOn) return; window.__holdOn = 1; document.addEventListener('pointerdown', (e) => { window.__d = e.timeStamp; }, true); document.addEventListener('pointerup', (e) => { window.__hold = e.timeStamp - window.__d; }, true); }""")
            if touch:
                R.touch_ev(w, "touchStart", [(x, y)]); w.page.evaluate(BUSY); w.wait(60); R.touch_ev(w, "touchEnd", [])
            else:
                w.page.mouse.move(x, y); w.page.mouse.down(); w.page.evaluate(BUSY); w.wait(60); w.page.mouse.up()
            w.wait(1200)
            return w.page.evaluate("window.__hold")
        # S26
        M = "window.__mirrors"
        w = R.walk(p, os.path.join(OUT, "s26_" + tag), R.H.stage_state("s23", "s24", "s25", extra=seen26), PORT, vw, vh, touch=touch)
        w.open(); js = w.js
        js("window.STAGE_OPENERS[46]()"); w.wait(4500)
        for k in range(3):
            ps = js(M + ".pos()"); b = js(M + ".bayWorld(%d, %d)" % (ps[0] + 1, ps[1])); x, y = js(M + ".screenOf(%f, 0, %f)" % (b[0], b[1]))
            n0 = js(M + ".paces()"); hold = tap_busy(w, x, y)
            print("   real hold %.0f ms" % hold)
            if hold >= 240: print("   (inconclusive: the probe held longer than a tap)"); continue
            check(js(M + ".paces()") == n0 + 1, "S26 tap %d on the next bay east, with a busy page: one pace" % k, (n0, js(M + ".paces()"), js(M + ".look()")))
            check(js(M + ".look()")["lift"] < 0.05, "S26 and the candle is down after it", js(M + ".look()"))
        bb = w.page.locator("#mirrors3d-pad [data-dir='N']").bounding_box()
        if bb and bb["width"]:
            n0 = js(M + ".paces()"); hold = tap_busy(w, bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); print("   real hold %.0f ms" % hold)
            check(js(M + ".paces()") == n0 + 1 or js(M + ".kindOf('N')") != "open", "S26 a pad button tapped with a busy page steps", (n0, js(M + ".paces()"), js(M + ".kindOf('N')"), js(M + ".look()")))
        else: print("  (pad hidden at this size)")
        errs = R.js_errors(w); print("  errors:", len(errs)); fails += ["s26 errors"] if errs else []
        w.close()
        # S28
        M = "window.__mirrorstage"; K = "order_mirror_stage_"
        st = R.H.stage_state("s23", "s24", "s25", "s26", "s27", extra={K + "howto": "seen", K + "cine_intro": "seen", "order_inventory_relics": json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])})
        w = R.walk(p, os.path.join(OUT, "s28_" + tag), st, PORT, vw, vh, touch=touch)
        w.open(); js = w.js
        js("window.STAGE_OPENERS[48]()"); w.wait(3500)
        for _ in range(5):   # the probe's own tap can last longer than a tap on a loaded machine: try again until it is a real tap
            a = js(M + ".grabAt(0)"); hold = tap_busy(w, *a); print("   real hold %.0f ms" % hold)
            if hold < 450: break
            if js(M + ".hand()")["held"] >= 0: w.page.keyboard.press("Escape")   # (with an empty hand Escape would close the room)
            w.wait(1500)
        h = js(M + ".hand()"); check(h["held"] == 0 and h["sticky"], "S28 a quick tap on a piece with a busy page lifts it and keeps it", h)
        b = js(M + ".gapAt(0)"); tap_busy(w, *b); w.wait(1500)
        check(js(M + ".state().set") == 1, "S28 and a second tap on its gap lays it", (js(M + ".state()"), js(M + ".hand()")))
        errs = R.js_errors(w); print("  errors:", len(errs)); fails += ["s28 errors"] if errs else []
        w.close()
print("FAILS:", fails)
