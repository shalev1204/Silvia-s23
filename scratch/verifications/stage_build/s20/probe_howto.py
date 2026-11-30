"""Station 20 · the page of the How to play that carries the hand mirror's line, on a Mac and on a phone. Usage: python3 probe_howto.py [port]"""
import sys; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8901
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s20/howto"
H.serve(PORT, [])
with sync_playwright() as p:
    for name, vw, vh in (("mac", 1440, 900), ("phone", 390, 844)):
        w = H.stage_walk(p, OUT, H.stage_state(extra={"order_masks_gate_completed": "", "order_masks_carved": "0", "order_masks_cine_intro": "seen"}), PORT, vw, vh)
        w.open(); w.js("window.STAGE_OPENERS[40]()"); w.wait(4200)
        w.page.click("#btn-masks-howto-next"); w.page.click("#btn-masks-howto-next"); w.wait(400); w.shot(name)
        print(name, w.js("(() => { const c = document.querySelector('#masks3d-howto .chasm3d-howto-card'), pg = c.querySelector('[data-page=\"2\"]'); return [c.scrollHeight, c.clientHeight, pg.scrollHeight, pg.clientHeight, getComputedStyle(pg).maxHeight, getComputedStyle(pg).overflowY]; })()"), w.errors)
        w.close()
