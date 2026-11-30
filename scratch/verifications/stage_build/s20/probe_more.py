"""Station 20 · the hand mirror, the rest of it: arriving from the word, the How to play, the pen and the mirror together,
reduced motion, and the old way to the end of the room. Usage: python3 probe_more.py [port]"""
import sys, math; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8901
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/gestures/s20/more"
FRESH = {"order_masks_gate_completed": "", "order_masks_carved": "0", "order_masks_cine_intro": "seen"}
H.serve(PORT, [])
M = lambda w: w.js("window.__masks.mirror()")
with sync_playwright() as p:
    # 1. from the gate: how-to (the new line), the word, the pane arrives with its mirror, the ghost hand
    w = H.stage_walk(p, OUT, H.stage_state(extra={**FRESH, "order_masks_gate_awake": ""}), PORT, 1440, 900); pg = w.page
    w.open(); w.js("window.STAGE_OPENERS[40]()"); w.wait(4200)
    print("mirror while the gate is shut:", w.js("(() => { const b = document.querySelector('.masks-hm'); return [!!b, b.offsetParent === null, document.getElementById('masks3d-glass').hidden]; })()"))
    pg.click("#btn-masks-howto-next"); pg.click("#btn-masks-howto-next"); w.wait(300); w.shot("howto_halves")
    print("how-to:", w.js("document.querySelector('#masks3d-howto .chasm3d-howto-page[data-page=\"2\"]').innerText"))
    pg.click("#btn-masks-howto-skip"); w.wait(300)
    pg.fill("#masks-key-input", "silver"); pg.click("#btn-masks-speak")
    t = 0
    while t < 30 and not M(w)["ghost"]:
        w.wait(500); t += 0.5
    print("ghost after the word, s:", t, M(w)); w.wait(1500); w.shot("ghost_after_word")
    # she takes it from the ghost's hand: the ghost goes
    m = M(w); pg.mouse.move(*m["screen"]); pg.mouse.down(); w.wait(200)
    print("taken from the ghost:", M(w)); pg.mouse.up(); w.wait(1200)
    # 2. the pen still draws with the real mouse, and the mirror shows the new line at once
    box = pg.locator("#masks-canvas").bounding_box(); k = box["width"] / 300
    tg = w.js("window.__masks.targets()")
    for st in tg:
        pts = [(box["x"] + x * k, box["y"] + y * k) for x, y in st]
        pg.mouse.move(*pts[0]); pg.mouse.down()
        for q in pts[1:]:
            pg.mouse.move(*q, steps=2)
        pg.mouse.up()
    print("lines drawn with the mouse:", w.js("window.__masks.strokes()"), "judge", w.js("window.__masks.judge()"))
    m = M(w); pg.mouse.move(*m["screen"]); pg.mouse.down(); g = m["grip"]
    pg.mouse.move(box["x"] + 194 * k + math.sin(0.38) * g, box["y"] + 164 * k + math.cos(0.38) * g, steps=12); w.wait(500)
    print("a true half in the glass:", M(w)); w.shot("true_half_in_glass")
    print("fails before/after looking:", w.get("order_masks_draw_fails"), w.get("order_masks_misses"), "feedback:", repr(w.js("document.getElementById('masks-draw-feedback').innerText")))
    # Escape with the mirror in the hand puts it back and does not close the room
    pg.keyboard.press("Escape"); w.wait(900)
    print("escape in hand:", M(w)["held"], w.js("document.getElementById('modal-masks-gate').style.display")); pg.mouse.up()
    # 3. the old way: the button closes the face; the mirror goes home during the reveal and waits by mask 2
    pg.click("#btn-masks-hold"); w.wait(400)
    pg.mouse.move(*M(w)["screen"]); pg.mouse.down(); w.wait(250); print("during the reveal it stays put:", M(w)["held"]); pg.mouse.up(); w.wait(1500)
    print("carved:", w.js("window.__masks.carved()")); w.wait(2500); w.shot("mask2")
    for i in (1, 2):
        w.js("window.__masks.drawTrue()"); pg.click("#btn-masks-hold"); w.wait(1800)
    print("done:", w.get("order_masks_gate_completed"), "glass hidden:", w.js("document.getElementById('masks3d-glass').hidden"), "mirror shown:", w.js("document.querySelector('.masks-hm').offsetParent !== null"))
    print("errors", w.errors); w.close()

    # 4. two fingers on a phone: see probe_two_fingers.py

    # 5. reduced motion: no ghost hand, a still ring and the label; the mirror goes straight to the hand and back
    w = H.stage_walk(p, OUT, H.stage_state(extra={**FRESH, "order_masks_howto": "seen"}), PORT, 1440, 900); pg = w.page
    pg.emulate_media(reduced_motion="reduce")
    w.open(); w.js("window.STAGE_OPENERS[40]()"); w.wait(6000)
    print("reduced:", M(w), "ring animation:", w.js("getComputedStyle(document.querySelector('.masks-hm-lens')).animationName")); w.shot("reduced_rest")
    m = M(w); pg.mouse.move(*m["screen"]); pg.mouse.down(); box = pg.locator("#masks-canvas").bounding_box(); k = box["width"] / 300
    pg.mouse.move(box["x"] + 150 * k + math.sin(0.38) * m["grip"], box["y"] + 160 * k + math.cos(0.38) * m["grip"], steps=6); w.wait(120)
    print("reduced, in hand:", M(w)); w.shot("reduced_held"); pg.mouse.up(); w.wait(120)
    print("reduced, back at once:", M(w))
    print("errors", w.errors); w.close()
