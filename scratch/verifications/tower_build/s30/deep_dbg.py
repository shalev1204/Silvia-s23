"""debug: the carved word and the ghost hand on the phone. Port 8973."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from playwright.sync_api import sync_playwright
import harness as H
from probe import Room
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s30/dbg"
H.serve(8973, [])
with sync_playwright() as p:
    w = H.walk(p, OUT, H.peak_state("s29", extra={"order_peak_watch_skipped_50": "true", "order_burnt_chart_cine_intro": "seen"}), 8973, 390, 844); r = Room(w)
    w.open(); w.wait(1200); w.js("window.PEAK_OPENERS[50]()")
    for k in range(16):
        w.wait(500); wd = r.world(); print(k, wd["hand"], wd["ghostPose"], w.js("document.getElementById('burntchart3d-howto').hidden"))
    w.js("window.__burntchart.lay('polaris')"); w.wait(600)
    print(w.js("(() => { const e = document.querySelector('#modal-burnt-chart .burntchart-word'), s = document.getElementById('burntchart3d-stage').getBoundingClientRect(), h = e.parentElement.getBoundingClientRect(), b = e.getBoundingClientRect(); return JSON.stringify({word: [b.left, b.top, b.width, b.height], stage: [s.left, s.top, s.width, s.height], hud: [h.left, h.top, h.width, h.height], style: [e.style.left, e.style.top], pos: getComputedStyle(e.parentElement).position}); })()"))
    w.shot("word"); w.close()
