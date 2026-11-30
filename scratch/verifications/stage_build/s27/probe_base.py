"""S27 gesture: a first look at the room as it is, at both sizes, in its three parts (no gesture yet). Args: OUT [PORT 8908]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8908
H.serve(PORT, [])
SEEN = {"order_kaleidoscope_lantern_howto": "seen", "order_kaleidoscope_lantern_cine_intro": "seen", "order_sheet_seal_45": "true", "order_stage_pause_skipped_47": "true"}
with sync_playwright() as p:
    for tag, (vw, vh) in {"mac": (1440, 900), "phone": (390, 844)}.items():
        w = H.stage_walk(p, os.path.join(OUT, "base_" + tag), H.stage_state("s23", "s24", "s25", "s26", extra=SEEN), PORT, vw, vh)
        w.open(); js = w.js
        js("window.STAGE_OPENERS[47]()"); w.wait(4500)
        print(tag, "open", js("getComputedStyle(document.getElementById('modal-kaleidoscope-lantern')).display"), js("window.__lantern.state()"))
        print(" stage rect", js("(() => { const r = document.getElementById('lantern3d-stage').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()"))
        print(" StageFrame.sound", js("typeof (window.StageFrame && window.StageFrame.sound)"))
        w.shot("part1")
        for d in (-1, 1, -1): js("window.__lantern.rock(%d)" % d)
        js("window.__lantern.lift()"); w.wait(3500); w.shot("part2")
        js("window.__lantern.setRing(0)"); w.wait(1500); js("window.__lantern.rest()"); w.wait(3500); w.shot("part3")
        print(" errors", w.errors[:5])
        w.close()
