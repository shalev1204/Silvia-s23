"""The two S20 improvements, from Silvia's real point: the arrival call on the Field Wire, then the live glow while drawing by mouse."""
import sys, json, time; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8933
SP = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/s20improve"
now = int(time.time() * 1000)
REAL = {"order_field_wire_step": "34", "order_wire_chapters_closed": "[25,33]",
        "order_masks_march_start": str(now - 20 * 3600 * 1000), "order_masks_march_bypassed": "",
        "order_masks_gate_awake": "", "order_masks_carved": "", "order_masks_gate_completed": "", "order_sheet_seal_41": "",
        "order_camera_obscura_completed": "", "order_whispering_gallery_completed": "", "order_whispering_gallery_focus": "",
        "order_stage_mirror_seen": "0", "order_messenger_unread_count": "1", "order_messenger_last_read_step": "34",
        "order_field_wire_choices": json.dumps([2,0,1,0,None,0,None,0,None,0,None,1,None,0,None,2,None,0,None,0,None,0,None,1,None,1,None,0,None,2,None,0,None,2]),
        "order_journal": json.dumps({"s19": {"at": now - 4 * 86400000, "fails": 22, "notes": 5}})}

# her real leg-34 record: only the feather cloud delivered
REAL["order_wire_marchev"] = json.dumps({"34": [{"id": "plat-feather-cloud", "pick": "n"}]})
M = "window.__masks"
H.serve(PORT, [])
with sync_playwright() as p:
    w = H.stage_walk(p, SP, H.stage_state(extra=REAL), PORT, 1440, 900, fast=True)
    w.open()
    w.wire(); w.wait(6000); w.shot("wire_arrival")
    print("WIRE", w.wire_text()[-1700:])
    print("EV", w.get("order_wire_marchev"))
    w.wire(); w.wait(1500); print("AGAIN count of arrival line:", w.wire_text().count("I promised to call when the wall came in sight"))
    w.js("document.getElementById('btn-wire-to-map').click()"); w.wait(1200)
    w.js("localStorage.setItem('order_masks_howto','seen'); localStorage.setItem('order_masks_cine_intro','seen'); localStorage.setItem('order_masks_gate_awake','true')")
    w.js("window.STAGE_OPENERS[40]()"); w.wait(4000)
    w.js("(() => { const t = document.querySelector('.masks-hm-tip'); })()")
    # draw the mirrored outline of mask 1 with the real mouse, stopping halfway for a picture
    tg = w.js(M + ".targets()"); r = w.js("(() => { const b = document.getElementById('masks-canvas').getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()")
    sx, sy = r[2] / 300, r[3] / 380
    def stroke(pts, upto=1.0):
        n = max(2, int(len(pts) * upto))
        w.page.mouse.move(r[0] + pts[0][0] * sx, r[1] + pts[0][1] * sy); w.page.mouse.down()
        for q in pts[1:n]: w.page.mouse.move(r[0] + q[0] * sx, r[1] + q[1] * sy, steps=2)
        w.page.mouse.up()
    stroke(tg[0], 0.5); w.wait(300); w.shot("glow_half_outline"); print("LIT half", w.js(M + ".lit()"))
    w.js(M + ".setStrokes([])"); stroke(tg[0]); w.wait(300); print("LIT outline", w.js(M + ".lit()"))
    stroke(tg[1]); w.wait(300); w.shot("glow_outline_eye"); print("LIT +eye", w.js(M + ".lit()"))
    t0 = time.time(); w.js(M + ".frames(1)"); 
    print("draw cost ms", w.js("(() => { const t = performance.now(); for (let i = 0; i < 30; i++) window.__masks.lit(); return (performance.now() - t) / 30; })()"))
    w.js("document.getElementById('btn-masks-undo').click()"); w.wait(300); print("LIT after rub out", w.js(M + ".lit()"))
    stroke(tg[1]); stroke(tg[2]); w.wait(300); w.shot("glow_all"); print("LIT all", w.js(M + ".lit()"))
    print("ARIA", w.js("document.getElementById('masks-canvas').getAttribute('aria-label')"))
    w.js("document.getElementById('btn-masks-hold').click()"); w.wait(2500); w.shot("held"); print("carved", w.get("order_masks_carved"), w.js("document.getElementById('masks-draw-feedback').innerText"))
    w.wait(1500); print("LIT next mask", w.js(M + ".lit()")); w.shot("next_mask")
    print("ERRORS", w.errors)
    w.close()
