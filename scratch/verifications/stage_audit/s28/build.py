"""S28 build probe (03-12-2026, the six approved improvements): the side mirror while the Mirror Speaker lays the ninth piece, the
heal (cracks in gold, the masked sweep, no heads in the glass shot), the name turning round (phone framing at mid-turn) and the
How to play page 1. Timed screenshots of the stage. Args: OUT [mac,phone] [PORT 8921]. Env: S28_CALM=1 (reduced motion)."""
import json, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8921
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
M = "window.__mirrorstage"
K = "order_mirror_stage_"
RELICS = json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])
CALM = bool(os.environ.get("S28_CALM"))
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        print("==", tag, "calm" if CALM else "")
        extra = {K + "howto": "seen", K + "cine_intro": "seen", K + "gesture_seen": "seen", K + "set": "7", "order_inventory_relics": RELICS}
        w = H.stage_walk(p, os.path.join(OUT, tag + ("_calm" if CALM else "")), H.stage_state("s23", "s24", "s25", "s26", "s27", extra=extra), PORT, vw, vh)
        if CALM: w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js
        stage = w.page.locator("#mstage3d-stage")
        shot = lambda name: stage.screenshot(path=os.path.join(w.out, name + ".png"))
        js("window.STAGE_OPENERS[48]()"); w.wait(2200)
        # How to play, page 1 (the words of the gesture)
        js("document.getElementById('btn-mstage-howto').click()"); w.wait(300)
        js("document.getElementById('btn-mstage-howto-next').click()"); w.wait(400)
        w.page.screenshot(path=os.path.join(w.out, "howto_1.png"))
        print("  howto 1:", js("document.querySelector('#mstage3d-howto .chasm3d-howto-page[data-page=\"1\"]').innerText"))
        js("document.getElementById('btn-mstage-howto-skip').click()"); w.wait(400)
        # the eighth piece, and the Mirror Speaker in the side mirror
        js(f"{M}.lay(7, false)")
        t0 = time.time()
        for at in ([1.2, 2.2, 3.0, 3.8, 4.6, 5.4] if not CALM else [0.6, 1.4]):
            w.wait(max(0, int((at + 0.6 - (time.time() - t0)) * 1000))); shot("speaker_%.1f" % at)
        w.wait(2500)
        check(js(f"{M}.state().ninth"), "the ninth piece is given")
        # the ninth carried by hand (the side panel falls away: the widest view of the glass)
        a = js(f"{M}.grabAt(8)"); w.page.mouse.move(a[0], a[1]); w.page.mouse.down(); w.wait(250)
        b = js(f"{M}.gapAt(8)")
        for k in range(1, 13): w.page.mouse.move(a[0] + (b[0] - a[0]) * k / 12, a[1] + (b[1] - a[1]) * k / 12); w.wait(30)
        w.wait(300); w.page.mouse.up()
        print("  hands away:", js(f"{M}.hand().away"))
        for _ in range(60):
            if js(f"{M}.state().set") == 9: break
            w.wait(50)
        t0 = time.time()
        for at in ([0.3, 0.9, 1.5, 2.1, 2.7, 3.3, 3.9, 4.5, 5.1, 5.7, 6.3, 7.2, 8.5] if not CALM else [0.5, 2.0]):
            w.wait(max(0, int((at - (time.time() - t0)) * 1000))); shot("heal_%.1f" % at)
        w.wait(1500)
        check(js(f"{M}.world().heal") > 0.95, "the glass is whole", js(f"{M}.world()"))
        for i in range(5): js(f"{M}.touchArch({i})"); w.wait(120)
        t0 = time.time()
        for at in ([0.6, 2.0, 2.8, 3.2, 3.6, 4.0, 4.6, 6.0] if not CALM else [0.6, 2.0]):
            w.wait(max(0, int((at - (time.time() - t0)) * 1000))); shot("name_%.1f" % at)
        check(js(f"{M}.state().done"), "won")
        errs = [e for e in w.errors if "favicon" not in e]
        print("  errors:", len(errs)); [print("   ", e) for e in errs[:20]]
        if errs: fails.append(tag + ": console errors")
        w.close()
print("FAILS:", fails)
