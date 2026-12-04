"""S28 (04-12-2026): the first frames after a piece is taken up on a Mac, where the side panel falls away. Samples, every frame, the
canvas rectangle and where the held piece is drawn (its projected point), to tell a real jump of the piece from a sampling artefact.
Args: OUT [PORT 9018]."""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "s26"))
import robust_common as R  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 9018
R.H.serve(PORT, [])
M = "window.__mirrorstage"; K = "order_mirror_stage_"
RELICS = json.dumps(["mirror_fragment_%d" % i for i in range(1, 9)])
with sync_playwright() as p:
    st = R.H.stage_state("s23", "s24", "s25", "s26", "s27", extra={K + "howto": "seen", K + "cine_intro": "seen", "order_inventory_relics": RELICS})
    w = R.walk(p, os.path.join(OUT, "grab"), st, PORT, 1440, 900, soft=bool(os.environ.get("SOFT")))
    w.open(); js = w.js; pg = w.page
    js("window.STAGE_OPENERS[48]()"); w.wait(3500)
    a = js(M + ".grabAt(0)")
    R.sample_start(w, "(() => { const m = window.__mirrorstage, h = m.heldAt(), r = document.getElementById('mstage3d-canvas').getBoundingClientRect(); const s = h ? m.screenOf(h.pos[0], h.pos[1], h.pos[2]) : [0, 0]; return [s[0], s[1], Math.round(r.left), Math.round(r.width), h ? 1 : 0]; })()")
    pg.mouse.move(*a); pg.mouse.down()
    for k in range(4):
        w.wait(30); pg.screenshot(path=os.path.join(w.out, "grab_%d.png" % k))
    w.wait(600)
    s = R.sample_stop(w)
    for r in s["rows"][:40]:
        print(round(r[0]), r[1])
    pg.mouse.up(); w.close()
