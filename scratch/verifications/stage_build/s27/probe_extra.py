"""S27 gesture, the rest: the lantern clicked in the 3D gallery opens the eye-piece; frames per second with the eye-piece open and shut;
the keyboard alone finishes the room with the eye-piece open; a revisit of a won lantern. Args: OUT [PORT 8908]."""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8908
H.serve(PORT, [])
L = "window.__lantern"
FPS = """async () => { let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 2500) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2.5); }"""
COST = """() => { const t0 = performance.now(); for (let i = 0; i < 60; i++) window.__lantern.eyeCost(); return +((performance.now() - t0) / 60).toFixed(2); }"""
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
SEEN = {"order_kaleidoscope_lantern_howto": "seen", "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_cine_outro": "seen", "order_sheet_seal_45": "true", "order_stage_pause_skipped_47": "true"}
with sync_playwright() as p:
    w = H.stage_walk(p, os.path.join(OUT, "extra"), H.stage_state("s23", "s24", "s25", "s26", extra=SEEN), PORT, 1440, 900)
    w.open(); js = w.js; pg = w.page
    st = lambda: js(L + ".state()"); eye = lambda: js(L + ".eye()")
    js("window.STAGE_OPENERS[47]()"); w.wait(4200)
    print("  fps, gallery:", pg.evaluate(FPS))
    # the glass of the lantern, clicked in the gallery
    xy = js(L + ".screenOf(0.35, 2.4, 0.62)"); pg.mouse.move(xy[0], xy[1]); w.wait(200)
    cur = js("document.getElementById('lantern3d-canvas').style.cursor")
    pg.mouse.click(xy[0], xy[1]); w.wait(800)
    check(eye()["open"] and cur == "zoom-in", "a click on the glass of the lantern in the gallery puts her eye to it", (cur, eye()))
    print("  fps, eye-piece (part I):", pg.evaluate(FPS), " canvas", eye()["size"])
    # the keyboard, with the eye-piece open
    js("document.getElementById('lantern3d-stage').focus()")
    for k in ("ArrowLeft", "ArrowRight", "ArrowLeft"): pg.keyboard.press(k); w.wait(250)
    check(st()["loose"], "arrow keys rock the pin loose with the eye-piece open", st())
    pg.keyboard.press("Enter"); w.wait(700); w.shot("whirl"); w.wait(3200)
    check(st()["pin"] and st()["ring"] == 5, "Enter lifts it", st())
    for _ in range(3): pg.keyboard.press("ArrowRight"); w.wait(300)
    w.wait(600); e = eye()
    check(st()["ring"] == 0 and abs(math.sin(e["rot"])) < 0.05 and math.cos(e["rot"]) > 0.9, "three arrows right: the ring and the glass stand on the lily", (st(), e))
    pg.keyboard.press("Enter"); w.wait(1500)
    check(st()["north"], "Enter lets the light rest", st())
    print("  fps, eye-piece (part III, restless):", pg.evaluate(FPS))
    for i, n in ((0, 3), (1, -2), (2, 2), (3, -3), (4, -1)):
        for _ in range(abs(n)): pg.keyboard.press("ArrowUp" if n > 0 else "ArrowDown"); w.wait(120)
        pg.keyboard.press("ArrowRight"); w.wait(120)
    w.wait(1500); check(st()["aligned"] and eye()["calm"] > 0.9, "arrow keys set the five prisms, and the glass is calm", (st(), eye()))
    w.shot("keyboard_rose")
    print("  fps, eye-piece (calm rose):", pg.evaluate(FPS))
    pg.focus("#lantern-word-input"); pg.keyboard.type("north"); pg.keyboard.press("Enter"); w.wait(2500)
    check(st()["done"] and not eye()["open"], "the word typed and Enter: the door opens and she is back in the gallery", (st(), eye()))
    w.wait(2500); w.shot("won_gallery")
    for _ in range(20):
        if js(L + ".rewardOpen()"): break
        w.wait(400)
    check(js(L + ".rewardOpen()"), "the reward opens as before")
    w.shot("reward")
    pg.keyboard.press("Escape"); w.wait(600)
    w.shot("victory_panel")
    check(js("(() => { const i = document.querySelector('img.lantern-fragment'); return i.complete && i.naturalWidth > 0; })()"), "the photograph of Fragment VIII loads in the victory card")
    # a won lantern: she may still look, and nothing turns
    b = pg.locator("#btn-lantern-eye").bounding_box(); pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); w.wait(900)
    check(eye()["open"] and eye()["lesson"] == "" and eye()["act"] == "", "a won lantern can still be looked through: no ghost hand, no heart", eye())
    x0, y0 = js(L + ".eyeXY(0.7, 30)"); x1, y1 = js(L + ".eyeXY(0.7, 120)")
    pg.mouse.move(x0, y0); pg.mouse.down(); pg.mouse.move((x0 + x1) / 2 + 30, (y0 + y1) / 2, steps=8); pg.mouse.move(x1, y1, steps=8); w.wait(100); w.shot("won_eye_held"); pg.mouse.up(); w.wait(600)
    s = st(); check(s["ring"] == 0 and s["prisms"] == [3, 3, 3, 3, 3], "and nothing turns", s)
    w.shot("won_eye")
    check(not w.errors, "no page or console errors", w.errors[:4])
    w.close()
print("FAILS:", fails)
