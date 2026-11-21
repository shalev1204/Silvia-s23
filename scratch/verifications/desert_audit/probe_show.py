"""Show Hermes (wire-show.js) on Silvia's real save: every relic in her satchel, one by one, and what Hermes answers.
Args: STATE OUT [PORT]. Prints the exchange and saves desktop and phone screenshots of the button, the tray and the chat."""
import json, sys, os
from playwright.sync_api import sync_playwright
from walk_common import Walk, W  # noqa: F401

state = json.load(open(sys.argv[1])); state = state.get("data", state); out = sys.argv[2]
port = int(sys.argv[3]) if len(sys.argv) > 3 else 8799
W.start_server(port)
with sync_playwright() as p:
    for vw, vh, tag in ((1440, 900, "desk"), (390, 844, "phone")):
        w = Walk(p, os.path.join(out, tag), state, port, vw, vh)
        w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3000)
        for _ in range(3):
            btn = w.page.get_by_role("button", name="Continue the story")
            if btn.count() and btn.first.is_visible(): btn.first.click(); w.wait(900)
        w.js("document.querySelector('[data-view=\"view-field-wire\"]').click()"); w.wait(1500)
        w.js("document.getElementById('tab-wire-inquiries').click()"); w.wait(800)
        w.page.locator("#btn-wire-show").scroll_into_view_if_needed(); w.shot("button")
        ids = w.js("window.getOwnedRelicIds()")
        print(tag, "owned:", ids)
        for i, rid in enumerate(ids):
            w.page.click("#btn-wire-show"); w.wait(400)
            if i == 0: w.shot("tray")
            w.page.click('#relic-tray .rt-item[data-relic="%s"]' % rid); w.wait(1800)
        stream = w.js("document.getElementById('wire-inquiries-stream').innerText")
        if tag == "desk": print(stream)
        w.shot("chat")
        print(tag, "shown:", w.js("localStorage.getItem('order_wire_shown')"))
        print(tag, "scrollWidth:", w.js("document.documentElement.scrollWidth"), "errors:", w.errors[:5])
        w.b.close()
