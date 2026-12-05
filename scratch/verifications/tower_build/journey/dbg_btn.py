import json, sys, time
sys.path.insert(0, '.')
import jlib as J
from playwright.sync_api import sync_playwright
J.H.serve(9330, [])
st = json.load(open(J.state_path("mac", "a2"))); st["order_sheet_seal_49"] = "true"; st["order_field_wire_step"] = "72"; st["order_active_map_path"] = "peaks"
with sync_playwright() as p:
    w = J.walk(p, "mac", "dbg", st, 9330); pg = w.page
    w.open(); w.js("window.selectMapNode(49, true)"); w.wait(800)
    print(w.js(J.DOME)["btn"])
    t = time.time()
    try:
        pg.click("#insp-btn-primary", timeout=20000, no_wait_after=True)
    except Exception as e:
        print("click err", str(e)[:200])
    print("click took", time.time() - t, pg.url)
    t = time.time(); print(w.js("1+1"), "eval took", time.time() - t)
    w.wait(2000); w.shot("after"); print(w.js(J.OPEN_MODALS)); print(w.errors[:5])
    w.close()
