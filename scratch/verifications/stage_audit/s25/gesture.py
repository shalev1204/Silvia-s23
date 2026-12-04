"""S25 gesture robustness probe (04-12-2026), real mouse:
1 · press on a cold wick, slide onto the side panel and let go there: the taper must still light the next wick it is held to;
2 · a figure in the hand when the room is closed with Escape: reopened, a bare mouse move must not carry it;
3 · a second finger (synthetic touch, not primary) does not take the first one's figure;
4 · the taper lights a lamp after all that. Args: OUT [PORT 8996]. Env S25_CALM=1 (reduced motion)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8996
H.serve(PORT, [])
SEEN = {"order_sheet_seal_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen", "order_shadow_theatre_gesture_seen": "seen"}
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
TOUCH = """([type, id, x, y, primary]) => { const c = document.getElementById('shadow3d-canvas');
  c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: primary, clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 })); }"""
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state("s23", "s24", extra=SEEN), PORT, 1440, 900)
    if os.environ.get("S25_CALM"): w.page.emulate_media(reduced_motion="reduce")
    w.open(); js = w.js; SH = "window.__shadow"
    js("window.STAGE_OPENERS[45]()"); w.wait(3000)
    lit = lambda: [l["lit"] for l in js(f"{SH}.state()")["stage"]["lamps"]]
    print("lamps lit", lit())
    # 1 · press on the cold wick of lamp 0, let go over the panel
    a = js(f"{SH}.wickOf(0)")
    w.page.mouse.move(a[0] - 40, a[1] + 40); w.wait(200); w.page.mouse.move(a[0], a[1]); w.wait(150)
    w.page.mouse.down(); w.page.mouse.move(a[0] + 60, a[1] + 30, steps=3); w.page.mouse.move(1400, 450, steps=5); w.page.mouse.up(); w.wait(400)
    js(f"{SH}.light(0, false)"); w.wait(300)
    b = js(f"{SH}.wickOf(2)")
    w.page.mouse.move(b[0] - 40, b[1] + 30, steps=3); w.page.mouse.move(b[0], b[1], steps=3); w.wait(2200)
    tp = js(f"{SH}.taper()")
    check(lit()[2], f"after a press let go over the panel, the taper still lights a wick (near={tp['near']}, dwell={tp['dwell']})", tp)
    w.shot("after_panel_release")
    # 2 · the stranger in the hand, Escape, reopen, bare mouse moves
    js(f"{SH}.raise('mask')"); w.wait(800)
    pos = js(f"{SH}.posOf('mask')"); m = js(f"{SH}.screenOf({pos[0]}, {pos[1]}, {pos[2]})")
    n0 = js(f"{SH}.state()")["stage"]["mask"]["n"]
    w.page.mouse.move(m[0], m[1]); w.wait(200); w.page.mouse.down(); w.page.mouse.move(m[0] + 30, m[1], steps=3); w.wait(200)
    w.page.keyboard.press("Escape"); w.wait(600); w.page.mouse.up()
    js("window.STAGE_OPENERS[45]()"); w.wait(2500)
    n1 = js(f"{SH}.state()")["stage"]["mask"]["n"]
    w.page.mouse.move(m[0] + 200, m[1], steps=6); w.wait(500)
    n2 = js(f"{SH}.state()")["stage"]["mask"]["n"]
    check(n2 == n1, f"reopened after Escape mid-drag, a bare mouse move does not carry the stranger ({n0} -> {n1} -> {n2})")
    # 3 · a second finger does not take the first one's figure
    pos = js(f"{SH}.posOf('tower')"); t = js(f"{SH}.screenOf({pos[0]}, {pos[1]}, {pos[2]})")
    pos = js(f"{SH}.posOf('mask')"); m = js(f"{SH}.screenOf({pos[0]}, {pos[1]}, {pos[2]})")
    js(TOUCH, ["pointerdown", 31, t[0], t[1], True]); w.wait(100)
    js(TOUCH, ["pointerdown", 32, m[0], m[1], False]); w.wait(100)
    st = js(f"{SH}.state()")
    js(TOUCH, ["pointerup", 32, m[0], m[1], False]); js(TOUCH, ["pointerup", 31, t[0], t[1], True]); w.wait(300)
    check(st["sel"] == "tower", "a second finger does not take the figure the first one holds", st["sel"])
    check(not [e for e in w.errors if "JS" in e], "no JS errors", w.errors[:3])
    w.b.close()
print("FAILS:", fails)
