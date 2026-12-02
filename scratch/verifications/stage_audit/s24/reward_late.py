"""S24 audit: the reward right after a win, early and late (do its blocks fill, and what is the box in the left column?). Args: OUT [PORT]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8873
H.serve(PORT, [])
SEEN = {"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen", "order_fly_tower_calm": "true"}
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", extra=SEEN), PORT, vw, vh)
        if tag == "mac": w.page.emulate_media(reduced_motion="reduce")   # no closing film: straight to the reward
        w.open(); js = w.js
        js("window.STAGE_OPENERS[44]()"); w.wait(2500)
        js("window.__flytower.level(38)"); js("window.__flytower.advance(8)")
        for k in "sssi": js("window.__flytower.add('%s')" % k); w.wait(300)
        if tag == "phone":
            for _ in range(60):
                if not js("window.__flytower.cine()") and js("window.__flytower.state().done"): break
                js("window.__flytower.skipCine()"); w.wait(500)
        for _ in range(30):
            if js("window.__flytower.rewardOpen()"): break
            w.wait(500)
        w.wait(1500); w.page.screenshot(path=os.path.join(w.out, "reward_early.png"))
        w.wait(9000); w.page.screenshot(path=os.path.join(w.out, "reward_late.png"))
        print(tag, js("[...document.querySelectorAll('.fly-reward *')].filter(e => e.children.length === 0 && e.textContent.trim()).map(e => e.textContent.trim().slice(0, 50)).join(' | ')")[:1500])
        print(" left box:", js("(() => { const b = document.querySelector('.fly-reward .egc, .fly-reward [class*=glyph]'); return b ? b.outerHTML.slice(0, 400) : 'none'; })()"))
        print(" errors", w.errors[:4])
        w.close()
