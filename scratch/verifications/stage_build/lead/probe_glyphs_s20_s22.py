"""Lead probe: glyphs W, N, S on the reward screens of Stations 20-22 (won rooms), Mac and phone. Screenshots + the glyph keys."""
import sys
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/stage_build")
from playwright.sync_api import sync_playwright
import harness as H

PORT = 8851
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/stage/lead/glyphs"
ROOMS = [(40, "__masks", "w"), (41, "__camera", "n"), (42, "__gallery", "s")]
H.serve(PORT, [])
with sync_playwright() as p:
    for vw, vh, tag in ((1440, 900, "mac"), (390, 844, "phone")):
        for node, hook, l in ROOMS:
            w = H.stage_walk(p, OUT, H.stage_state(), PORT, vw, vh)
            w.open(); w.wait(3000)
            w.js("window.selectStageStation(%d)" % node); w.wait(3500)
            w.js("(() => { const b = [...document.querySelectorAll('button')].find(b => b.offsetParent && /skip/i.test(b.textContent)); if (b) b.click(); })()"); w.wait(1200)
            w.js("window.%s && window.%s.showReward()" % (hook, hook)); w.wait(int(__import__("os").environ.get("GWAIT", "6500")))
            w.js("(() => { const g = document.querySelector('.chasm3d-reward:not([hidden]) .rw-glyph'); if (g) g.scrollIntoView({block: 'center'}); })()"); w.wait(600)
            print(tag, node, "glyph key:", w.get("order_glyph_" + l), "| figure:", w.js("!!document.querySelector('.chasm3d-reward:not([hidden]) .rw-glyph')"),
                  "| toast:", w.js("!!document.querySelector('.egc-card')"))
            w.shot("%s_%d" % (tag, node))
            for e in w.errors: print("   ", e)
            w.close()
