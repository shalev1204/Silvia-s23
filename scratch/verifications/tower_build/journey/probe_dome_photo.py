"""The photograph inside the dome map (Mac and phone): python3 probe_dome_photo.py PORT"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jlib as J  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9391
J.H.serve(PORT, [])
for view in ("mac", "phone"):
    state = json.load(open(J.state_path(view, "s29")))
    with sync_playwright() as p:
        w = J.walk(p, view, "probe_photo", state, PORT)
        w.open()
        w.js("(() => { const b = document.getElementById('btn-tab-path-peaks'); if (b) b.click(); })()"); w.wait(3500)
        w.js("(() => { const m = document.querySelector('.td-gore'); if (m) m.scrollIntoView({block: 'center'}); })()"); w.wait(1200)
        print(view, w.js("(() => { const i = document.querySelector('.td-photo'); return i ? [i.getAttribute('href'), i.getBBox().width] : null; })()"), w.js("window.__jsErrors || []"))
        w.shot("dome_photo")
