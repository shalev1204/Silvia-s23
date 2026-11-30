"""S23 gesture probe 3: is the crank whole on the scene on other shapes of screen, before the win and after? Args: OUT [PORT 8904]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8904
H.serve(PORT, [])
SEEN = {"order_orchestra_howto": "seen", "order_orchestra_cine_intro": "seen", "order_orchestra_heard": "true"}
BOX = "(() => { const s = document.getElementById('orchestra3d-stage').getBoundingClientRect(), c = window.__orchestra.crank(); return c && { asp: +(s.width / s.height).toFixed(3), tall: c.tall, left: Math.round(c.x - c.r - s.left), right: Math.round(s.right - c.x - c.r), top: Math.round(c.y - c.r - s.top), bottom: Math.round(s.bottom - c.y - c.r), r: Math.round(c.r) }; })()"
with sync_playwright() as p:
    for tag, (vw, vh) in {"phone390": (390, 844), "phone430": (430, 932), "phone360": (360, 740), "ipad_p": (820, 1180), "ipad_l": (1180, 820), "narrow": (1000, 800), "wide": (1728, 1000), "land": (844, 390), "mac": (1440, 900)}.items():
        if len(sys.argv) > 3 and tag not in sys.argv[3].split(","): continue
        for won in (False, True):
            st = H.stage_state(*(["s23"] if won else []), extra=SEEN)
            w = H.stage_walk(p, os.path.join(OUT, "sizes"), st, PORT, vw, vh)
            w.open(); w.js("window.STAGE_OPENERS[43]()"); w.wait(4200)
            b = w.js(BOX)
            ok = b and min(b["left"], b["right"], b["top"], b["bottom"]) >= 0
            print(("  ok  " if ok else "  CUT ") + tag + (" won" if won else " play"), b, [e for e in w.errors][:3])
            w.page.screenshot(path=os.path.join(w.out, tag + ("_won" if won else "_play") + ".png"))
            w.close()
