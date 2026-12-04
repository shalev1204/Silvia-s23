"""S24 gesture robustness probe (04-12-2026): two fingers on the hand-line and the wheel, a rope held while the room is closed and
reopened, the wheel dragged a full turn fast, a weight hauled while the brake bites. Synthetic touch pointer events for the
two-finger cases. Env SOFT=1 / THR=n. Args: OUT [PORT 8983]."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from walk_common import W as WC  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8983
if os.environ.get("SOFT"): WC.CHROMIUM_ARGS = []
H.serve(PORT, [])
SEEN = {"order_inventory_relics": json.dumps(["raiders_survey"]), "order_sheet_seal_44": "true", "order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen", "order_fly_tower_gesture_seen": "seen"}
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
TOUCH = """([type, id, x, y, primary]) => { const c = document.getElementById('fly3d-canvas');
  c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: primary, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 })); }"""
with sync_playwright() as p:
    for vw, vh in ((1440, 900), (390, 844)):
        w = H.stage_walk(p, os.path.join(OUT, f"{vw}"), H.stage_state("s23", extra=SEEN), PORT, vw, vh)
        w.open(); js = w.js; F = "window.__flytower"
        if os.environ.get("THR"):
            cdp = w.ctx.new_cdp_session(w.page); cdp.send("Emulation.setCPUThrottlingRate", {"rate": float(os.environ["THR"])})
        js("window.STAGE_OPENERS[44]()"); w.wait(3000); js(f"{F}.settle()"); w.wait(1500)
        print(f"== {vw}x{vh}", js(f"{F}.state()"))
        js(f"{F}.calm(true)"); w.wait(300)
        leg = js(f"(() => {{ const a = {F}.lineAt(1); return {F}.screenOf(a[0], a[1], a[2]); }})()")
        wh = js(f"(() => {{ const a = {F}.wheelAt(); return {F}.screenOf(a[0], a[1], a[2]); }})()")
        wr = js(f"(() => {{ const a = {F}.wheelAt(); return {F}.screenOf(a[0] + 0.3, a[1], a[2]); }})()")[0] - wh[0]
        # 1 · finger A on the 'on' rope, finger B on the wheel, A lifts, B lifts: nothing may keep hauling
        print("   leg", leg, "wheel", wh, wr, "rest before", js(f"{F}.state()")["rest"])
        js(TOUCH, ["pointerdown", 21, leg[0], leg[1], True]); w.wait(200)
        h1 = js(f"{F}.haul()")
        js(TOUCH, ["pointerdown", 22, wh[0] + wr, wh[1], False]); w.wait(150)
        print("   rest with two fingers", js(f"{F}.state()")["rest"])
        js(TOUCH, ["pointerup", 21, leg[0], leg[1], True]); w.wait(150)
        js(TOUCH, ["pointerup", 22, wh[0] + wr, wh[1], False]); w.wait(300)
        r0 = js(f"{F}.state()")["rest"]; w.wait(1500); r1 = js(f"{F}.state()")["rest"]
        check(h1["line"] == 1 and js(f"{F}.haul()")["line"] == 0 and r0 == r1, f"two fingers (rope, then wheel): the rope stops when both lift (line={js(F + '.haul()')['line']}, rest {r0}->{r1})", h1)
        # 2 · a rope held, the room closed with Escape and opened again: no haul runs by itself
        js(TOUCH, ["pointerdown", 23, leg[0], leg[1], True]); w.wait(300)
        w.page.keyboard.press("Escape"); w.wait(600)
        js("window.STAGE_OPENERS[44]()"); w.wait(1500)
        r0 = js(f"{F}.state()")["rest"]; w.wait(1200); r1 = js(f"{F}.state()")["rest"]
        check(js(f"{F}.haul()")["line"] == 0 and r0 == r1, f"rope held through close/reopen: still ({r0}->{r1})")
        js(TOUCH, ["pointerup", 23, leg[0], leg[1], True]); w.wait(200)
        js(f"{F}.settle()"); w.wait(1500)
        # 3 · the wheel dragged one full turn clockwise with the real mouse, quickly (8 moves): 30 steps of 12 degrees
        wh = js(f"(() => {{ const a = {F}.wheelAt(); return {F}.screenOf(a[0], a[1], a[2]); }})()")
        r0 = js(f"{F}.state()")["rest"]
        import math
        R = wr
        w.page.mouse.move(wh[0] + R, wh[1]); w.wait(200); w.page.mouse.down()
        for k in range(1, 9):
            a = -k / 8 * math.pi * 2
            w.page.mouse.move(wh[0] + R * math.cos(a), wh[1] + R * math.sin(a))
        w.page.mouse.up(); w.wait(400)
        r1 = js(f"{F}.state()")["rest"]
        check(abs((r0 - r1) - 30) <= 1, f"one quick turn of the wheel back = 30 steps ({r0}->{r1})")
        # 4 · the raiders' survey: offered too early it is not taken; asked and declined (Not now); then given from the satchel
        w.page.keyboard.press("Escape"); w.wait(600); js("localStorage.removeItem('order_fly_tower_chief')")
        js("window.STAGE_OPENERS[44]()"); w.wait(2000)
        js(f"{F}.calm(false)"); w.wait(300)
        r = js("window.RelicUse.offer('raiders_survey')")
        check(not r["used"] and not js(f"{F}.state()")["chief"], "the survey offered before the knives start is not taken", r)
        js(f"{F}.turn(1)"); w.wait(400)
        check(js("!document.getElementById('btn-fly-chief').hidden"), "chief button shows once the knives start")
        js("document.getElementById('btn-fly-chief').click()"); w.wait(900)
        nn = w.page.locator('#relic-tray button', has_text="Not now")
        if nn.count(): nn.first.click()
        w.wait(600)
        check(not js("window.RelicUse.isOpen()") and not js(f"{F}.state()")["chief"], "Not now closes the ask and the knives keep their pace")
        st0 = js(f"{F}.state()")["rest"]; js(f"{F}.turn(1)"); w.wait(200)
        check(js(f"{F}.state()")["rest"] == st0 + 1, "the wheel still answers after the ask")
        r = js("window.RelicUse.offer('raiders_survey')"); w.wait(600)
        check(r["used"] and js(f"{F}.state()")["chief"], "given later from the satchel, the survey slows the knives", r)
        check(not [e for e in w.errors if "JS" in e], "no JS errors", w.errors[:3])
        w.b.close()
print("FAILS:", fails)
