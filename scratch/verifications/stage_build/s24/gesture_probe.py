"""S24 gesture probe: THE HAUL (press and hold) with real pointer events, on Mac 1440x900 and phone 390x844 (touch).
The ghost hand, a short press (one tooth), a long hold on each leg of the hand-line, the hold on a sandbag (let go halfway, haul again),
an ingot, the win by holds alone. Screenshots of every step. Args: OUT [VIEWS mac,phone] [PORT 8905]. Env: S24_CALM=1 (reduced motion)."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]
VIEWS = (sys.argv[2] if len(sys.argv) > 2 else "mac,phone").split(",")
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8905
H.serve(PORT, [])
SIZES = {"mac": (1440, 900), "phone": (390, 844)}
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)

with sync_playwright() as p:
    for tag in VIEWS:
        vw, vh = SIZES[tag]
        print("==", tag)
        extra = {"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen", "order_fly_tower_calm": "false" if os.environ.get("S24_CLOCK") else "true"}
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", extra=extra), PORT, vw, vh)
        if os.environ.get("S24_CALM"): w.page.emulate_media(reduced_motion="reduce")
        w.open()
        js = w.js; pg = w.page
        touch = tag == "phone"
        cdp = w.ctx.new_cdp_session(pg) if touch else None
        def down(x, y):
            if touch: cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
            else: pg.mouse.move(x, y); pg.mouse.down()
        def up():
            if touch: cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            else: pg.mouse.up()
        shot = lambda name: pg.screenshot(path=os.path.join(w.out, name + ".png"))
        st = lambda: js("window.__flytower.state()")
        hl = lambda: js("window.__flytower.haul()")
        leg = lambda d: js("d => { const a = window.__flytower.lineAt(d); return window.__flytower.screenOf(a[0], a[1], a[2]); }", d)
        wat = lambda k: js("k => { const a = window.__flytower.weightAt(k); return a && window.__flytower.screenOf(a[0], a[1], a[2]); }", k)
        def hold_until(x, y, cond, limit=12000, step=80):
            down(x, y); t = 0
            while t < limit and not js(cond): w.wait(step); t += step
            up(); return t
        js("window.STAGE_OPENERS[44]()"); w.wait(9000)
        h = hl()
        check(h["seen"] is None and h["ghost"], "the ghost hand shows on the hand-line before she has hauled", h)
        shot("01_ghost_line"); w.wait(1500); shot("02_ghost_line_b")
        L, R = leg(-1), leg(1)
        print("  legs on screen:", L, R, "apart", R[0] - L[0], "px")
        if not touch:
            pg.mouse.move(L[0], L[1] - 60); w.wait(400); shot("03_hover_leg"); pg.mouse.move(L[0] - 200, L[1] - 60)
        fps = js("async () => { let n = 0; const t0 = performance.now(); await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 > 2500) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }); return Math.round(n / 2.5); }")
        print("  frames a second:", fps, js("window.__flytower.world().calls"))
        # a short press: one tooth, and the clock starts
        down(L[0], L[1] - 40); w.wait(70); up(); w.wait(300)
        s = st(); check(s["rest"] == 63 and s["started"], "a short press on the back leg is one tooth (64 -> 63)", s)
        # a long hold on the back leg: the rope runs while she holds
        down(L[0], L[1] - 40); w.wait(900); shot("04_hauling_back"); a = st()["rest"]; print("  sound while holding:", hl()); w.wait(700); shot("05_hauling_back_b"); b = st()["rest"]
        up(); w.wait(250); c1 = st()["rest"]; w.wait(700); c2 = st()["rest"]
        check(a < 63 and b < a, "holding hauls tooth after tooth (%s, then %s)" % (a, b))
        check(c1 == c2 and abs(c1 - b) <= 3, "letting go stops it at once: the pawl holds (%s stays %s)" % (c1, c2))
        check(hl()["seen"] in ("line", "seen") and not hl()["ghost"], "she has hauled by herself: the ghost hand is gone", hl())
        shot("06_released")
        # the other leg hauls on; the band beside the rope answers too (20 px off)
        down(R[0] + 20, R[1] + 30); w.wait(800); up(); w.wait(200)
        d = st()["rest"]; check(d > c2, "the other leg hauls the other way (%s -> %s), 20 px beside the rope" % (c2, d))
        # down to the mark by holds and taps
        hold_until(L[0], L[1], "window.__flytower.state().rest <= 42")
        w.wait(200)
        for _ in range(12):
            r = st()["rest"]
            if r == 38: break
            x = L if r > 38 else R
            down(x[0], x[1]); w.wait(60); up(); w.wait(160)
        check(st()["rest"] == 38, "taps bring it home to the mark", st())
        for _ in range(40):
            if st()["brakeOff"]: break
            w.wait(250)
        check(st()["brakeOff"], "the bob settles and the brake lets go")
        w.wait(6500); shot("07_weigh_ghost")
        h = hl(); check(h["ghost"], "the ghost hand shows on a sandbag in Part II", h)
        # a sandbag: let go halfway, it hangs; haul again, it lands
        sk = wat("s"); print("  sandbag on screen:", sk)
        down(sk[0], sk[1]); w.wait(520); up(); w.wait(350)
        h = hl(); s = st()
        check(h["hoist"] and 0.1 < h["hoist"]["u"] < 1 and not h["hoist"]["hold"] and s["sum"] == 0, "let go halfway: the sandbag hangs on the ratchet, nothing in the cradle yet", h)
        shot("08_sack_hangs"); w.wait(900); u1 = hl()["hoist"]["u"]
        check(abs(u1 - h["hoist"]["u"]) < 0.001, "it does not slip while it hangs")
        sk = wat("s"); print("  hanging sandbag on screen:", sk)
        down(sk[0], sk[1]); w.wait(250); shot("09_sack_hauling"); up()
        hold_until(*wat("s"), "window.__flytower.state().sum >= 3")
        w.wait(500); s = st(); check(s["sum"] == 3 and hl()["hoist"] is None, "hauled home: III in the cradle", s)
        shot("10_sack_in")
        for k in ("s", "s"):
            pt = wat(k); hold_until(pt[0], pt[1], "window.__flytower.haul().hoist === null && window.__flytower.state().sum % 3 === 0 && window.__flytower.state().sum >= 6" if k else "")
            w.wait(350)
        w.wait(300); s = st(); check(s["sum"] == 9, "three sandbags by holds: IX", s)
        it = wat("i"); print("  ingot on screen:", it)
        down(it[0], it[1]); w.wait(600); shot("11_ingot_hauling"); up(); w.wait(200)
        t = hold_until(*wat("i"), "window.__flytower.state().sum >= 14")
        w.wait(1500); s = st()
        check(s["done"] and s["load"].count("s") == 3 and s["load"].count("i") == 1, "the ingot comes home by a hold: XIV, the curtain rises", s)
        check(hl()["seen"] == "seen", "the gesture is marked as known", hl())
        shot("12_won"); w.wait(2500); shot("13_rising"); print("  fragment svg:", js("(s => [s.childNodes.length, s.querySelector('image') && s.querySelector('image').getAttribute('href'), s.getBoundingClientRect().width])(document.getElementById('fly-fragment-svg'))")); w.wait(3200); shot("14_slot")
        if tag == "mac" and not os.environ.get("S24_CALM"):
            w.wait(8500); shot("15_film_slot")
            shot("15_film_slot")
        print(tag, "errors:", w.errors[:6])
        check(not [e for e in w.errors if "404" not in e], "no page or console errors", w.errors[:4])
        w.close()
print("FAILS:", fails)
