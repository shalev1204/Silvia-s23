"""S28 audit (03-12-2026): the carry gesture with a FINGER on a phone (390x844). Synthetic pointer events of type touch on the canvas:
A) a tap on a piece (it stays lifted) and then a tap on its gap; B) a drag with the finger kept under the piece (the piece rides
58 px above the finger, so the finger ends under the gap); C) a wrong piece by touch. Screenshots of each step.
Args: OUT [PORT 8874]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8874
H.serve(PORT, [])
M = "window.__mirrorstage"
K = "order_mirror_stage_"
RELICS = json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
EV = """([type, x, y]) => { const c = document.getElementById('mstage3d-canvas');
  c.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true, buttons: type === 'pointerup' ? 0 : 1 })); }"""
with sync_playwright() as p:
    st = H.stage_state("s23", "s24", "s25", "s26", "s27", extra={K + "howto": "seen", K + "cine_intro": "seen", "order_inventory_relics": RELICS})
    w = H.stage_walk(p, os.path.join(OUT, "touch"), st, PORT, 390, 844); w.open()
    js = w.js
    ev = lambda t, x, y: w.page.evaluate(EV, [t, x, y])
    stage = w.page.locator("#mstage3d-stage")
    shot = lambda n: stage.screenshot(path=os.path.join(w.out, n + ".png"))
    js("window.STAGE_OPENERS[48]()"); w.wait(2200)
    # A) tap the piece, then tap the gap
    a = js(f"{M}.grabAt(0)"); ev("pointerdown", a[0], a[1]); w.wait(80); ev("pointerup", a[0], a[1]); w.wait(700)
    check(js(f"{M}.hand().held") == 0 and js(f"{M}.hand().sticky"), "a tap lifts piece I and keeps it", js(f"{M}.hand()"))
    shot("A_lifted")
    b = js(f"{M}.gapAt(0)"); ev("pointerdown", b[0], b[1]); w.wait(80); ev("pointerup", b[0], b[1]); w.wait(2200)
    check(js(f"{M}.state().set") == 1, "a tap on Gap I lays piece I", js(f"{M}.state()"))
    shot("A_after")
    # B) drag piece II, the finger 58 px under the gap (the piece rides above the finger)
    a = js(f"{M}.grabAt(1)"); b = js(f"{M}.gapAt(1)")
    ev("pointerdown", a[0], a[1]); w.wait(120)
    for k in range(1, 15):
        ev("pointermove", a[0] + (b[0] - a[0]) * k / 14, a[1] + (b[1] + 58 - a[1]) * k / 14); w.wait(35)
    w.wait(400); shot("B_over_gap")
    print("  held", js(f"{M}.hand()"), js(f"{M}.heldAt()"))
    ev("pointerup", b[0], b[1] + 58); w.wait(2200)
    check(js(f"{M}.state().set") == 2, "a drag with the finger under the gap lays piece II", js(f"{M}.state()"))
    # C) a wrong piece by a tap and a tap
    a = js(f"{M}.grabAt(5)"); ev("pointerdown", a[0], a[1]); w.wait(80); ev("pointerup", a[0], a[1]); w.wait(500)
    b = js(f"{M}.gapAt(2)"); ev("pointerdown", b[0], b[1]); w.wait(80); ev("pointerup", b[0], b[1]); w.wait(500); shot("C_wrong"); w.wait(1800)
    s = js(f"{M}.state()")
    check(s["set"] == 2 and s["misses"] == 1 and not s["busy"], "a wrong piece by touch slides back with one miss", s)
    shot("C_after")
    errs = [e for e in w.errors if "favicon" not in e]
    print("  errors:", len(errs)); [print("   ", e) for e in errs[:10]]
    if errs: fails.append("console errors")
    w.close()
print("FAILS:", fails)
