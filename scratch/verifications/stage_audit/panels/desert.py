"""S17 and S19 as the tester jumps to them: picture of the open game and its panel, plus S25 by its node."""
import sys, json; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8935; SP = sys.argv[1]
H.serve(PORT, [])
with sync_playwright() as p:
    w = H.stage_walk(p, SP, H.stage_state(extra={"order_stage_pause_skipped_45": "true", "order_shadow_theatre_howto": "seen", "order_shadow_theatre_cine_intro": "seen",
                                                 "order_hall_of_mirrors_completed": "", "order_shadow_theatre_completed": "", "order_fly_tower_completed": "true"}), PORT, 1440, 900, fast=True)
    w.open()
    print("tester?", w.js("typeof window.TesterDesert"), w.js("window.TesterDesert && Object.keys(window.TesterDesert)"))
    w.js("window.STAGE_OPENERS[45]()"); w.wait(5000); w.shot("s25")
    w.js("document.querySelectorAll('.chasm-modal-backdrop').forEach((m) => { if (getComputedStyle(m).display !== 'none') { const c = m.querySelector('.chasm-close-btn'); c && c.click(); } })"); w.wait(900)
    for gid, opener, keys in [("s17", "openSolsticeModal", ["order_solstice_howto", "order_arch_howto"]), ("s19", "openOracleModal", ["order_oracle_howto", "order_oracle_cine_intro"])]:
        w.js(f"window.TesterDesert.jumpTo('{gid}')"); w.page.reload(); w.wait(3500)
        for k in keys: w.js(f"localStorage.setItem('{k}', 'seen')")
        w.js(f"window.{opener}()"); w.wait(6000)
        w.js("document.querySelectorAll('.chasm3d-howto').forEach((h) => { const s = h.querySelector('.chasm3d-howto-skip'); if (!h.hidden && s) s.click(); })"); w.wait(1500)
        w.shot(gid)
        print(gid, w.js("[...document.querySelectorAll('.chasm-modal-backdrop')].filter((x) => getComputedStyle(x).display !== 'none').map((x) => x.id)"))
    print("ERRORS", w.errors[:6]); w.close()
