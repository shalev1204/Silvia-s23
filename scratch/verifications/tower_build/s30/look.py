"""Station 30 · a quick look while building (not the probe): opens the room on one size and saves a few pictures.
python3 look.py [mac|phone] [film]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8930
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s30/look"
size = (390, 844) if "phone" in sys.argv else (1440, 900)
film = "film" in sys.argv
H.serve(PORT, ["s30"])
extra = {"order_peak_watch_skipped_50": "true"}
if not film: extra.update({"order_burnt_chart_cine_intro": "seen", "order_burnt_chart_howto": "seen"})
with sync_playwright() as p:
    w = H.walk(p, OUT, H.peak_state("s29", extra=extra), PORT, *size)
    w.open(); w.wait(1500)
    print("opener", w.js("typeof window.PEAK_OPENERS && typeof window.PEAK_OPENERS[50]"), "card", w.js("JSON.stringify(window.PEAK_CARDS[50]())"))
    w.js("window.PEAK_OPENERS[50]()"); w.wait(4500)
    tag = "phone" if size[0] < 500 else "mac"
    if film:
        for i in range(6):
            w.shot(f"{tag}_film_{i}"); w.wait(3000)
    else:
        w.shot(f"{tag}_open")
        print(w.js("JSON.stringify(window.__burntchart.state())"))
        print(w.js("JSON.stringify(window.__burntchart.world())"))
        for pc in w.js("window.__burntchart.pieces()"):
            print(pc["id"], pc["x"], pc["y"], pc["rot"], pc["at"], pc["grip"], pc["rim"], pc["neighbours"])
    print("ERRORS", w.errors)
    w.close()
