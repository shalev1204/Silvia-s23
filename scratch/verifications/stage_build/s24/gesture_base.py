"""S24 gesture work: baseline screenshots of the room (level and weigh parts) on Mac and phone. Args: OUT [PORT 8905]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8905
H.serve(PORT, [])
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        extra = {"order_fly_tower_howto": "seen", "order_fly_tower_cine_intro": "seen", "order_fly_tower_calm": "true"}
        w = H.stage_walk(p, os.path.join(OUT, tag), H.stage_state("s23", extra=extra), PORT, vw, vh)
        w.open(); w.js("window.STAGE_OPENERS[44]()"); w.wait(5000)
        w.page.screenshot(path=os.path.join(w.out, "base_level.png"))
        print(tag, "canvas", w.js("(r => [r.left, r.top, r.width, r.height])(document.getElementById('fly3d-canvas').getBoundingClientRect())"))
        for name, pt in {"wheel": [1.45, 1.05, 2.5], "drum": [0.95, 6.02, 1.25], "pivot": [0, 6.05, 1.25], "floor0": [0, 0, 2], "floor1": [1, 0, 2]}.items():
            print("  ", name, w.js("p => window.__flytower.screenOf(p[0], p[1], p[2])", pt))
        w.js("window.__flytower.level(38)"); w.js("window.__flytower.advance(4)"); w.wait(4000)
        w.page.screenshot(path=os.path.join(w.out, "base_weigh.png"))
        for name, pt in {"cradle": [-4.1, 1.3, 1.0], "sack": [-2.95, 0.2, 2.25], "ingot": [-1.6, 0.3, 2.75], "floor0": [-3, 0, 2], "floor1": [-2, 0, 2]}.items():
            print("  ", name, w.js("p => window.__flytower.screenOf(p[0], p[1], p[2])", pt))
        print(tag, "errors", w.errors[:5])
        w.close()
