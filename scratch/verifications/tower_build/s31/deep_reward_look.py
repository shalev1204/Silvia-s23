"""S31 deep pass · the reward and a later visit, Mac and phone (a won save). Port 8983."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from playwright.sync_api import sync_playwright
import harness as H
PORT = 8983
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/efb8bae7-a97c-455b-9d6f-70df6684c840/scratchpad/tower/deep_s31/reward"
WON = {"order_peak_watch_skipped_51": "true", "order_alignment_cine_intro": "seen", "order_alignment_howto": "seen", "order_alignment_plumb": "still", "order_alignment_dial": "set",
       "order_alignment_pin_out": "true", "order_alignment_pin": "middle", "order_alignment_first_pin": "middle", "order_alignment_memory": "seen", "order_alignment_discs": "joined",
       "order_alignment_last_move": "done", "order_alignment_moves": "3", "order_alignment_held": "2", "order_alignment_gesture_seen": "true"}
H.serve(PORT, [])
with sync_playwright() as p:
    for mode, (vw, vh) in (("mac", (1440, 900)), ("phone", (390, 844))):
        w = H.walk(p, OUT + "/" + mode, H.peak_state("s29", "s30", "s31", extra=WON), PORT, vw, vh)
        for f in os.listdir(w.out):
            if f.endswith(".png"): os.remove(os.path.join(w.out, f))
        w.open(); w.wait(800)
        w.js("['astrolabe','ash_mask','joined_discs'].forEach((id) => window.addRelicToInventory && window.addRelicToInventory(id))")
        w.js("window.PEAK_OPENERS[51]()"); w.wait(4500); w.shot("later_visit")
        print(mode, "dispatch:", w.js("document.getElementById('alignment-dispatch-text').innerText"), "| victory:", w.js("document.getElementById('alignment-victory-text').innerText"))
        w.js("window.__alignment.showReward()"); w.wait(7000); w.shot("reward")
        print(mode, w.js("(() => { const b = document.querySelector('.alignment-reward .chasm3d-reward-card') || document.querySelector('.alignment-reward'); const r = [...document.querySelectorAll('.alignment-reward .drw-relic')].map(e => { const q = e.getBoundingClientRect(); return [Math.round(q.left), Math.round(q.top), Math.round(q.width), Math.round(q.height)]; }); return { relics: r, scroll: [b.scrollHeight, b.clientHeight], over: document.documentElement.scrollWidth > innerWidth + 1 }; })()"))
        w.js("(() => { const b = document.querySelector('.alignment-reward .chasm3d-reward-card'); if (b) b.scrollTop = 9999; const c = document.querySelector('.alignment-reward'); if (c) c.scrollTop = 9999; })()"); w.wait(500); w.shot("reward_foot")
        print(mode, "errors:", [e for e in w.errors if "favicon" not in e][:3])
        w.ctx.close()
