"""The state written on the side gores of the dome (two lines past 18 letters): python3 probe_dome_label.py PORT"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jlib as J  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9390
J.H.serve(PORT, [])
for leg, seed in (("a_mid", None), ("s29", 49), ("s30", 50)):
    state = json.load(open(J.state_path("mac", leg)))
    if leg == "a_mid":   # the climb has started: Hermes arrives in ...
        state["order_peaks_march_start"] = str(int(time.time() * 1000 - 0.5 * J.HOUR)); state["order_field_wire_step"] = "70"
    with sync_playwright() as p:
        w = J.walk(p, "mac", "probe_label_" + leg, state, PORT)
        w.open(); w.js("window.__eclipseOrderOn = true")
        w.js("window.TowerDome && window.TowerDome.show ? 0 : 0")
        w.js("(() => { const b = document.getElementById('btn-tab-path-peaks'); if (b) b.click(); })()"); w.wait(3500)
        w.js("(() => { const m = document.querySelector('.td-gore'); if (m) m.scrollIntoView({block: 'center'}); })()"); w.wait(800)
        print(leg, w.js("[...document.querySelectorAll('.td-state')].map(t => [t.textContent, t.querySelectorAll('tspan').length, Math.round(t.getBBox().x), Math.round(t.getBBox().width)])"))
        w.shot("dome"); w.flush(); print("errors:", w.errors); w.close()
