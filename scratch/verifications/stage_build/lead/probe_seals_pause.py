"""Lead probe: replay the seals and pause smoke steps one by one and list open modals after each (S23 now built)."""
import sys, json, time
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scripts/audit")
import web_smoke as W
from playwright.sync_api import sync_playwright
W.start_server()
MODALS = "[...document.querySelectorAll('.chasm-modal-backdrop')].filter(m => !m.hidden && m.offsetParent).map(m => m.id)"
seed = {"order_oracle_horizon_completed": "true", "order_masks_gate_completed": "true", "order_camera_obscura_completed": "true", "order_whispering_gallery_completed": "true", "order_field_wire_step": "44"}
with sync_playwright() as p:
    b = p.chromium.launch(args=W.CHROMIUM_ARGS)
    ctx, page, errors = W.stage_page(b, seed); js = page.evaluate
    js("EclipseSheetSeals.SEALS[43] = EclipseSheetSeals.hash('TESTSEAL')")
    page.click(".stage-mirror-ribbon .sm-room:nth-child(4)"); page.wait_for_timeout(400); print("card:", js(W.PAUSE_JS)["status"], js(MODALS))
    js("selectStageStation(43)"); page.wait_for_timeout(300); print("knock:", js(MODALS))
    js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); page.wait_for_timeout(2000); print("wire:", js(MODALS))
    js("EclipseSheetSeals.accept('testseal')"); page.wait_for_timeout(500); print("accept:", js(MODALS))
    js("document.querySelector('[data-view=\"view-trail\"]').click()"); page.wait_for_timeout(800); print("trail:", js(MODALS))
    js("switchMapPath('stage', false)"); page.wait_for_timeout(600); print("stage:", js(MODALS))
    ctx.close()
    journal = json.dumps({"s22": {"at": int(time.time() * 1000) - 3600 * 1000, "fails": 0, "notes": 0, "arrived": None}})
    ctx, page, errors = W.stage_page(b, dict(seed, order_journal=journal, the_eclipse_active_seeker="Carles")); js = page.evaluate
    js("EclipseStagePause.HOURS[43] = 24; switchMapPath('stage', false)"); page.wait_for_timeout(600)
    r = page.locator(".stage-mirror-ribbon .sm-room:nth-child(4)")
    print("ribbon box:", r.bounding_box(), "viewport:", page.viewport_size, js(MODALS))
    print("btn box:", page.locator("#insp-btn-primary").bounding_box())
    ctx.close(); b.close()
