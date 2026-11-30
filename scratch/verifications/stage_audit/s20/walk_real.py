"""Station 20 walked from Silvia's real point (30-11 save): Wire at 34, the 18 h march over, S20 never opened.
Films and How to play as she will meet them. Mac size, then a phone pass of the same flow."""
import sys, json, time; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8931 if (sys.argv[1:] or ["mac"])[0] == "mac" else 8932
SP = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/s20audit"
now = int(time.time() * 1000)
REAL = {"order_field_wire_step": "34", "order_wire_chapters_closed": "[25,33]",
        "order_masks_march_start": str(now - 20 * 3600 * 1000), "order_masks_march_bypassed": "",
        "order_masks_gate_awake": "", "order_masks_carved": "", "order_masks_gate_completed": "", "order_sheet_seal_41": "",
        "order_camera_obscura_completed": "", "order_whispering_gallery_completed": "", "order_whispering_gallery_focus": "",
        "order_stage_mirror_seen": "0", "order_messenger_unread_count": "1", "order_messenger_last_read_step": "34",
        "order_field_wire_choices": json.dumps([2,0,1,0,None,0,None,0,None,0,None,1,None,0,None,2,None,0,None,0,None,0,None,1,None,1,None,0,None,2,None,0,None,2]),
        "order_journal": json.dumps({"s19": {"at": now - 4 * 86400000, "fails": 22, "notes": 5}})}
mode = sys.argv[1] if len(sys.argv) > 1 else "mac"
vw, vh = (1440, 900) if mode == "mac" else (390, 844)
H.serve(PORT, [])
M = "window.__masks"
with sync_playwright() as p:
    w = H.stage_walk(p, SP + "/" + mode, H.stage_state(extra=REAL), PORT, vw, vh, fast=True)
    w.open(); w.shot("hub")
    w.note("map card"); w.js("typeof switchMapPath==='function' && switchMapPath('stage', true)"); w.wait(1500); w.shot("map_stage")
    print("CARD", w.js("JSON.stringify((window.STAGE_CARDS[40]||(()=>null))())"))
    w.wire(); w.shot("wire_34"); print("WIRE34", w.wire_text()[-900:])
    print("MAPBTN", w.js("(() => { const b = document.getElementById('btn-wire-to-map'); return b.innerText + ' | ' + b.dataset.path + ' | hidden=' + b.hidden; })()"))
    w.js("document.getElementById('btn-wire-to-map').click()"); w.wait(1500); w.shot("map_from_wire")
    print("MAPPATH", w.js("document.documentElement.dataset.mapPath"))
    w.js("document.querySelector('[data-view=\"view-map\"], [data-view=\"view-quest-map\"]') && document.querySelector('[data-view=\"view-map\"], [data-view=\"view-quest-map\"]').click()"); w.wait(800)
    w.note("open S20")
    w.js("window.STAGE_OPENERS[40]()"); w.wait(2500); w.shot("intro_film_a"); w.wait(5000); w.shot("intro_film_b")
    print("cine active", w.js(M + ".cine()"))
    for _ in range(40):
        if not w.js(M + ".cine()"): break
        w.wait(1000)
    w.wait(800); w.shot("howto_1")
    for i in range(3):
        w.js("document.getElementById('btn-masks-howto-next').click()"); w.wait(500); w.shot(f"howto_{i+2}")
    w.js("document.getElementById('btn-masks-howto-next').click()"); w.wait(1500); w.shot("part1")
    print("PANEL", w.js("document.querySelector('#modal-masks-gate .chasm3d-panel').innerText"))
    w.note("part I tries")
    for word in ("GOLD", "GOLDEN", "silver"):
        w.js(f"(() => {{ const i = document.getElementById('masks-key-input'); i.value = '{word}'; document.getElementById('btn-masks-speak').click(); }})()"); w.wait(1200)
        print(word, "->", w.js("document.getElementById('masks-key-feedback').innerText"))
        w.shot("word_" + word)
    w.wait(6000); w.shot("part2_glass")
    print("WORLD", w.js(M + ".world()"))
    print("MIRROR", w.js(M + ".mirror()"))
    w.note("part II")
    w.js(M + ".drawHalf()"); w.js("document.getElementById('btn-masks-hold').click()"); w.wait(1200); w.shot("miss_half")
    print("CAPTIONS", w.js("(() => { const st = document.getElementById('masks3d-stage'); const t = st.querySelector('.calm-toast'), g = document.getElementById('masks3d-glass').getBoundingClientRect(), sb = document.getElementById('masks3d-subtitle').getBoundingClientRect(), tb = t ? t.getBoundingClientRect() : null; return JSON.stringify({side: st.classList.contains('masks-side-captions'), free: st.style.getPropertyValue('--masks-free'), glassLeft: g.left, subRight: sb.right, toastRight: tb && tb.right}); })()"))
    print("miss ->", w.js("document.getElementById('masks-draw-feedback').innerText"))
    w.js(M + ".drawWrong()"); w.js("document.getElementById('btn-masks-hold').click()"); w.wait(1200)
    print("wrong ->", w.js("document.getElementById('masks-draw-feedback').innerText"))
    for i in range(3):
        w.js(M + ".drawTrue()"); w.shot(f"true_{i}_drawn"); w.js("document.getElementById('btn-masks-hold').click()"); w.wait(2500); w.shot(f"true_{i}_held")
        print("mask", i, w.js("document.getElementById('masks-draw-feedback').innerText"), w.get("order_masks_carved"))
    w.wait(4000); w.shot("end_a"); w.wait(6000); w.shot("end_b")
    for _ in range(40):
        if w.js(M + ".rewardOpen()"): break
        w.wait(1000)
    w.wait(6500); w.shot("reward")
    print("REWARD", w.js("(document.querySelector('.masks-reward')||{}).innerText"))
    w.js("document.querySelector('.masks-reward').scrollTop = 2000"); w.wait(500); w.shot("reward_bottom")
    w.js("document.querySelector('.chasm3d-reward-wire').click()"); w.wait(1500); w.shot("acquired")
    w.js("(() => { const b = document.querySelector('#modal-item-acquired button'); if (b) b.click(); })()"); w.wait(3000); w.shot("wire_35")
    print("WIRE35", w.wire_text()[-1500:])
    print("STEP", w.get("order_field_wire_step"), "spent", w.get("order_relics_spent"), "relics", w.get("order_inventory_relics"))
    w.save_state(SP + f"/{mode}_end_state.json")
    print("ERRORS", w.errors)
    w.close()
