import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H
from playwright.sync_api import sync_playwright
PORT = 8964
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s29/dbg"
H.serve(PORT, [])
with sync_playwright() as p:
    w = H.walk(p, OUT, H.peak_state(extra={"order_cold_dome_cine_intro": "seen", "order_cold_dome_slit": "true"}), PORT, 390, 844)
    w.open(); w.js("window.PEAK_OPENERS[49]()")
    for i in range(16):
        w.wait(500); s = w.js("window.__colddome.state()"); print(i, s["hand"], s["handSays"], s["phase"], s["homeT"], s["frost"]["I"], s["held"])
    w.shot("ghost")
    print(w.errors[:3]); w.close()
