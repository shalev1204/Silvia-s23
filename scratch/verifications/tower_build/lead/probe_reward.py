"""The reward of a won room of Tower I in the integrated Hub: the dome call of the frame, the glyph, the relic."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8939
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/flow"
H.serve(PORT, [])
SEEN = {"order_cold_dome_cine_intro": "seen", "order_cold_dome_howto": "seen", "order_burnt_chart_cine_intro": "seen", "order_burnt_chart_howto": "seen",
        "order_cold_dome_slit": "true", "order_burnt_chart_placed": '["polaris","vega","deneb","altair","arcturus","aldebaran","plough","cass"]'}
with sync_playwright() as p:
    for room, node, hook, done in (("s29", 49, "__colddome", ("s29",)), ("s30", 50, "__burntchart", ("s29", "s30"))):
        w = H.walk(p, OUT, H.peak_state(*done, extra=dict(SEEN, order_active_map_path="peaks")), PORT, 1440, 900)
        w.page.goto(w.base + "/index.html"); w.page.wait_for_timeout(3000)
        w.js("window.PEAK_OPENERS[%d]()" % node); w.page.wait_for_timeout(4200)
        w.js("window.%s.showReward()" % hook); w.page.wait_for_timeout(4200)
        w.page.screenshot(path=os.path.join(OUT, room + "_reward.png"))
        print(room, w.js("""() => ({ call: (document.querySelector('.tf-call') || {}).innerText, glyph: !!document.querySelector('.rw-glyph'),
            imgs: [...document.querySelectorAll('.chasm3d-reward img')].map(i => i.getAttribute('src')).slice(0, 3) })"""), "errors:", w.errors[:4])
        w.b.close()
