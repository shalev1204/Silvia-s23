"""Stage theme, the shared screens inside a room (S20): the satchel's tray asking for the feather, the gold ink, How to play,
the reward, the card of a new relic, the satchel. usage: shared.py <outdir> [vw vh]"""
import sys; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8938; SP = sys.argv[1]; VW = int(sys.argv[2]) if len(sys.argv) > 2 else 1440; VH = int(sys.argv[3]) if len(sys.argv) > 3 else 900
H.serve(PORT, [])
extra = {"order_masks_howto": "seen", "order_masks_cine_intro": "seen", "order_masks_gesture_seen": "true", "order_masks_gate_awake": "true", "order_masks_carved": "",
         "order_masks_gate_completed": "", "order_masks_feather": "", "order_stage_pause_skipped_41": "true", "order_masks_cine_outro": "seen"}
with sync_playwright() as p:
    w = H.stage_walk(p, SP, H.stage_state(extra=extra), PORT, VW, VH, fast=True)
    w.open()
    w.js("window.STAGE_OPENERS[40]()")
    for _ in range(40):
        if w.page.evaluate("!!document.querySelector('#relic-tray.is-on')"): break
        w.wait(250)
    w.shot("tray"); print("html class:", w.page.evaluate("document.documentElement.className"))
    w.page.click('#relic-tray [data-relic="surveyor_compass"]'); w.wait(300); w.shot("tray_wrong")
    w.page.click('#relic-tray [data-relic="gilded_feather"]'); w.wait(600)
    w.js("window.__masks.drawHalf()"); w.wait(300); w.shot("feather_ink")
    w.page.click("#btn-masks-howto"); w.wait(500); w.page.click("#btn-masks-howto-next"); w.wait(200); w.page.click("#btn-masks-howto-next"); w.wait(200); w.page.click("#btn-masks-howto-next"); w.wait(400); w.shot("howto")
    w.page.click("#btn-masks-howto-skip"); w.wait(300)
    for k in range(3):
        w.js("window.__masks.drawTrue()"); w.page.click("#btn-masks-hold"); w.wait(1800)
    w.wait(2500); w.shot("victory")
    for _ in range(40):
        if w.js("window.__masks.rewardOpen()"): break
        w.wait(400)
    w.wait(3000); w.shot("reward")
    w.js("(c => c && c.scrollBy(0, 500))(document.querySelector('#modal-masks-gate .chasm3d-reward'))"); w.wait(600); w.shot("reward_low")
    w.page.click("#modal-masks-gate .chasm3d-reward-wire"); w.wait(1200); w.shot("item_card")
    w.js("window.closeItemAcquiredModal && window.closeItemAcquiredModal()"); w.wait(1500)
    print("ERRORS", w.errors[:6]); w.close()
