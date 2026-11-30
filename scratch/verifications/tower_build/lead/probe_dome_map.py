"""Probe of the fourth path: the tab, the dome map in its states, the inspector card, at a Mac and a phone size."""
import sys, os, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8935
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/map"
H.serve(PORT, [])
now = int(time.time() * 1000)
CASES = {
    "a_start": H.peak_state(extra={"order_active_map_path": "peaks"}),
    "b_watch": H.peak_state("s29", extra={"order_active_map_path": "peaks", "order_peak_won_at_49": str(now - 45 * 60000)}),
    "c_three": H.peak_state("s29", "s30", "s31", extra={"order_active_map_path": "peaks", "order_peak_watch_skipped_52": "true"}),
    "d_stage_only": H.stage_state_plain if hasattr(H, "stage_state_plain") else None,
}
with sync_playwright() as p:
    for name, st in CASES.items():
        if st is None:
            continue
        for vw, vh in ((1440, 900), (390, 844)):
            w = H.walk(p, OUT, st, PORT, vw, vh)
            w.page.goto(w.base + "/index.html"); w.page.wait_for_timeout(3500)
            info = w.js("""() => ({ path: document.documentElement.dataset.mapPath, tab: getComputedStyle(document.getElementById('btn-tab-path-peaks')).display,
              wrap: getComputedStyle(document.getElementById('peaks-map-canvas-wrap')).display, title: (document.getElementById('insp-title')||{}).innerText,
              status: (document.getElementById('insp-status')||{}).innerText, btn: (document.getElementById('insp-btn-primary')||{}).innerText,
              count: (document.getElementById('path-count-peaks')||{}).innerText, rows: [...document.querySelectorAll('.td-row')].map(r => r.innerText.replace(/\\n/g,' | ')),
              over: document.documentElement.scrollWidth - innerWidth })""")
            print(name, vw, info)
            w.page.evaluate("document.getElementById('peaks-map-canvas-wrap').scrollIntoView({block:'start'})"); w.page.wait_for_timeout(500)
            w.page.screenshot(path=os.path.join(OUT, f"{name}_{vw}.png"))
            if name == "a_start" and vw == 1440:
                w.page.click(".td-gore[data-node='49']"); w.page.wait_for_timeout(600)
                print("  click 49 ->", w.js("() => [document.getElementById('insp-title').innerText, (document.querySelector('.desert-toast-banner.show')||{}).textContent]"))
                w.page.click(".td-gore[data-node='50']"); w.page.wait_for_timeout(600)
                print("  click 50 ->", w.js("() => [document.getElementById('insp-title').innerText, (document.querySelector('.desert-toast-banner.show')||{}).textContent]"))
            print("  errors:", w.errors[:5])
            w.b.close()
