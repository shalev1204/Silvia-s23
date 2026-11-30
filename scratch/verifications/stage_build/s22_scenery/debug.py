"""Station 22 scenery pass: open the solved-for-focus hall and run a list of JS tweaks, one screenshot after each.
usage: python3 debug.py <name> '<js1>' '<js2>' ..."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/s22_scenery/debug/" + sys.argv[1]
VW, VH = (390, 844) if os.environ.get("MOBILE") else (1440, 900)
with sync_playwright() as p:
    srv = H.serve(8842, [])
    st = H.stage_state(extra={"order_gallery_howto": "seen", "order_gallery_cine_intro": "seen"})
    st.pop("order_whispering_gallery_focus", None); st.pop("order_whispering_gallery_completed", None)
    st["order_stage_pause_skipped_42"] = "true"; st["order_sheet_seal_42"] = "true"
    w = H.stage_walk(p, OUT, st, 8842, VW, VH)
    w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3500)
    w.js("window.STAGE_OPENERS[42]()"); w.wait(3000)
    for i, code in enumerate(sys.argv[2:]):
        r = w.js(code); w.wait(1500)
        print(i, r); w.shot("step%d" % i)
    print("errors", w.errors)
    w.close(); srv.shutdown()
