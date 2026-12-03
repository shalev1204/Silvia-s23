"""S26 improvements (03-12-2026, approved by the Operator): screenshots and checks of the five moments and the fold of the plan.
  speaker  the Mirror Speaker in the chamber glass (closing film shot 3 and the line under the chamber on a won hall)
  rings    a tap on a bay that is not next to Hermes: the four rings blink
  snuff    the first pace off the true path in the west half: the lantern behind him sputters and goes out
  pope     the man in the glass, clipped to the panes (and the frame rate meanwhile)
  revisit  the won hall: feather, fragment and mirror in the frame (an orbit; a still frame with reduced motion)
  fold     the fold of the little plan (hint 3 of the east half, and the offer after paces off the path in the east half)
Args: OUT [mac|phone] [PORT 8881] [WHAT comma list, default all]. Env: CALM=1 (reduced motion)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; TAG = sys.argv[2] if len(sys.argv) > 2 else "mac"; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8881
WHAT = (sys.argv[4] if len(sys.argv) > 4 else "speaker,rings,snuff,pope,revisit,fold").split(",")
CALM = bool(os.environ.get("CALM"))
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
M = "window.__mirrors"
seen = {"order_sheet_seal_46": "true", "order_mirrors_howto": "seen", "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen",
        "order_hall_of_mirrors_gesture_seen": "seen"}
FPS = """async () => { const d = []; let last = 0; const t0 = performance.now(); await new Promise((res) => { const f = (now) => { if (last) d.push(now - last); last = now; if (now - t0 > 2500) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
  return { fps: Math.round(d.length / 2.5), max: Math.round(Math.max(...d)), over50: d.filter((x) => x > 50).length }; }"""
arrows = {"N": "ArrowUp", "E": "ArrowRight", "S": "ArrowDown", "W": "ArrowLeft"}
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:400]))
    if not ok: fails.append(what)

def room(p, done=(), extra=None):
    w = H.stage_walk(p, os.path.join(OUT, TAG + ("_calm" if CALM else "")), H.stage_state("s23", "s24", "s25", *done, extra={**seen, **(extra or {})}), PORT, *SIZES[TAG])
    if CALM: w.page.emulate_media(reduced_motion="reduce")
    w.open(); w.js("window.STAGE_OPENERS[46]()"); w.wait(2600)
    w.js("document.getElementById('mirrors3d-stage').focus()")
    w.shot = lambda n: w.page.locator("#mirrors3d-stage").screenshot(path=os.path.join(w.out, n + ".png"))
    w.full = lambda n: w.page.screenshot(path=os.path.join(w.out, n + ".png"))
    return w

errs = []
with sync_playwright() as p:
    if "speaker" in WHAT:
        w = room(p, done=("s26",))
        w.js(f"{M}.at('speaker', 2.2)"); w.wait(300); w.shot("speaker_chamber")
        if not CALM:
            w.js(f"{M}.film('outro')"); w.wait(4800 + 5000 + 300)
            w.wait(2200); w.shot("speaker_film_mid"); w.wait(1300); w.shot("speaker_film_late")
        lum = w.js(f"(() => {{ const W = {M}.gfx(); return W.speaker.visible; }})()")
        print("   speaker visible at the end:", lum)
        errs += [e for e in w.errors if e.startswith("JS")]; w.b.close()

    if "rings" in WHAT:
        w = room(p)
        w.page.keyboard.press("ArrowRight"); w.wait(900)
        far = w.js(f"(() => {{ for (const [x, y] of [[2, 2], [0, 0], [2, 4], [0, 4], [3, 2]]) {{ const b = {M}.bayWorld(x, y), s = {M}.screenOf(b[0], 0, b[1]), e = document.elementFromPoint(s[0], s[1]); if (e && e.id === 'mirrors3d-canvas') return s; }} return null; }})()")
        check(far is not None, "a far bay is on screen", far)
        before = w.js(f"{M}.paces()")
        w.page.mouse.click(far[0], far[1]); bl = w.js(f"{M}.world().blink"); w.wait(120); w.shot("rings_blink_a"); w.wait(150); w.shot("rings_blink_b")
        check(w.js(f"{M}.paces()") == before and bl, "a tap on a far bay takes no pace and the rings blink", (before, bl))
        w.wait(1200); w.shot("rings_after")
        errs += [e for e in w.errors if e.startswith("JS")]; w.b.close()

    if "snuff" in WHAT:
        w = room(p)
        for k in ["ArrowRight", "ArrowRight", "ArrowUp"]:
            w.page.keyboard.press(k); w.wait(850)
        w.wait(400); w.shot("snuff_before")
        w.page.keyboard.press("ArrowRight"); w.wait(180); w.shot("snuff_a"); w.wait(250); w.shot("snuff_b"); w.wait(350); w.shot("snuff_c"); w.wait(900); w.shot("snuff_d")
        check(not w.js(f"{M}.onRoute()") and "left the true path" in w.js("document.getElementById('mirrors-west-feedback').textContent"), "off the path: the quiet panel line stays")
        print("   after the snuff:", w.js(f"{M}.world()"))
        errs += [e for e in w.errors if e.startswith("JS")]; w.b.close()

    if "pope" in WHAT:
        w = room(p, extra={"order_hall_of_mirrors_axis": "true"})
        route = w.js(f"{M}.route")
        for d in route[:9]: w.js(f"{M}.step('{d}')")
        w.js(f"{M}.settle()"); w.wait(700)
        w.page.keyboard.press(arrows[route[9]]); w.wait(1300)   # onto the axis bay: the man in the glass starts
        fps = w.js(FPS)
        for i, s in enumerate([0.9, 1.8, 2.8, 3.8, 4.8, 5.8, 7.0]):
            w.js(f"{M}.at('pope', {s})"); w.wait(120); w.shot(f"pope_{i}")
            print("   pope at", s, w.js(f"{M}.world()"))
        print("   frames in the pope beat:", fps)
        check(fps["fps"] >= (50 if TAG == "mac" else 40), "the pope beat keeps its frame rate", fps)
        errs += [e for e in w.errors if e.startswith("JS")]; w.b.close()

    if "revisit" in WHAT:
        w = room(p, done=("s26",))
        for i in range(4):
            w.shot(f"revisit_{i}"); w.wait(2500)
        fps = w.js(FPS); print("   frames on revisit:", fps)
        g = w.js(f"(() => {{ const W = {M}.gfx(), v = new W.T.Vector3(); W.feather.getWorldPosition(v); const f = {M}.screenOf(v.x, 0.05, v.z); W.shard.getWorldPosition(v); return {{ feather: f, shard: {M}.screenOf(v.x, v.y, v.z), mirror: {M}.screenOf({12 + 2.5 - 0.04}, 1.3, 2), vis: W.feather.visible }}; }})()")
        print("   on screen:", g)
        errs += [e for e in w.errors if e.startswith("JS")]; w.b.close()

    if "fold" in WHAT:
        w = room(p, extra={"order_hall_of_mirrors_axis": "true"})
        route = w.js(f"{M}.route")
        for d in route[:10]: w.js(f"{M}.step('{d}')")
        w.js(f"{M}.settle()"); w.wait(600)
        # into the east half on the true path (7,1), (7,0), then off it: west into the dead end (6,0), back, and on east (8,0)
        for k in ["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowRight", "ArrowRight"]:
            w.page.keyboard.press(k); w.wait(800)
        print("   off the path in the east half:", w.js(f"{M}.pos()"), w.js(f"{M}.onRoute()"), w.js(f"{M}.paces()"))
        w.wait(600); w.full("fold_offer_page")
        offer = w.js("(() => { const b = document.getElementById('btn-mirrors-fold'); return b && !b.hidden ? b.textContent : ''; })()")
        check(bool(offer), "after paces off the path in the east half, the fold is offered", offer)
        if offer:
            w.js("document.getElementById('btn-mirrors-fold').click()")
            for i, ms in enumerate([150, 450, 500, 600, 900]):
                w.wait(ms); w.shot(f"fold_{i}")
            check(w.js(f"{M}.world().folded"), "the plan folded, the west trail lies mirrored on the east")
        errs += [e for e in w.errors if e.startswith("JS")]; w.b.close()
        # hint 3 of the east half plays it by itself, once
        w = room(p, extra={"order_hall_of_mirrors_axis": "true", "order_hint_s26-east_fails": "8", "order_hint_s26-east_level": "2"})
        route = w.js(f"{M}.route")
        for d in route[:10]: w.js(f"{M}.step('{d}')")
        w.js(f"{M}.settle()"); w.wait(600)
        w.js(f"{M}.step('S')")   # glass south of the axis bay? if not, a bump anyway counts a slip on the east ladder
        w.page.keyboard.press("ArrowDown"); w.wait(300); w.shot("hint3_a"); w.wait(900); w.shot("hint3_b")
        w.wait(1400); w.full("hint3_page")   # the fold starts 0.9 s after the note and turns for 1.1 s
        check(w.js("localStorage.getItem('order_hint_s26-east_level')") == "3" and w.js(f"{M}.world().folded"), "hint 3 of the east half folds the plan", w.js("localStorage.getItem('order_hint_s26-east_level')"))
        errs += [e for e in w.errors if e.startswith("JS")]; w.b.close()
    check(not errs, "no JS errors", errs[:5])
print("FAILS:", fails if fails else "none")
