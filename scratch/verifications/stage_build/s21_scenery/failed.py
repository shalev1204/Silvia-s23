"""Which request fails with ERR_INTERNET_DISCONNECTED on the phone view (to tell an offline-sandbox fetch from a room's own file)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
H.serve(8841, [])
with sync_playwright() as p:
    st = H.stage_state(extra={"order_camera_howto": "seen", "order_camera_cine_intro": "seen"}); st.pop("order_camera_obscura_completed", None)
    w = H.stage_walk(p, "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/s21_scenery/failed", st, 8841, 390, 844)
    bad = []
    w.page.on("requestfailed", lambda r: bad.append((r.url[:120], r.failure)))
    w.open(); w.js("window.STAGE_OPENERS[41]()"); w.wait(6000)
    print(bad); w.close()
