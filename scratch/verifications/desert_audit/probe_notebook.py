"""Hermes's notebook on Silvia's real save: the pages of the gates, the night on the Erg, the dream and the spyglass.
Args: STATE OUT [PORT]. Prints each page and saves a desktop and a phone screenshot of the notebook."""
import json, sys, os
from playwright.sync_api import sync_playwright
from walk_common import Walk, W  # noqa: F401

state = json.load(open(sys.argv[1])); out = sys.argv[2]; port = int(sys.argv[3]) if len(sys.argv) > 3 else 8799
srv = W.start_server(port) if hasattr(W, "start_server") else None
with sync_playwright() as p:
    for vw, vh, tag in ((1440, 900, "desk"), (390, 844, "phone")):
        w = Walk(p, os.path.join(out, tag), state, port, vw, vh)
        w.page.goto(w.base + "/index.html", wait_until="load"); w.wait(3000)
        for _ in range(3):   # the recap of what happened before ("Previously") opens first
            btn = w.page.get_by_role("button", name="Continue the story")
            if btn.count() and btn.first.is_visible(): btn.first.click(); w.wait(900)
        w.js("document.querySelector('[data-view=\"view-chronicles\"]').click()"); w.wait(900)
        pages = w.js("""() => [...document.querySelectorAll('#field-notebook .notebook-page')].map(p => ({id: p.dataset.game,
          plain: p.classList.contains('notebook-page--plain'), text: p.innerText.replace(/\\s+/g, ' ')}))""")
        if tag == "desk":
            for pg in pages:
                print("---", pg["id"], "(plain)" if pg["plain"] else ""); print(pg["text"])
        print(tag, "ids:", [pg["id"] for pg in pages], "scrollWidth:", w.js("document.documentElement.scrollWidth"))
        for pid in ("gates", "erg", "dream", "spyglass"):
            if w.js("id => !!document.querySelector('#field-notebook .notebook-page[data-game=\"' + id + '\"]')", pid):
                w.page.locator(f'#field-notebook .notebook-page[data-game="{pid}"]').screenshot(path=os.path.join(out, tag, f"page_{pid}.png"))
        print(tag, "errors:", w.errors[:5])
        w.b.close()
