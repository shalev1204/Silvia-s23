"""S24 gesture work: the old ways on the scene still answer after THE HAUL went in. Dragging the levelling wheel round, a click on a
weight in the cradle (takes it out), a press on a weight while the brake is on (refused). Args: OUT [PORT 8905]."""
import math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8905
H.serve(PORT, [])
fails = []
def check(ok, what, extra=""):
    print(("  ok  " if ok else "  FAIL ") + what + ("" if ok else "  " + str(extra)[:300]))
    if not ok: fails.append(what)
with sync_playwright() as p:
    extra = {"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen", "order_fly_tower_calm": "true"}
    w = H.stage_walk(p, OUT, H.stage_state("s23", extra=extra), PORT, 1440, 900)
    w.open(); js = w.js; pg = w.page
    js("window.STAGE_OPENERS[44]()"); w.wait(4500)
    st = lambda: js("window.__flytower.state()")
    c = js("(() => { const a = window.__flytower.wheelAt(); return window.__flytower.screenOf(a[0], a[1], a[2]); })()")
    e = js("(() => { const a = window.__flytower.wheelAt(); return window.__flytower.screenOf(a[0] + 0.42, a[1], a[2]); })()")
    R = max(8, 0.7 * math.hypot(e[0] - c[0], e[1] - c[1]))
    pg.mouse.move(c[0], c[1] - R); pg.mouse.down()
    for k in range(1, 13):
        a = -math.pi / 2 + k * math.pi / 24
        pg.mouse.move(c[0] + R * math.cos(a), c[1] + R * math.sin(a)); w.wait(40)
    pg.mouse.up(); w.wait(300)
    s = st(); check(s["rest"] > 64 and s["started"] and js("window.__flytower.haul().seen") is None, "dragging the wheel round still turns the arc (64 -> %s), and it is not the haul" % s["rest"], s)
    sk = js("(() => { const a = window.__flytower.weightAt('s'); return window.__flytower.screenOf(a[0], a[1], a[2]); })()")
    js("window.__flytower.level(38)"); js("window.__flytower.advance(4)"); w.wait(3500)
    js("window.__flytower.add('s')"); js("window.__flytower.add('i')"); w.wait(1200)
    check(st()["sum"] == 8, "the buttons' way of loading still works", st())
    # a click on the ingot in the cradle takes it out
    pos = js("(() => { const g = window.__flytower.gfx(); const wv = g.weights.find((x) => x.kind === 'i' && x.slot >= 0); const p = wv.g.position; return window.__flytower.screenOf(p.x, p.y + 0.07, p.z); })()")
    pg.mouse.move(pos[0], pos[1]); w.wait(200); pg.screenshot(path=os.path.join(OUT, "old_takeout_hover.png")); pg.mouse.down(); w.wait(60); pg.mouse.up(); w.wait(900)
    check(st()["sum"] == 3 and st()["load"] == ["s"], "a click on a weight in the cradle still takes it out", st())
    # a jolt: the brake is on again; a press on a floor weight is refused with the old words
    js("window.__flytower.level(50)"); w.wait(300)
    sk = js("(() => { const a = window.__flytower.weightAt('s'); return window.__flytower.screenOf(a[0], a[1], a[2]); })()")
    pg.mouse.move(sk[0], sk[1]); pg.mouse.down(); w.wait(500); pg.mouse.up(); w.wait(200)
    check(st()["sum"] == 3 and js("window.__flytower.haul().hoist") is None and "brake" in js("document.getElementById('fly-weigh-feedback').textContent"), "with the brake on no weight leaves the floor", js("document.getElementById('fly-weigh-feedback').textContent"))
    print("errors:", w.errors[:5]); check(not w.errors, "no errors", w.errors[:3])
    w.close()
print("FAILS:", fails)
