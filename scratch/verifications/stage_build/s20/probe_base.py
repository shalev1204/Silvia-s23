"""Station 20 as it stands before the gesture: the gate shut and the first half to draw, on a Mac and on a phone."""
import sys; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8901
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s20/base"
FRESH = {"order_masks_gate_completed": "", "order_masks_carved": "0", "order_masks_howto": "seen", "order_masks_cine_intro": "seen"}
H.serve(PORT, [])
with sync_playwright() as p:
    for name, vw, vh in (("mac", 1440, 900), ("phone", 390, 844)):
        for part, extra in (("word", {**FRESH, "order_masks_gate_awake": ""}), ("halves", FRESH)):
            w = H.stage_walk(p, OUT, H.stage_state(extra=extra), PORT, vw, vh)
            w.open(); w.js("window.STAGE_OPENERS[40]()"); w.wait(5000)
            w.shot(f"{name}_{part}")
            print(name, part, w.js("(() => { const r = document.getElementById('masks3d-glass').getBoundingClientRect(), c = document.getElementById('masks-canvas').getBoundingClientRect(), s = document.getElementById('masks3d-stage').getBoundingClientRect(); return JSON.stringify({glass: [r.x, r.y, r.width, r.height], canvas: [c.x, c.y, c.width, c.height], stage: [s.x, s.y, s.width, s.height]}); })()"))
            print(w.errors)
            w.close()
