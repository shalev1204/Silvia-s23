"""The real road in the integrated Hub: the map of the dome, the door of Station 29 through its gore, the iris over the room,
and the reward with the dome call and the glyph. Then the same for Station 30."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8938
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/flow"
H.serve(PORT, [])
SEEN = {"order_cold_dome_cine_intro": "seen", "order_cold_dome_howto": "seen", "order_burnt_chart_cine_intro": "seen", "order_burnt_chart_howto": "seen"}
with sync_playwright() as p:
    for room, node, hook, done in (("s29", 49, "__colddome", ()), ("s30", 50, "__burntchart", ("s29",))):
        st = H.peak_state(*done, extra=dict(SEEN, order_active_map_path="peaks", order_peak_watch_skipped_50="true"))
        w = H.walk(p, OUT, st, PORT, 1440, 900)
        w.page.goto(w.base + "/index.html"); w.page.wait_for_timeout(4200)
        w.page.click(".td-gore[data-node='%d']" % node); w.page.wait_for_timeout(1500)
        w.page.screenshot(path=os.path.join(OUT, room + "_1_iris.png"))
        w.page.wait_for_timeout(2600)
        w.page.screenshot(path=os.path.join(OUT, room + "_2_room.png"))
        w.js("window.%s.showReward()" % hook); w.page.wait_for_timeout(3800)
        w.page.screenshot(path=os.path.join(OUT, room + "_3_reward.png"))
        print(room, w.js("""() => ({ call: (document.querySelector('.tf-call') || {}).innerText, glyph: !!document.querySelector('.chasm3d-reward .rw-glyph'),
            relicImg: [...document.querySelectorAll('.chasm3d-reward img')].map(i => i.getAttribute('src')).slice(0, 3) })"""), "errors:", w.errors[:4])
        w.b.close()
