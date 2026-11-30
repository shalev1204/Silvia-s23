"""Lead probe (A-61, block 2): the Living Mirror with the photograph, the programme of the night and the interval candle.
Screenshots of the map with 3 (interval running), 5, 8 and 9 fragments on a Mac, and with 5 on a phone."""
import json, sys, time
sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scripts/audit")
import web_smoke as W
from playwright.sync_api import sync_playwright
W.PORT = 8874; W.BASE = "http://127.0.0.1:8874"
OUT = "/private/tmp/claude-501/-Users-carlespujol-Documents-Silvia-s23/5c02dfd0-a66b-47fa-b157-9e1b8d6d51ae/scratchpad/frame"
W.start_server(8874)
now = int(time.time() * 1000)
with sync_playwright() as p:
    b = p.chromium.launch(args=W.CHROMIUM_ARGS)
    for n, vw, vh, tag in ((3, 1440, 900, "mac_3_interval"), (5, 1440, 900, "mac_5"), (8, 1440, 900, "mac_8"), (9, 1440, 900, "mac_9"), (5, 390, 844, "phone_5")):
        seed = W.stage_wire_seed(44 if n == 3 else 68, n, [25, 33, 41])
        if n == 3:
            seed["order_journal"] = json.dumps({"s22": {"at": now - 3600 * 1000, "fails": 0, "notes": 0}})
        ctx, page, errors = W.new_page(b, {**W.DESERT_BASE, **W.DESERT_DONE, **W.ORACLE_SEED_EXTRA, **W.WIRE_PASSED, **seed})
        page.set_viewport_size({"width": vw, "height": vh})
        page.goto(W.BASE + "/index.html", wait_until="load"); page.wait_for_timeout(1300)
        if tag == "mac_5":
            page.screenshot(path=OUT + "/map_curtain.png")
        page.wait_for_timeout(3600)
        el = page.locator("#stage-map-canvas-wrap"); el.scroll_into_view_if_needed(); page.wait_for_timeout(500)
        el.screenshot(path=OUT + "/map_%s.png" % tag)
        print(tag, "| photo shards:", page.evaluate("document.querySelectorAll('.stage-mirror-svg .sm-photo').length"), "| snow:", page.evaluate("document.querySelectorAll('.sm-snow').length"),
              "| rows:", page.evaluate("[...document.querySelectorAll('.stage-mirror-ribbon .sm-room .sm-room-state')].map(e => e.textContent).filter((t, i, a) => a.indexOf(t) === i)"), "| errors:", errors[:2])
        ctx.close()
    b.close()
