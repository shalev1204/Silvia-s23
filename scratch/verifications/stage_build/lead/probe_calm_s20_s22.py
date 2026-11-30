"""Lead probe: the calm side panel on Stations 20-22 (fresh and won), Mac and phone. Prints chip states and errors."""
import sys
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H

PORT = 8849
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/lead/calm"
ROOMS = [(40, "modal-masks-gate", "order_masks_gate_completed"), (41, "modal-camera-obscura", "order_camera_obscura_completed"),
         (42, "modal-whispering-gallery", "order_whispering_gallery_completed")]
CHIPS = """(id) => { const m = document.getElementById(id); return [...m.querySelectorAll('.calm-chip')].map(c => c.className.replace('calm-chip','').trim() + ':' + c.textContent.trim()).join(' | ') + ' · won=' + m.querySelector('.calm-panel').classList.contains('calm-won'); }"""
H.serve(PORT, [])
with sync_playwright() as p:
    for vw, vh, tag in ((1440, 900, "mac"), (390, 844, "phone")):
        for won in (False, True):
            for node, mid, flag in ROOMS:
                extra = {} if won else {flag: "false", "order_whispering_gallery_focus": "false", "order_masks_carved": "0"}
                if not won and node == 41: extra["order_whispering_gallery_completed"] = "false"
                if not won and node == 40: extra.update({"order_camera_obscura_completed": "false", "order_whispering_gallery_completed": "false"})
                w = H.stage_walk(p, OUT, H.stage_state(extra=extra), PORT, vw, vh)
                w.open(); w.wait(3000)
                w.js("window.selectStageStation(%d)" % node); w.wait(3500)
                w.js("(() => { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent && /skip/i.test(b.textContent) && !b.closest('.chasm3d-howto')); if (b) b.click(); })()"); w.wait(1500)
                w.js("(() => { const b = document.querySelector('#%s .chasm3d-howto:not([hidden]) .chasm3d-howto-skip'); if (b) b.click(); })()" % mid); w.wait(1200)
                print(tag, "won" if won else "fresh", mid, "->", w.page.evaluate(CHIPS, mid))
                w.shot("%s_%s_%s" % (tag, mid, "won" if won else "fresh"))
                for e in w.errors:
                    print("   ", e)
                w.close()
