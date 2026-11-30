"""Station 31 · a quick look while building (not the probe). python3 look.py [mac|phone] [film|play|lines|close|done] """
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8931
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s31/look"
size = (390, 844) if "phone" in sys.argv else (1440, 900)
what = [a for a in sys.argv[1:] if a not in ("mac", "phone")] or ["play"]
tag = "phone" if size[0] < 500 else "mac"
H.serve(PORT, ["s31"])
extra = {"order_peak_watch_skipped_51": "true"}
if "film" not in what: extra.update({"order_alignment_cine_intro": "seen", "order_alignment_howto": "seen"})
with sync_playwright() as p:
    w = H.walk(p, OUT, H.peak_state("s29", "s30", extra=extra), PORT, *size)
    w.open(); w.wait(1500)
    js = w.js
    print("opener", js("typeof window.PEAK_OPENERS[51]"), "card", js("JSON.stringify(window.PEAK_CARDS[51]())"))
    js("window.PEAK_OPENERS[51]()"); w.wait(4500)
    A = "window.__alignment"
    if "film" in what:
        for i in range(7):
            w.shot(f"{tag}_film_{i}"); w.wait(2900)
    if "play" in what:
        w.shot(f"{tag}_open")
        print(js(f"JSON.stringify({A}.state())")); print(js(f"JSON.stringify({A}.at())")); print(js(f"JSON.stringify({A}.world())"))
        js(f"{A}.hang(false)"); w.wait(2600); w.shot(f"{tag}_bob")
        js(f"{A}.still(true)"); w.wait(1800); js(f"{A}.seatDial(false)"); w.wait(900); js(f"{A}.setRing(1, 354)"); w.wait(1500); w.shot(f"{tag}_middle_true")
        js(f"{A}.setClock(0.2)"); w.wait(1900); w.shot(f"{tag}_his_hand"); w.wait(2600)
        js(f"{A}.offerPin()"); w.wait(1500); w.shot(f"{tag}_pin_offered")
        print(js(f"JSON.stringify({A}.state())"))
    if "lines" in what or "close" in what:
        js(f"{A}.hang(false)"); w.wait(1200); js(f"{A}.still(true)"); js(f"{A}.seatDial(false)"); js(f"{A}.setRing(1, 354)"); w.wait(900)
        js(f"{A}.offerPin()"); w.wait(300); print("pin", js(f"{A}.pinTo('middle')")); w.wait(2500); w.shot(f"{tag}_tremor"); w.wait(3500); w.shot(f"{tag}_memory")
        print("memory box", js("(() => { const b = document.querySelector('.alignment-memory'); if (!b) return null; const cs = getComputedStyle(b); const r = b.getBoundingClientRect(); const l = b.querySelector('.alignment-memory-lines').getBoundingClientRect(); return JSON.stringify({ d: cs.display, jc: cs.justifyContent, pos: cs.position, z: cs.zIndex, box: [r.top, r.height], lines: [l.top, l.height] }); })()"))
        w.wait(4500); print("endMemory", js(f"{A}.endMemory()")); w.wait(5500); w.shot(f"{tag}_discs")
        for _ in range(20):
            if js(f"{A}.state().lastDone"): break
            w.wait(800)
        w.shot(f"{tag}_last_move"); js(f"{A}.setRing(2, 41)"); w.wait(2600)
        for i in range(12):
            w.shot(f"{tag}_lines_{i}"); w.wait(2600)
        js(f"{A}.skipCine()"); w.wait(1200); w.shot(f"{tag}_lift_ready"); print(js(f"JSON.stringify({A}.state())"))
    if "close" in what:
        js(f"{A}.lift(1)"); w.wait(1300); w.shot(f"{tag}_lifting"); w.wait(2400)
        for i in range(8):
            w.shot(f"{tag}_close_{i}"); w.wait(2600)
        js(f"{A}.skipCine()"); w.wait(3000); w.shot(f"{tag}_reward")
    print("ERRORS", w.errors)
    w.close()
