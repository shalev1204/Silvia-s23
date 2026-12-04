"""S28 robustness sweep (04-12-2026): the carried piece, sampled every animation frame (screen position and lean), with the mouse on a
Mac and a finger on a phone, at real fps, SOFT=1 (software GL) and THROTTLE=4; then the sequences that could leave her hand stuck:
Escape mid-carry, a cancelled touch, a second finger, the mouse let go outside the window, close and reopen mid-carry, a resize
mid-carry, How to play opened over a piece in her hand, a tap-lifted piece and Escape, blur. Args: OUT [PORT 9012] [VIEWS mac,phone]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "s26"))
import robust_common as R  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 9012
VIEWS = (sys.argv[3] if len(sys.argv) > 3 else "mac,phone").split(",")
SOFT = bool(os.environ.get("SOFT")); THR = float(os.environ.get("THROTTLE", "1")); RM = bool(os.environ.get("RM"))
R.H.serve(PORT, [])
M = "window.__mirrorstage"; K = "order_mirror_stage_"
RELICS = json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])
SAMPLE = "(() => { const m = window.__mirrorstage, h = m.heldAt(); if (!h) return null; const s = m.screenOf(h.pos[0], h.pos[1], h.pos[2]); return [s[0], s[1], h.tilt[0] * 100, h.tilt[1] * 100]; })()"
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = (1440, 900) if tag == "mac" else (390, 844); touch = tag == "phone"
        print("==", tag, "SOFT" if SOFT else "", "thr", THR, "RM" if RM else "")
        st = R.H.stage_state("s23", "s24", "s25", "s26", "s27", extra={K + "howto": "seen", K + "cine_intro": "seen", "order_inventory_relics": RELICS})
        w = R.walk(p, os.path.join(OUT, tag + ("_soft" if SOFT else "") + ("_rm" if RM else "")), st, PORT, vw, vh, soft=SOFT, touch=touch, throttle=THR, reduced=RM)
        w.open(); js = w.js; pg = w.page
        js("window.STAGE_OPENERS[48]()"); w.wait(15000 if SOFT else 3500)
        hand = lambda: js(M + ".hand()")
        def down(x, y):
            if touch: R.touch_ev(w, "touchStart", [(x, y)])
            else: pg.mouse.move(x, y); pg.mouse.down()
        def move(x, y, steps=1):
            if touch: R.touch_ev(w, "touchMove", [(x, y)])
            else: pg.mouse.move(x, y, steps=steps)
        def up(x=None, y=None):
            if touch: R.touch_ev(w, "touchEnd", [])
            else:
                if x is not None: pg.mouse.move(x, y)
                pg.mouse.up()
        def path(a, b, n=30, ms=16):
            for k in range(1, n + 1): move(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); pg.wait_for_timeout(ms)
        nxt = lambda: js(M + ".next()")
        # A) smoothness: carry the right piece to its gap along a wandering path, sampled every frame
        i = nxt(); a = js(M + f".grabAt({i})"); b = js(M + f".gapAt({i})")
        R.sample_start(w, SAMPLE)
        down(*a); pg.wait_for_timeout(250)
        mid = [(a[0] * 0.5 + b[0] * 0.5 + 120, a[1] * 0.6 + b[1] * 0.4), (a[0] * 0.3 + b[0] * 0.7 - 90, a[1] * 0.3 + b[1] * 0.7), (b[0], b[1] + (58 if touch else 0))]
        prev = a
        for q in mid: path(prev, q); prev = q; pg.wait_for_timeout(120)
        pg.wait_for_timeout(500)
        s = R.sample_stop(w)
        tilts = [r[1][2:] for r in s["rows"]]
        print(f"  carry: frames={s['frames']} fps={s['fps']} maxgap={s['maxgap']}ms reversals={s['rev']} jumps={s['jumps']} tilt range x[{min(t[0] for t in tilts):.0f},{max(t[0] for t in tilts):.0f}] y[{min(t[1] for t in tilts):.0f},{max(t[1] for t in tilts):.0f}]")
        json.dump(s["rows"], open(os.path.join(w.out, "carry.json"), "w"))
        w.shot("A_over_gap")
        up(); w.wait(1800)
        for _ in range(40):   # (a slow software render: let the setting run to its end before judging)
            if not js(M + ".state().busy"): break
            pg.wait_for_timeout(500)
        check(js(M + ".state().set") == i + 1 and hand()["held"] == -1, "A: the carried piece sets", (js(M + ".state()"), hand()))
        if os.environ.get("ONLY_A"):
            errs = R.js_errors(w); print("  errors:", len(errs)); w.close(); continue
        # B) Escape mid-carry
        i = nxt(); a = js(M + f".grabAt({i})"); down(*a); w.wait(200); path(a, (a[0] + 60, a[1] - 120), 10)
        check(hand()["held"] == i, "B: carrying", hand())
        pg.keyboard.press("Escape"); w.wait(300)
        up(); w.wait(900)
        check(hand()["held"] == -1 and js("document.getElementById('modal-mirror-stage').style.display") != "none", "B: Escape puts the piece back, the stage stays open", hand())
        # C) a cancelled touch / pointercancel mid-carry, then a fresh grab works
        a = js(M + f".grabAt({i})"); down(*a); w.wait(200); path(a, (a[0] + 40, a[1] - 80), 6)
        if touch: R.touch_ev(w, "touchCancel", [])
        else: js("document.getElementById('mstage3d-canvas').dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, pointerType: 'mouse', bubbles: true }))"); pg.mouse.up()
        w.wait(900)
        check(hand()["held"] == -1, "C: a cancelled pointer puts the piece back", hand())
        # D) a second finger while carrying (phone) / the mouse let go outside the window (Mac)
        a = js(M + f".grabAt({i})"); down(*a); w.wait(200); path(a, (a[0] + 30, a[1] - 90), 6)
        if touch:
            R.touch_ev(w, "touchStart", [(a[0] + 30, a[1] - 90), (40, 300)]); w.wait(100)
            R.touch_ev(w, "touchMove", [(a[0] + 40, a[1] - 100), (60, 320)]); w.wait(100)
            R.touch_ev(w, "touchEnd", [(60, 320)]); w.wait(100); R.touch_ev(w, "touchEnd", []); w.wait(900)
        else:
            pg.mouse.move(vw + 40, -30, steps=8); w.wait(100); pg.mouse.up(); w.wait(200); pg.mouse.move(vw / 2, vh / 2, steps=5); w.wait(900)
        check(hand()["held"] == -1, "D: " + ("two fingers then lifted" if touch else "let go outside the window") + ": her hand is empty", hand())
        # E) close and reopen mid-carry; the hand works after
        a = js(M + f".grabAt({i})"); down(*a); w.wait(200); path(a, (a[0] + 30, a[1] - 90), 6)
        js("window.closeMirrorStageModal ? window.closeMirrorStageModal() : document.querySelector('#modal-mirror-stage .chasm3d-close, #btn-mstage-close').click()"); w.wait(500)
        up(); w.wait(400)
        js("window.STAGE_OPENERS[48]()"); w.wait(2500)
        check(hand()["held"] == -1, "E: reopened with an empty hand", hand())
        a = js(M + f".grabAt({i})"); b = js(M + f".gapAt({i})"); down(*a); w.wait(200); path(a, (b[0], b[1] + (58 if touch else 0)), 20); w.wait(300)
        check(hand()["held"] == i, "E: after reopening a piece can be taken up", hand())
        # F) resize mid-carry, then drop on the gap as it is now
        pg.set_viewport_size({"width": vh, "height": vw} if touch else {"width": 1100, "height": 760}); w.wait(700)
        b = js(M + f".gapAt({i})"); move(b[0], b[1] + (58 if touch else 0)); w.wait(400)
        w.shot("F_resized_carry")
        up(); w.wait(1800)
        check(js(M + ".state().set") == i + 1, "F: a resize mid-carry, and the piece still sets on its gap", (js(M + ".state()"), hand()))
        pg.set_viewport_size({"width": vw, "height": vh}); w.wait(800)
        # G) How to play opened (keyboard) with a piece in her hand
        i = nxt(); a = js(M + f".grabAt({i})"); down(*a); w.wait(200); path(a, (a[0] + 30, a[1] - 90), 6)
        js("(() => { const b = document.getElementById('btn-mstage-howto'); if (b) b.click(); })()"); w.wait(500)
        up(); w.wait(600)
        howto = js("(() => { const h = document.querySelector('#modal-mirror-stage .chasm3d-howto'); return !!h && !h.hidden; })()")
        print("  G: howto open:", howto, "hand:", hand())
        w.shot("G_howto_over_carry")
        js("(() => { const b = document.querySelector('#modal-mirror-stage [id$=howto-skip]'); if (b) b.click(); })()"); w.wait(600)
        check(hand()["held"] == -1 or not hand()["sticky"], "G: after How to play her hand is not left holding a piece", hand())
        a = js(M + f".grabAt({i})"); down(*a); w.wait(120); up(); w.wait(400)
        check(hand()["held"] == i and hand()["sticky"], "G: a tap still lifts a piece after How to play", hand())
        # H) the tap-lifted piece, then Escape; then blur with one in hand
        pg.keyboard.press("Escape"); w.wait(900)
        check(hand()["held"] == -1 and js("document.getElementById('modal-mirror-stage').style.display") != "none", "H: Escape lets a tap-lifted piece go back", hand())
        a = js(M + f".grabAt({i})"); down(*a); w.wait(200); path(a, (a[0] + 30, a[1] - 90), 6)
        js("window.dispatchEvent(new Event('blur'))"); w.wait(300); up(); w.wait(900)
        check(hand()["held"] == -1, "H: blur mid-carry, and the hand is empty after", hand())
        b = js(M + f".gapAt({i})")
        a = js(M + f".grabAt({i})"); down(*a); w.wait(200); path(a, (b[0], b[1] + (58 if touch else 0)), 20); w.wait(300); up(); w.wait(1800)
        check(js(M + ".state().set") == i + 1, "H: and a piece still sets after all that", js(M + ".state()"))
        errs = R.js_errors(w); print("  errors:", len(errs)); [print("   ", e) for e in errs[:8]]
        if errs: fails.append(tag + " console errors")
        w.close()
print("FAILS:", fails)
