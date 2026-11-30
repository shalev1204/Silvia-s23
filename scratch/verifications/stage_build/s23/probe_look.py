"""S23 gesture probe 0: how the room looks today on both sizes (the films and the How to play out of the way). Args: OUT [PORT 8904]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8904
H.serve(PORT, [])
SEEN = {"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen"}
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        w = H.stage_walk(p, os.path.join(OUT, "look_" + tag), H.stage_state(extra={**SEEN, "order_orchestra_heard": "true"}), PORT, vw, vh)
        w.open(); w.js("window.STAGE_OPENERS[43]()"); w.wait(4500)
        w.shot("room")
        print(tag, w.js("(() => { const r = document.getElementById('orchestra3d-stage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()"))
        print(" errors", [e for e in w.errors][:8])
        w.close()
