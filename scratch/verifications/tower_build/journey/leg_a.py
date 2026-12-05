"""Leg A: Wire 68 (mirror whole) -> chapter ceremony -> Wire 69 -> the climb (70, events) -> 71 -> 72 -> the dome map, seal, S29 door.
python3 leg_a.py [mac|phone] [PORT]"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jlib as J  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

VIEW = sys.argv[1] if len(sys.argv) > 1 else "mac"
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 9301
J.H.serve(PORT, [])
res, check = J.results()
with sync_playwright() as p:
    w = J.walk(p, VIEW, "a", J.start_state(), PORT)
    pg = w.page
    w.open(); w.js("window.__eclipseOrderOn = true")
    w.shot("hub_start")
    st = w.js(J.DOME)
    print("map at start:", st)
    tab = w.js("(() => { const t = document.getElementById('btn-tab-path-peaks'); return !!t && getComputedStyle(t).display !== 'none'; })()")
    check("the Peaks tab is visible with the mirror whole", tab)
    # the Wire
    w.wire(); w.wait(2500); w.shot("wire_68")
    print("bar:", w.js(J.BAR))
    cer = w.js("(() => { const b = document.getElementById('btn-wire-ceremony'); return b && !b.hidden && b.offsetParent ? b.innerText : null; })()")
    print("ceremony button:", cer)
    if cer:
        pg.click("#btn-wire-ceremony"); w.wait(2500); w.shot("ceremony_1")
        for i in range(12):
            nxt = w.js("(() => { const b = [...document.querySelectorAll('.wire-ceremony button, .wc-overlay button, [class*=ceremony] button')].filter(b => b.offsetParent); return b.map(x => x.innerText.trim()); })()")
            print(" ceremony buttons:", nxt)
            if not nxt:
                break
            pg.click("text=" + nxt[-1]) if nxt[-1] else None
            w.wait(2000); w.shot("ceremony_%d" % (i + 2))
    w.wait(4000)
    w.flush()
    print("choices 69:", w.choices())
    w.shot("wire_69")
    print("tail:", w.js(J.WIRE_TAIL % 8))
    w.save_state(J.state_path(VIEW, "a_mid"))
    print("errors:", w.errors)
    w.close()
