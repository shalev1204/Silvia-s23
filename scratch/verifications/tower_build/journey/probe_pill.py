"""The place under Hermes's name on the Wire during the climb (step 70) and after it: python3 probe_pill.py PORT"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jlib as J  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9393
J.H.serve(PORT, [])
PILL = "(() => { const h = document.querySelector('#view-field-wire .messenger-header, #view-field-wire header'); return h ? h.innerText.replace(/\\s+/g, ' ').slice(0, 120) : null; })()"
for leg, frac in (("climb", 0.5), ("arrived", 3.2)):
    state = json.load(open(J.state_path("mac", "a_mid")))
    state["order_field_wire_step"] = "70"; state["order_peaks_march_start"] = str(int(time.time() * 1000 - frac * J.HOUR))
    with sync_playwright() as p:
        w = J.walk(p, "mac", "probe_pill_" + leg, state, PORT)
        w.open(); w.wire(); w.wait(6000)
        print(leg, "step", w.get("order_field_wire_step"), "|", w.js(PILL))
        w.shot("pill"); w.close()
