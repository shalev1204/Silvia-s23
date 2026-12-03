"""S24 audit (02-12-2026): does a sandbag go into the cradle (button, API, drag)? Args: OUT [PORT]."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8894
H.serve(PORT, [])
with sync_playwright() as p:
    ex = {"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen", "order_fly_tower_gesture_seen": "seen", "order_sheet_seal_44": "true"}
    w = H.stage_walk(p, OUT, H.stage_state("s23", extra=ex), PORT, 1440, 900); w.open(); js = w.js
    js("window.STAGE_OPENERS[44]()"); w.wait(4000)
    st = lambda: js("(() => { const s = window.__flytower.state(); return {load: s.load, sum: s.sum, brakeOff: s.brakeOff, slam: s.slam, part: s.part}; })()")
    fb = lambda: js("document.getElementById('fly-weigh-feedback').textContent")
    js("document.getElementById('btn-fly-calm').click()"); w.wait(300)
    js("window.__flytower.level(38)"); js("window.__flytower.advance(5)"); w.wait(500)
    print("levelled", st())
    js("document.getElementById('btn-fly-sack').click()"); w.wait(600); print("sack button", st(), fb())
    js("document.getElementById('btn-fly-ingot').click()"); w.wait(600); print("ingot button", st(), fb())
    print("api add s", js("window.__flytower.add('s')"), st())
    print("sack btn", js("(() => { const b = document.getElementById('btn-fly-sack'); return [b.disabled, b.hidden, b.textContent.trim(), b.getAttribute('data-kind')]; })()"))
    print("listeners", js("document.getElementById('btn-fly-sack').outerHTML.slice(0, 300)"))
    w.page.screenshot(path=os.path.join(OUT, "sack.png")); w.b.close()
