"""S26 robustness sweep (04-12-2026): the lifted candle (a press held beside Hermes) sampled every animation frame at real fps, SOFT=1
and THROTTLE; steps queued at low fps; and the sequences that could leave the hall stuck: a press held then Escape / blur / a cancelled
touch / a second finger / the mouse let go outside the window / How to play opened over it; a pad button held and slid off; Shift with
an arrow then blur; the fold of the little plan twice, mid-walk, and closed+reopened mid-fold. Args: OUT [PORT 9016] [VIEWS]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import robust_common as R  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 9016
VIEWS = (sys.argv[3] if len(sys.argv) > 3 else "mac,phone").split(",")
SOFT = bool(os.environ.get("SOFT")); THR = float(os.environ.get("THROTTLE", "1")); RM = bool(os.environ.get("RM"))
R.H.serve(PORT, [])
M = "window.__mirrors"
seen = {"order_sheet_seal_46": "true", "order_mirrors_howto": "seen", "order_mirrors_cine_intro": "seen", "order_mirrors_cine_outro": "seen",
        "order_hall_of_mirrors_gesture_seen": "seen"}
ARROW = {"N": "ArrowUp", "E": "ArrowRight", "S": "ArrowDown", "W": "ArrowLeft"}
# keys dispatched in the page, 60 ms apart by the page's own clock (Playwright's key presses can lag seconds on a loaded machine)
BURST = """(keys) => { const s = document.getElementById('mirrors3d-stage'); keys.forEach((k, i) => setTimeout(() => s.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })), i * 60)); }"""
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = (1440, 900) if tag == "mac" else (390, 844); touch = tag == "phone"
        print("==", tag, "SOFT" if SOFT else "", "thr", THR, "RM" if RM else "")
        w = R.walk(p, os.path.join(OUT, tag + ("_soft" if SOFT else "") + ("_rm" if RM else "")), R.H.stage_state("s23", "s24", "s25", extra=seen), PORT, vw, vh, soft=SOFT, touch=touch, throttle=THR, reduced=RM)
        w.open(); js = w.js; pg = w.page
        js("window.STAGE_OPENERS[46]()"); w.wait(15000 if SOFT else 4500)
        js("document.getElementById('mirrors3d-stage').focus()")
        look = lambda: js(M + ".look()")
        def down(x, y):
            if touch: R.touch_ev(w, "touchStart", [(x, y)])
            else: pg.mouse.move(x, y); pg.mouse.down()
        def up():
            if touch: R.touch_ev(w, "touchEnd", [])
            else: pg.mouse.up()
        def beside(d):   # a point on the floor one bay from Hermes, toward d
            v = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}[d]; ps = js(M + ".pos()")
            b = js(M + ".bayWorld(%d, %d)" % (ps[0] + v[0], ps[1] + v[1])); return js(M + ".screenOf(%f, 0, %f)" % (b[0], b[1]))
        def tap(d):
            x, y = beside(d)
            if touch: R.touch_ev(w, "touchStart", [(x, y)]); w.wait(60); R.touch_ev(w, "touchEnd", [])
            else: pg.mouse.click(x, y)
        # the first pace by a tap, so he stands in the hall
        tap("E"); w.wait(900)
        check(js(M + ".paces()") == 1, "a tap on the bay east of the gate: one pace", js(M + ".pos()"))
        # A) the lifted candle, sampled: held, then let go
        R.sample_start(w, "(() => { const l = window.__mirrors.look(); return [l.lift * 100]; })()")
        x, y = beside("N"); down(x, y); w.wait(1400)
        lk = look(); up(); w.wait(1400)
        s = R.sample_stop(w, eps=0.5)
        v = [r[1][0] for r in s["rows"]]; rev = sum(1 for i in range(2, len(v)) if (v[i - 1] - v[i - 2]) * (v[i] - v[i - 1]) < 0 and abs(v[i - 1] - v[i - 2]) > 0.5 and abs(v[i] - v[i - 1]) > 0.5)
        print(f"  candle: frames={s['frames']} fps={s['fps']} maxgap={s['maxgap']}ms reversals={rev} peak={max(v) if v else 0:.0f}")
        check(lk["d"] == "N" and lk["lift"] > 0.6 and not lk["pre"], "a press held beside him lifts the candle", lk)
        check(rev <= 2, "the candle rises and falls without a shake", rev)
        check(look()["lift"] < 0.05 and js(M + ".paces()") == 1, "let go: it comes down, and no pace was spent", (look(), js(M + ".paces()")))
        if os.environ.get("ONLY_A"):
            errs = R.js_errors(w); print("  errors:", len(errs)); w.close(); continue
        # B) a press held, then each interruption; afterwards a tap must still step
        cases = ["escape", "blur", "howto"] + (["cancel", "twofinger"] if touch else ["outside"])
        for name in cases:
            n0 = js(M + ".paces()")
            x, y = beside("N"); down(x, y); w.wait(500)
            if name == "escape":
                pg.keyboard.press("Escape"); w.wait(500); up(); w.wait(300)
                js("window.STAGE_OPENERS[46]()"); w.wait(2500); js("document.getElementById('mirrors3d-stage').focus()")
                tap("E"); w.wait(900); n0 = 0
            elif name == "blur": js("window.dispatchEvent(new Event('blur'))"); w.wait(200); up()
            elif name == "outside": pg.mouse.move(vw + 40, -20, steps=6); pg.mouse.up()
            elif name == "howto":
                js("document.getElementById('btn-mirrors-howto').click()"); w.wait(400)
                up(); w.wait(300); js("document.getElementById('btn-mirrors-howto-skip').click()"); w.wait(500)
            elif name == "cancel": R.touch_ev(w, "touchCancel", [])
            elif name == "twofinger":
                R.touch_ev(w, "touchStart", [(x, y), (60, 420)]); w.wait(80); R.touch_ev(w, "touchEnd", [(60, 420)]); w.wait(80); R.touch_ev(w, "touchEnd", [])
            w.wait(900)
            lk = look()
            check(lk["lift"] < 0.05 and lk["by"] in ("", "ghost"), f"{name} mid-press: the candle is down", lk)
            n1 = js(M + ".paces()"); tap("E" if js(M + ".kindOf('E')") == "open" else "N" if js(M + ".kindOf('N')") == "open" else "W"); w.wait(900)
            check(js(M + ".paces()") != n1 or js(M + ".busy()"), f"{name}: a tap still moves Hermes after", (n1, js(M + ".paces()"), js(M + ".pos()")))
        # C) a pad button held (a look), slid off, then a click steps
        if pg.locator("#mirrors3d-pad [data-dir='N'], .mirrors3d-pad [data-dir='N']").count():
            b = pg.locator("#mirrors3d-pad [data-dir='N'], .mirrors3d-pad [data-dir='N']").first.bounding_box()
            if b and b["width"]:
                pg.mouse.move(b["x"] + b["width"] / 2, b["y"] + b["height"] / 2); pg.mouse.down(); w.wait(700)
                lk1 = look(); pg.mouse.move(b["x"] - 200, b["y"] - 200, steps=5); w.wait(500); lk2 = look(); pg.mouse.up(); w.wait(600)
                check(lk1["by"] == "pad" and look()["lift"] < 0.1, "a pad button held lifts the candle; slid off, it comes down", (lk1, lk2, look()))
        # D) Shift + arrow, then blur
        pg.keyboard.down("Shift"); pg.keyboard.down("ArrowUp"); w.wait(700); lk1 = look()
        js("window.dispatchEvent(new Event('blur'))"); w.wait(900); lk2 = look()
        pg.keyboard.up("ArrowUp"); pg.keyboard.up("Shift"); w.wait(300)
        check(lk1["by"] == "key" and lk2["lift"] < 0.05, "Shift with an arrow lifts the candle; a blur lowers it", (lk1, lk2))
        # E) steps queued fast (five arrow presses in a burst): he walks them all, in order, and never one by himself later
        js(M + ".toGate()"); w.wait(600); js("document.getElementById('mirrors3d-stage').focus()")
        route = js(M + ".route")
        js(BURST, [ARROW[d] for d in route[:5]])
        w.wait(4500)
        n = js(M + ".paces()"); ps = js(M + ".pos()")
        print("  burst of five: paces", n, "at", ps)
        check(n == 5 and ps == js(M + ".routeBays")[n], "a burst of five arrow keys: five paces, in the order pressed, all on the route", (n, ps))
        w.wait(2000); check(js(M + ".paces()") == n, "and he takes no pace by himself afterwards", js(M + ".paces()"))
        # E2) a key held down (auto-repeat): he walks while it is held and stops at once (one pace more at most) when it is let go
        js(M + ".toGate()"); w.wait(600)
        js("""(() => { const s = document.getElementById('mirrors3d-stage'); let n = 0; const t = setInterval(() => { s.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', repeat: n > 0, bubbles: true })); if (++n > 30) { clearInterval(t); window.__rel = window.__mirrors.paces(); } }, 33); window.__rel = null; })()""")
        for _ in range(100):
            if js("window.__rel") is not None: break
            w.wait(100)
        n_rel = js("window.__rel"); w.wait(2500); n_end = js(M + ".paces()")
        print("  held key: paces when let go", n_rel, "then", n_end)
        check(n_end - n_rel <= 1, "a held key: at most one pace after it is let go", (n_rel, n_end))
        # E3) keys pressed on the way into the axis beat are not walked after it
        js(M + ".toGate()"); w.wait(400)
        for d in route[:9]: js(M + ".step('%s')" % d)
        w.wait(300); js("document.getElementById('mirrors3d-stage').focus()")
        if not js(M + ".axis()"):
            js(BURST, [ARROW[route[9]], ARROW[route[10]], ARROW[route[11]]])
            w.wait(800); n_ax = js(M + ".paces()"); w.wait(7500); n_after = js(M + ".paces()")
            print("  into the axis: paces", n_ax, "after the beat", n_after)
            check(js(M + ".axis()") and n_after == n_ax, "the keys pressed on the way to the axis are let go with the beat", (n_ax, n_after))
        # E4) a key that meets glass lets the rest of the burst go (the plan she typed is broken)
        js(M + ".toGate()"); w.wait(600)
        rb = js(M + ".routeBays")
        print("  route start:", route[:3], rb[:4], "edge [1,2]-[1,3]:", js(M + ".edge([1,2],[1,3])"))
        if rb[2] == [1, 2] and js(M + ".edge([1,2],[1,3])") == "glass" and not RM:   # (with reduced motion every key is a step at once: nothing waits)
            js(BURST, [ARROW[d] for d in (route[0], route[1], "S", route[2])])
            w.wait(3500)
            print("  burst with a bump: paces", js(M + ".paces()"), "at", js(M + ".pos()"))
            check(js(M + ".paces()") == 2, "a burst whose third key meets glass: the key after it is let go", (js(M + ".paces()"), js(M + ".pos()")))
        # F) the fold of the little plan: across the axis, the button pressed twice, mid-walk, closed and reopened mid-fold
        js(M + ".toGate()"); w.wait(400)
        for d in route[:10]: js(M + ".step('%s')" % d)
        w.wait(500)
        check(js(M + ".axis()"), "across the axis", js(M + ".pos()"))
        js(M + ".settle()"); w.wait(300)
        r1 = js(M + ".fold()"); r2 = js(M + ".fold()"); w.wait(300)
        if not RM: check(r1 and not r2, "the fold cannot be started twice at once", (r1, r2))   # (with reduced motion it folds at once)
        w.wait(1800); check(js(M + ".world().folded"), "the fold lands", js(M + ".world()"))
        js(M + ".fold()"); w.wait(300)
        js("window.closeHallOfMirrorsModal()"); w.wait(500); js("window.STAGE_OPENERS[46]()"); w.wait(2500)
        nf = js("document.querySelectorAll('#modal-hall-of-mirrors .mirrors-plan-fold').length")
        check(nf == 0 and not js(M + ".world().folded"), "closed and reopened mid-fold: no half-turned flap is left on the plan", (nf, js(M + ".world()")))
        w.wait(1500); nf = js("document.querySelectorAll('#modal-hall-of-mirrors .mirrors-plan-fold, #modal-hall-of-mirrors .mirrors-plan-ghost').length")
        check(nf == 0, "nor does one come back a moment later", nf)
        b = js("(() => { const b = document.getElementById('btn-mirrors-fold'); return b ? { hidden: b.hidden, disabled: b.disabled } : null; })()")
        print("  fold button after reopen:", b)
        w.shot("after")
        errs = R.js_errors(w); print("  errors:", len(errs)); [print("   ", e) for e in errs[:8]]
        if errs: fails.append(tag + " console errors")
        w.close()
print("FAILS:", fails)
