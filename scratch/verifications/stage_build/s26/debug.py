"""Debug: a quick win at a given size, the reward after its lines have come in, and the pace bar (port 8846)."""
import sys, os
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H
from probe import PREV, OUT, SIZES
size = sys.argv[1] if len(sys.argv) > 1 else "mac"
H.serve(8846, ["s26"])
with sync_playwright() as p:
    vw, vh = SIZES[size]
    w = H.stage_walk(p, os.path.join(OUT, "debug_" + size), H.stage_state(extra={**PREV, "order_mirrors_cine_intro": "seen", "order_mirrors_howto": "seen", "order_mirrors_cine_outro": "seen"}), 8846, vw, vh)
    w.open(); w.js("window.STAGE_OPENERS[46]()"); w.wait(3000)
    w.js("(() => { const r = window.__mirrors.route; for (let i = 0; i < 4; i++) window.__mirrors.step(r[i]); window.__mirrors.settle(); })()"); w.wait(1500)
    w.shot("pace4")
    w.js("(() => { const r = window.__mirrors.route; for (let i = 4; i < 20; i++) window.__mirrors.step(r[i]); })()")
    for _ in range(40):
        if w.js("window.__mirrors.rewardOpen()"): break
        w.wait(500)
    w.wait(9000); w.shot("reward")
    w.js("const sc = document.querySelector('.chasm3d-reward'); if (sc) sc.scrollTop = 9999"); w.wait(800); w.shot("reward_bottom")
    print(size, "errors:", w.errors)
    w.close()
