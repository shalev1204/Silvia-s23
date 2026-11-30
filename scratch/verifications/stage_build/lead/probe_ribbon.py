"""Lead probe: the Stage ribbon's 4th room and the S23 card, now that S23 is built (mirror/pause/seals smoke sections)."""
import sys, json
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scripts/audit")
import web_smoke as W
from playwright.sync_api import sync_playwright
W.start_server()
with sync_playwright() as p:
    b = p.chromium.launch(args=W.CHROMIUM_ARGS)
    ctx, page, errors = W.stage_page(b, {"order_oracle_horizon_completed": "true"})
    print("ribbon rooms:", page.evaluate("[...document.querySelectorAll('.stage-mirror-ribbon .sm-room')].map(e => e.textContent.trim().slice(0,40))"))
    page.click(".stage-mirror-ribbon .sm-room:nth-child(4)"); page.wait_for_timeout(400)
    print("after click 4:", page.evaluate(W.MIRROR_JS)["title"], "| modal open:", page.evaluate("[...document.querySelectorAll('.chasm-modal-backdrop')].filter(m => !m.hidden && m.offsetParent).map(m => m.id)"))
    ctx.close()
    seed = {"order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true", "order_field_wire_step": "44"}
    ctx, page, errors = W.stage_page(b, seed)
    page.click(".stage-mirror-ribbon .sm-room:nth-child(4)"); page.wait_for_timeout(400)
    print("seals/pause seed, room 4:", page.evaluate(W.PAUSE_JS), page.evaluate(W.MIRROR_JS)["title"])
    page.evaluate("EclipseSheetSeals.accept('nobody')")
    page.evaluate("EclipseSheetSeals.SEALS[43] = EclipseSheetSeals.hash('TESTSEAL')")
    print("accept:", page.evaluate("EclipseSheetSeals.accept('testseal')")); page.wait_for_timeout(1500)
    print("modal open after accept:", page.evaluate("[...document.querySelectorAll('.chasm-modal-backdrop')].filter(m => !m.hidden && m.offsetParent).map(m => m.id)"))
    ctx.close(); b.close()
