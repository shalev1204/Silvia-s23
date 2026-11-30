"""S29: stills of the closing film and of the room once it is won. python3 look2.py [mac|phone]"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import harness as H
from playwright.sync_api import sync_playwright
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/s29"
tag = sys.argv[1] if len(sys.argv) > 1 else "mac"
vw, vh = {"mac": (1440, 900), "phone": (390, 844)}[tag]
H.serve(8929, ["s29"])
with sync_playwright() as p:
    w = H.walk(p, os.path.join(OUT, "look2_" + tag), H.peak_state("s29", extra={"order_cold_dome_howto": "seen", "order_cold_dome_cine_intro": "seen"}), 8929, vw, vh)
    w.open(); js = w.js
    js("window.PEAK_OPENERS[49]()"); w.wait(3500); w.shot("won_room")
    for i in range(2):
        for k in (0.1, 0.9):
            js("window.__colddome.pinShot('ending', %d, %f)" % (i, k)); w.wait(900); w.shot("film_end_%d_%d" % (i, int(k * 10)))
    js("window.__colddome.unpin()")
    for i in range(3):
        js("window.__colddome.pinShot('opening', %d, 0.5)" % i); w.wait(900); w.shot("film_open_%d" % i)
    print(w.errors[:4]); w.close()
