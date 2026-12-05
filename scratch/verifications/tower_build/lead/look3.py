"""4 Dec: one look at each of the three rooms of Tower I as they stand (mac + phone). Port 8940."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8940
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/look3"
H.serve(PORT, [])
ROOMS = [("s29", 49, [], "cold_dome"), ("s30", 50, ["s29"], "burnt_chart"), ("s31", 51, ["s29", "s30"], "alignment")]
with sync_playwright() as p:
    for vname, (vw, vh) in (("mac", (1440, 900)), ("phone", (390, 844))):
        for rid, node, done, key in ROOMS:
            seen = {"order_peak_watch_skipped_%d" % node: "true", "order_%s_cine_intro" % key: "seen", "order_%s_howto" % key: "seen", "order_sheet_seal_49": "true"}
            w = H.walk(p, OUT + "/" + vname + "_" + rid, H.peak_state(*done, extra=seen), PORT, vw, vh)
            w.open(); w.js("window.PEAK_OPENERS[%d]()" % node); w.wait(5200); w.shot("room")
            if vname == "mac":
                w.js("(document.querySelector('#modal-%s [id$=howto], #modal-%s .howto') || {}).hidden = false" % (key.replace('_', '-'), key.replace('_', '-'))); w.wait(600); w.shot("howto")
            print(vname, rid, [e for e in w.errors if 'favicon' not in e][:3])
            w.ctx.close()
