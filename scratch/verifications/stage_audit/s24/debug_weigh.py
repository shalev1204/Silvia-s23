"""S24 audit: Part II step by step (press and hold a sandbag, the buttons, the chips), checking the 3D cradle against the state. Args: OUT [PORT]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8872
H.serve(PORT, [])
SEEN = {"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen", "order_fly_tower_calm": "true"}
with sync_playwright() as p:
    w = H.stage_walk(p, OUT, H.stage_state("s23", extra=SEEN), PORT)
    w.open(); js = w.js
    st = lambda: js("(() => { const s = window.__flytower.state(), g = window.__flytower.world(); return [s.load.join(''), s.sum, g.inCradle, s.brakeOff, JSON.stringify(window.__flytower.haul().hoist)]; })()")
    js("window.STAGE_OPENERS[44]()"); w.wait(2500)
    js("window.__flytower.level(38)"); js("window.__flytower.advance(4)"); w.wait(2500)
    print("brake off", st())
    btn = lambda i: js("(() => { const b = document.getElementById('%s'); return [b.disabled, b.hidden, getComputedStyle(b).display, b.getBoundingClientRect().top|0]; })()" % i)
    print("sack btn", btn("btn-fly-sack"), "ingot btn", btn("btn-fly-ingot"))
    sp = js("(() => { const a = window.__flytower.weightAt('s'); return window.__flytower.screenOf(a[0], a[1], a[2]); })()")
    w.page.mouse.move(sp[0], sp[1]); w.wait(300); w.page.mouse.down(); w.wait(1800); w.page.mouse.up(); w.wait(700)
    print("after hold on a sandbag", st())
    js("document.getElementById('btn-fly-sack').click()"); w.wait(700); print("sack button", st())
    for _ in range(3): js("document.getElementById('btn-fly-ingot').click()"); w.wait(500)
    print("3 ingots", st(), js("document.getElementById('fly-weigh-feedback').textContent"))
    w.page.screenshot(path=os.path.join(OUT, "over.png"))
    js("document.querySelectorAll('#fly-load .fly-chip.is-ingot')[0].click()"); w.wait(600); print("chip out", st())
    js("document.querySelectorAll('#fly-load .fly-chip.is-ingot')[0].click()"); w.wait(600); print("chip out", st())
    js("document.getElementById('btn-fly-sack').click()"); w.wait(700); print("sack", st())
    w.page.screenshot(path=os.path.join(OUT, "almost.png"))
    print("sack btn", btn("btn-fly-sack"))
    js("document.getElementById('btn-fly-sack').click()"); w.wait(1200); print("sack", st(), js("window.__flytower.state().done"))
    print("errors", w.errors[:5])
    w.close()
