"""Live-win jank probe for S20 (02-12-2026): the room opened through the loading card, then the three masks drawn and held to the
mirror; every long task (> 50 ms) and slow frame from the last mask to 4 s after the reward rises, tagged by phase
(room, closing film, item card, reward). Args: OUT [PORT] [on|off]."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "stage_build"))
import harness as H  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8898
ON = "true" if (sys.argv[3] if len(sys.argv) > 3 else "on") == "on" else "false"   # "off": the room opened without the card, as before
H.serve(PORT, [])
REC = open(os.path.join(HERE, "reward_jank.py")).read().split('REC = """')[1].split('"""')[0]
with sync_playwright() as p:
    st = H.stage_state("s23", "s24", "s25", "s26", "s27", "s28", extra={"order_masks_gate_completed": "false", "order_masks_carved": "0",
        "order_masks_howto": "seen", "order_masks_cine_intro": "seen", "order_masks_gesture_seen": "seen", "order_masks_feather": "declined"})
    w = H.stage_walk(p, OUT, st, PORT, 1440, 900); w.open(); pg = w.page; js = pg.evaluate
    js("() => { window.__eclipseLoaderOn = %s; window.STAGE_OPENERS[40](); }" % ON)
    for _ in range(150):
        if not js("!!document.querySelector('.game-loader')"): break
        pg.wait_for_timeout(100)
    pg.wait_for_timeout(1500)
    js("() => { const t = document.querySelector('#relic-tray .rt-cancel'); if (t && t.offsetParent) t.click(); }")
    for i in range(2):
        js("window.__masks.drawTrue()"); pg.click("#btn-masks-hold"); pg.wait_for_timeout(2200)
    js(REC)
    js("window.__masks.drawTrue()"); pg.click("#btn-masks-hold")
    seen = []
    for i in range(300):
        ph = js("window.__phase")
        if not seen or seen[-1] != ph: seen.append(ph); print("phase", ph, flush=True)
        if ph == "item card":
            pg.wait_for_timeout(1200); w.shot("item")
            js("() => { const m = [...document.querySelectorAll('[id*=item-acquired], .item-acquired-modal')].find((m) => m.getBoundingClientRect().width > 0); const b = m && [...m.querySelectorAll('button')].find((b) => b.offsetParent); if (b) b.click(); }")
        if ph == "reward": pg.wait_for_timeout(4000); w.shot("reward"); break
        pg.wait_for_timeout(100)
    for j in js("window.__jank"): print(*j)
    print("errors", [e for e in w.errors if e.startswith("JS")][:3])
    w.b.close()
