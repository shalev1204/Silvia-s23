"""Which element carries the ✓ line at the top of the Fourth Door on a phone, and how it is styled: python3 probe_s52_note.py PORT"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import jlib as J  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 9391
J.H.serve(PORT, [])
import time
state = json.load(open(J.state_path("phone", "s31")))
state["order_peak_won_at_51"] = str(int(time.time() * 1000 - 3.2 * J.HOUR))
state["order_field_wire_step"] = "84"
with sync_playwright() as p:
    w = J.walk(p, "phone", "probe_s52_note", state, PORT)
    w.open(); w.js("window.__eclipseOrderOn = true")
    w.js("window.PEAK_OPENERS[52]()"); w.wait(9000)
    if w.js("window.__fourthdoor.cine()"):
        w.page.click("#modal-fourth-door .cine-skip", no_wait_after=True); w.wait(1500)
    w.js("(() => { const h = document.querySelector('#modal-fourth-door [id$=\"howto\"]'); if (h && !h.hidden) { const b = [...h.querySelectorAll('button')].filter(x => /skip|begin|play/i.test(x.innerText)); if (b.length) b[b.length - 1].click(); } })()"); w.wait(1000)
    w.page.click("#modal-fourth-door >> text=Skip, I know how to play", no_wait_after=True, timeout=10000); w.wait(1500)
    pg = w.page; pg.focus("#fourthdoor3d-stage"); w.wait(2600); kb = pg.keyboard
    for _ in range(3): kb.down(" "); w.wait(90); kb.up(" "); w.wait(190)
    w.wait(380); kb.down(" "); w.wait(560); kb.up(" "); w.wait(260); kb.down(" "); w.wait(560); kb.up(" ")
    w.wait(3500)
    print(w.js("""(() => { const hits = [...document.querySelectorAll('body *')].filter(e => e.offsetParent && e.textContent.includes('The bronze answers') && ![...e.children].some(c => c.textContent.includes('The bronze answers')));
      return hits.map(e => { const out = []; let x = e; for (let k = 0; k < 4 && x; k++, x = x.parentElement) { const cs = getComputedStyle(x), r = x.getBoundingClientRect(); out.push([x.tagName, x.className, x.id, cs.whiteSpace, cs.overflow, cs.maxWidth, Math.round(r.left), Math.round(r.width), x.scrollWidth, cs.position]); } return out; }); })()"""))
    w.shot("note"); w.flush(); print("errors:", w.errors); w.close()
