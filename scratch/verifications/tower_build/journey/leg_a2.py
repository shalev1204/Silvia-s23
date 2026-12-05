"""Leg A2: from Wire 69 (after the ceremony): answer, the climb (70) with the dove and the package, the arrival, 71, 72, the dome
map, the seal, the door of S29. python3 leg_a2.py [mac|phone] [PORT] [package_choice 0|1]"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jlib as J  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

VIEW = sys.argv[1] if len(sys.argv) > 1 else "mac"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 9302
PKG = int(sys.argv[3]) if len(sys.argv) > 3 else 0
J.H.serve(PORT, [])
res, check = J.results()
state = json.load(open(J.state_path(VIEW, "a_mid")))
with sync_playwright() as p:
    w = J.walk(p, VIEW, "a2", state, PORT)
    pg = w.page
    w.open(); w.js("window.__eclipseOrderOn = true")
    w.wire(); w.wait(2000)
    ch = w.js(J.VIS_CHOICES); print("choices 69:", ch)
    # an optional ask first
    asks = w.js("[...document.querySelectorAll('#view-field-wire button')].filter(b => b.offsetParent && /What did she say to the dove/.test(b.innerText)).length")
    print("ask buttons visible:", asks)
    if asks:
        w.js("[...document.querySelectorAll('#view-field-wire button')].filter(b => b.offsetParent && /What did she say to the dove/.test(b.innerText))[0].click()"); w.wait(6000)
        w.shot("ask_dove")
    J.answer(w, 0, "deck_69")
    w.shot("answered_69")
    print("step:", w.get("order_field_wire_step"), "march start:", w.get("order_peaks_march_start"))
    print("bar:", w.js(J.BAR))
    print("tail:", w.js(J.WIRE_TAIL % 3))
    # the map while climbing
    pg.click("#btn-wire-to-map") if w.js("!!document.getElementById('btn-wire-to-map') && !document.getElementById('btn-wire-to-map').hidden && !!document.getElementById('btn-wire-to-map').offsetParent") else None
    w.wait(4500); w.shot("map_climbing")
    d = w.js(J.DOME); print("dome while climbing:", d)
    check("while climbing the map is on the dome", d["path"] == "peaks", d["path"])
    pg.click(".td-gore[data-node='49']"); w.wait(800)
    print("toast 49:", w.js(J.TOAST)); w.shot("map_climbing_49")
    w.js("window.PEAK_OPENERS[49]()"); w.wait(1500)
    check("a direct opener of S29 opens nothing during the climb", not any("cold" in m for m in w.js(J.OPEN_MODALS)), w.js(J.OPEN_MODALS))
    # the march events: move the start back in time step by step
    t0 = int(w.get("order_peaks_march_start") or 0)
    for frac, name in ((0.35, "dove"), (0.65, "package")):
        w.js("t => localStorage.setItem('order_peaks_march_start', String(t))", str(int(time.time() * 1000 - frac * 3 * J.HOUR)))
        pg.reload(wait_until="load"); w.wait(3000); w.recap(); w.js("window.__eclipseOrderOn = true"); w.wire(); w.wait(12000)
        w.shot("march_" + name)
        print(name, "tail:", w.js(J.WIRE_TAIL % 2)); print(" choices:", w.js(J.VIS_CHOICES), "bar:", w.js(J.BAR))
        if name == "package" and w.js(J.VIS_CHOICES):
            J.answer(w, PKG, "deck_package"); w.shot("package_answered")
            print(" after pkg:", w.js(J.WIRE_TAIL % 2))
    # arrival: three hours gone
    w.js("t => localStorage.setItem('order_peaks_march_start', String(t))", str(int(time.time() * 1000 - 3.1 * J.HOUR)))
    pg.reload(wait_until="load"); w.wait(3000); w.recap(); w.js("window.__eclipseOrderOn = true"); w.wire(); w.wait(14000)
    w.shot("arrived_71")
    print("step:", w.get("order_field_wire_step"), "choices:", w.js(J.VIS_CHOICES))
    print("tail:", w.js(J.WIRE_TAIL % 3))
    w.save_state(J.state_path(VIEW, "a2"))
    w.flush()
    print("errors:", w.errors)
    w.close()
