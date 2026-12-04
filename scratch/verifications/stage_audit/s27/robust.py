"""S27 robustness sweep (04-12-2026): the eye-piece and the ring of the Kaleidoscope Lantern sampled every animation frame (the
glass's turn E.rot, the petals E.po, the drum view.ringA) at real fps, SOFT=1 and THROTTLE; and the sequences that could leave a
gesture stuck: Escape / blur / a cancelled touch / a second finger / close+reopen mid-twist, the mouse let go outside the window
during a ring drag in the gallery (then a plain hover must not turn the ring), a resize mid-twist. Args: OUT [PORT 9015] [VIEWS]."""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "s26"))
import robust_common as R  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 9015
VIEWS = (sys.argv[3] if len(sys.argv) > 3 else "mac,phone").split(",")
SOFT = bool(os.environ.get("SOFT")); THR = float(os.environ.get("THROTTLE", "1")); RM = bool(os.environ.get("RM"))
R.H.serve(PORT, [])
L = "window.__lantern"
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
def settle_stats(rows, k, eps):
    """after the release: how many times the value turns back (a swing is one; a shake is many)"""
    v = [r[1][k] for r in rows]; rev = 0
    for i in range(2, len(v)):
        d1 = v[i - 1] - v[i - 2]; d2 = v[i] - v[i - 1]
        if d1 * d2 < 0 and abs(d1) > eps and abs(d2) > eps: rev += 1
    return rev, (min(v), max(v)) if v else (0, 0)
with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = (1440, 900) if tag == "mac" else (390, 844); touch = tag == "phone"
        print("==", tag, "SOFT" if SOFT else "", "thr", THR, "RM" if RM else "")
        extra = {"order_sheet_seal_45": "true", "order_stage_pause_skipped_47": "true", "order_kaleidoscope_lantern_howto": "seen",
                 "order_kaleidoscope_lantern_cine_intro": "seen", "order_kaleidoscope_lantern_cine_outro": "seen", "order_kaleidoscope_lantern_gesture_seen": "true"}
        w = R.walk(p, os.path.join(OUT, tag + ("_soft" if SOFT else "") + ("_rm" if RM else "")), R.H.stage_state("s23", "s24", "s25", "s26", extra=extra), PORT, vw, vh, soft=SOFT, touch=touch, throttle=THR, reduced=RM)
        w.open(); js = w.js; pg = w.page
        st = lambda: js(L + ".state()"); eye = lambda: js(L + ".eye()")
        def down(x, y):
            if touch: R.touch_ev(w, "touchStart", [(x, y)])
            else: pg.mouse.move(x, y); pg.mouse.down()
        def move(x, y):
            if touch: R.touch_ev(w, "touchMove", [(x, y)])
            else: pg.mouse.move(x, y)
        def up():
            if touch: R.touch_ev(w, "touchEnd", [])
            else: pg.mouse.up()
        def arc(frac, a0, a1, steps=None, hold=False, ms=16):
            n = steps or max(6, int(abs(a1 - a0) / 3))
            x, y = js(L + ".eyeXY(%f, %f)" % (frac, a0)); down(x, y)
            for k in range(1, n + 1):
                x, y = js(L + ".eyeXY(%f, %f)" % (frac, a0 + (a1 - a0) * k / n)); move(x, y); pg.wait_for_timeout(ms)
            if not hold: up()
        def click(sel):
            b = pg.locator(sel).bounding_box(); pg.mouse.click(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2)
        js("window.STAGE_OPENERS[47]()"); w.wait(15000 if SOFT else 4500)
        pg.wait_for_selector("#btn-lantern-eye", timeout=180000)
        click("#btn-lantern-eye"); w.wait(4000 if SOFT else 900)   # (a slow software render: the eye-piece must be fully open before the hand is aimed)
        check(eye()["open"], "the eye-piece opens")
        # Part I through the glass: sampled
        R.sample_start(w, "(() => { const e = window.__lantern.eye(); return [e.rot * 100]; })()")
        arc(0.6, 60, 40, hold=True)
        for dg in range(40, 63, 2):
            x, y = js(L + ".eyeXY(0.6, %d)" % dg); move(x, y); w.wait(16)
        for dg in range(62, 39, -2):
            x, y = js(L + ".eyeXY(0.6, %d)" % dg); move(x, y); w.wait(16)
        up(); w.wait(1500)
        s = R.sample_stop(w, eps=0.3)
        print(f"  part I twist: frames={s['frames']} fps={s['fps']} maxgap={s['maxgap']}ms")
        check(st()["loose"], "the pin stands loose", st())
        click(".lantern-eye-act"); w.wait(4200)
        check(st()["pin"] and not st()["whirl"], "the pin is out", st())
        # Part II: a twist held part way, then let go between two arches: the spring brings it to the arch with one swing at most
        r0 = st()["ring"]
        R.sample_start(w, "(() => { const e = window.__lantern.eye(); return [e.rot * 100]; })()")
        arc(0.7, 100, 125, hold=True); w.wait(100); up(); t_up = len(js("window.__sampStop ? [] : []"))
        w.wait(1600)
        s = R.sample_stop(w, eps=0.05)
        rows = s["rows"]; rev, rng = settle_stats(rows[-int(max(5, s['fps'] * 1.5)):], 0, 0.05)
        print(f"  part II release: frames={s['frames']} fps={s['fps']} settle reversals={rev} range={rng}")
        check(rev <= 2, "the glass settles on its arch without a shake", rev)
        if os.environ.get("ONLY_A"):
            errs = R.js_errors(w); print("  errors:", len(errs)); w.close(); continue
        # stuck tests in the eye
        for name in ("escape", "blur", "cancel", "twofinger", "close"):
            if name == "twofinger" and not touch: continue
            if name == "cancel" and not touch: continue
            if not eye()["open"]: click("#btn-lantern-eye"); w.wait(800)
            arc(0.7, 200, 215, hold=True); w.wait(80)
            if name == "escape": pg.keyboard.press("Escape"); w.wait(300); up()
            elif name == "blur": js("window.dispatchEvent(new Event('blur'))"); w.wait(100); up()
            elif name == "cancel": R.touch_ev(w, "touchCancel", [])
            elif name == "twofinger":
                x, y = js(L + ".eyeXY(0.7, 215)"); R.touch_ev(w, "touchStart", [(x, y), (x - 80, y + 60)]); w.wait(60)
                R.touch_ev(w, "touchMove", [(x + 10, y + 10), (x - 90, y + 80)]); w.wait(60); R.touch_ev(w, "touchEnd", [(x - 90, y + 80)]); w.wait(60); R.touch_ev(w, "touchEnd", [])
            elif name == "close":
                js("window.closeKaleidoscopeLanternModal ? window.closeKaleidoscopeLanternModal() : null"); w.wait(500); up(); w.wait(300)
                js("window.STAGE_OPENERS[47]()"); w.wait(2500)
            w.wait(900)
            e = eye(); check(e["drag"] == "", f"{name} mid-twist: no gesture is left hanging", e)
            if not e["open"]: click("#btn-lantern-eye"); w.wait(800)
            r1 = st()["ring"]; arc(0.7, 100, 147, steps=16); w.wait(1000)
            check(st()["ring"] != r1 or st()["north"], f"{name}: a twist still turns the ring after", (r1, st()))
        # the ring in the gallery with the mouse: a drag, let go outside the window, then a hover must not turn it
        if eye()["open"]: pg.keyboard.press("Escape"); w.wait(700)
        if not st()["north"]:
            c = pg.locator("#lantern3d-canvas, #modal-kaleidoscope-lantern .chasm3d-canvas").first.bounding_box()
            x0, y0 = c["x"] + c["width"] * 0.25, c["y"] + c["height"] * 0.8
            r1 = st()["ring"]
            down(x0, y0)
            for k in range(1, 11): move(x0 + 16 * k, y0); w.wait(20)
            mid = st()["ring"]
            if touch: up()
            else: pg.mouse.move(vw + 50, y0, steps=6); pg.mouse.up(); w.wait(200)
            r2 = st()["ring"]
            if not touch:
                for k in range(12): pg.mouse.move(x0 + 25 * k, y0 - 60); w.wait(20)
            r3 = st()["ring"]
            print("  gallery ring drag:", r1, "->", mid, "->", r2, "after hover", r3)
            check(mid != r1 and r3 == r2, "a drag in the gallery turns the ring, and after it is let go a hover does not", (r1, mid, r2, r3))
        # set north and go to part III through the keyboard of the stage
        for _ in range(9):
            if st()["ring"] == 0: break
            js(L + ".turnRing(1)"); w.wait(300)
        js(L + ".rest()"); w.wait(1800)
        check(st()["north"], "north is set", st())
        if not eye()["open"]: click("#btn-lantern-eye"); w.wait(900)
        # Part III: a petal dragged and let go mid-notch: sampled
        i = next((k for k, v in enumerate(st()["prisms"]) if v != 3), 0)
        lp = js(L + ".eyePetal(%d, 2, 1)" % i)
        R.sample_start(w, "(() => { const e = window.__lantern.eye(); return e.po.map((v) => v * 100); })()")
        arc(lp["frac"], lp["deg"], lp["deg"] - 18, steps=10, hold=True); w.wait(60); up(); w.wait(1500)
        s = R.sample_stop(w, eps=0.5)
        rev, rng = settle_stats(s["rows"][-int(max(5, s['fps'] * 1.2)):], i, 0.5)
        print(f"  part III petal release: frames={s['frames']} fps={s['fps']} settle reversals={rev} range={rng}")
        check(rev <= 2, "a petal settles on its notch without a shake", rev)
        # a resize mid-petal-drag
        lp = js(L + ".eyePetal(%d, 2, 1)" % i)
        arc(lp["frac"], lp["deg"], lp["deg"] - 6, steps=4, hold=True)
        pg.set_viewport_size({"width": vh, "height": vw} if touch else {"width": 1100, "height": 760}); w.wait(700)
        up(); w.wait(800)
        e = eye(); check(e["drag"] == "" and e["open"], "a resize mid-drag leaves no gesture hanging", e)
        w.shot("resized_eye")
        pg.set_viewport_size({"width": vw, "height": vh}); w.wait(900)
        lp = js(L + ".eyePetal(%d, 2, 1)" % i); p0 = st()["prisms"][i]
        arc(lp["frac"], lp["deg"], lp["deg"] + 14, steps=8); w.wait(700)
        check(st()["prisms"][i] != p0, "after the resize a petal still turns its prism", (p0, st()["prisms"]))
        w.shot("after")
        errs = R.js_errors(w); print("  errors:", len(errs)); [print("   ", e) for e in errs[:8]]
        if errs: fails.append(tag + " console errors")
        w.close()
print("FAILS:", fails)
